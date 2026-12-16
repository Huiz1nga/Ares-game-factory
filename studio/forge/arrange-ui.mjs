import {byId,drawAll,roles,profiles} from './all.mjs'
import {arrangements,pinEdits} from './arrange.mjs'
import {revise,entryKey,sideRoute} from './refine.mjs'
import {refineFeature} from './refine-ui.mjs'
import {actionMenu} from './action-menu.mjs'
import {openActionMenu} from './action-ui.mjs'
import {attachTrial} from './trial-ui.mjs'
import {previewDelta} from './route-delta.mjs'
import {decisionScope} from './intent.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'
import {responseFor,artFor} from '../../fusion/weave/evidence.mjs'
import {unassigned,pickerCopy,selectionName} from './picker.mjs'

const el=(tag,cls,text)=>{
  const item=document.createElement(tag)
  if(cls)item.className=cls
  if(text!==undefined)item.textContent=text
  return item
}
const makeButton=(name,cls,click)=>{
  const b=el('button',cls,name)
  b.type='button';b.onclick=click
  return b
}
const visibleTier={gap:'待补选',idea:'联想',mine:'自定',grounded:'有依据'}
const letter=i=>'ABC'[i]
const titleOf=id=>byId.get(id)?.title
export function openArrangement(dialog,{base,initial,paint,cover,loadCovers,commit,preferred=null}){
  const $=q=>dialog.querySelector(q)
  const bag=[0,1,2].map(i=>byId.has(initial[i])?initial[i]:null)
  const pinned=pinEdits(base),edits=new Map()
  let playSource=pinned[0]||preferred&&preferred===bag[0]?bag[0]:null
  if(playSource)pinned[0]=true
  const reserved=i=>Boolean(pinned[i]||playSource&&playSource===bag[i])
  const hasLocks=()=>pinned.some(Boolean)||playSource!==null
  const q=$('#mix-q'),list=$('#mix-list'),body=$('.mix-body')
  // Closing the whole dialog from a subview bypasses its Back action.
  // Restore the search root before opening a fresh session, including rapid reopen.
  body.hidden=false
  $('.mix-accept').hidden=true
  for(const area of [$('#mix-fit'),$('#fit-actions')]){area.hidden=true;area.replaceChildren()}
  $('#pairing-title').textContent='只挑三款，造场帮你分工'
  let editing=-1,versions=[],index=0,seq=0,stamp=0
  let shown=[],limit=0
  function slots(){
    const incomplete=bag.some(x=>!x)
    $('#mix-draw').disabled=hasLocks()
    $('#mix-draw').title=hasLocks()?'先取消固定，才可重抽全部三款':'从整个百科直接抽三款，不按结果重抽'
    const message=incomplete?'还差 '+bag.filter(x=>!x).length+' 款 · 有喜欢的玩法可以先固定':
      editing>=0?'正在替换 '+letter(editing)+' · 选中后预览会更新':
      playSource?'玩法来源已固定。再点一次可取消。':'最想借哪一款的玩法？也可以先看推荐。'
    $('#mix-subhead').textContent=message
    $('#mix-slots').replaceChildren(...bag.map((id,i)=>{
      const p=byId.get(id)
      const b=makeButton(null,'mix-slot',()=>search(i))
      b.textContent=''
      b.dataset.slotIndex=i
      b.setAttribute('aria-pressed',String(editing===i))
      const fixed=reserved(i)
      b.setAttribute('aria-label',letter(i)+(p?' '+p.title:' 选择一款')+(fixed?' 已固定':''))
      b.disabled=fixed
      b.append(el('i',null,letter(i)),el('strong',null,p?.title||'选一款'),el('em',null,fixed?'固定':p?'换':'＋'))
      const cell=el('div','mix-cell')
      cell.append(b)
      if(!p)return cell
      const selected=id===playSource
      const source=makeButton(selected?'✓ 玩法来源':'用它的玩法','mix-source',()=>{
        if(source.disabled||bag[i]!==id)return
        playSource=selected?null:id
        pinned[0]=playSource!==null&&playSource===bag[0]
        if(editing>=0)slots()
        else review()
        $('#mix-slots [data-play-source="'+i+'"]')?.focus({preventScroll:true})
      })
      const busy=editing===i?'正在选择替换作品':selected?'':playSource?'请先取消已固定的玩法来源':
        pinned[i]?'请先取消已固定的'+roles[i]:''
      source.disabled=Boolean(busy)
      source.dataset.playSource=i
      if(i===0)source.dataset.pin='0'
      source.setAttribute('aria-pressed',String(selected))
      source.title=busy||(selected?'取消固定':'固定玩法来源')+' · '+p.title
      source.setAttribute('aria-label',source.title)
      cell.append(source)
      return cell
    }))
  }
  function choose(row){
    if(editing<0||reserved(editing)||bag.includes(row.id))return
    if(bag[editing])for(let i=0;i<3;i++)edits.delete(entryKey({ids:Array(3).fill(bag[editing])},i))
    bag[editing]=row.id
    const next=bag.findIndex(x=>!x)
    if(next>=0)search(next)
    else review()
  }
  function fill(){
    const token=seq
    const stop=Math.min(shown.length,limit+18)
    list.querySelector('.mix-more')?.remove()
    for(;limit<stop;limit++){
      const p=shown[limit]
      const b=makeButton(null,'mix-hit',()=>{if(token===seq)choose(p)})
      b.dataset.pickTitle=p.id
      b.innerHTML=cover(p)
      const detail=el('span')
      const meta=[p.en&&p.en!==p.title?p.en:'',p.genre].filter(Boolean).join(' · ')
      detail.append(el('b',null,p.title),el('small',null,meta||p.tags?.slice(0,2).join(' · ')||'作品资料'))
      b.append(detail,el('i',null,'＋'))
      list.append(b)
    }
    if(limit<shown.length)list.append(makeButton('再看 '+Math.min(18,shown.length-limit)+' 款','mix-more',fill))
    loadCovers()
  }
  function results(){
    seq++
    const query=q.value.trim()
    const all=unassigned(query)
    shown=all.filter(row=>!bag.includes(row.id))
    limit=0;list.replaceChildren()
    const omitted=all.length-shown.length
    $('#mix-hits').textContent=(query?(shown.length?'找到 '+shown.length+' 款':omitted?'这些作品已选过':'没找到，试试简称或英文名'):
      '从 '+profiles.length.toLocaleString('en-US')+' 款里挑选')+(omitted&&shown.length?' · 已选 '+omitted+' 款不重复显示':'')
    fill()
    body.scrollTop=0
  }
  function search(i){
    if(reserved(i))return
    editing=i;stamp++
    slots()
    $('#mix-preview').hidden=true;$('.mix-accept').hidden=true;$('.mix-search').hidden=false
    $('#mix-cancel').hidden=bag.some(x=>!x)
    q.value='';results()
    q.focus({preventScroll:true})
  }
  function review(){
    editing=-1;seq++;q.blur()
    list.replaceChildren()
    $('.mix-search').hidden=true;$('#mix-preview').hidden=false;$('.mix-accept').hidden=false
    slots()
    versions=arrangements(bag,{base,pinned,playSource})
    $('#mix-pins').replaceChildren(...[1,2].map(i=>{
      const role=roles[i]
      const b=makeButton((pinned[i]?'✓ ':'固定 ')+letter(i)+' '+role,'mix-pin',()=>{
        pinned[i]=!pinned[i];review()
        $('#mix-pins [data-pin="'+i+'"]').focus({preventScroll:true})
      })
      b.dataset.pin=i;b.setAttribute('aria-pressed',String(pinned[i]))
      b.disabled=playSource===bag[i]
      b.title=b.disabled?'这款已用作玩法来源':(pinned[i]?'取消固定':'固定')+role+' · '+titleOf(bag[i])
      return b
    }))
    $('#mix-pins').prepend(el('span',null,'其他分工'))
    draw(0)
  }
  function draw(n){
    const token=++stamp
    index=(n+versions.length)%versions.length
    const v=revise(versions[index],edits),p=v.plan
    const original=versions.find(x=>x.changes===0),assigned=v.order
    const scope=p.selections[0]?decisionScope(p.rows[0],p.selections[0]):null
    const action=p.config&&describeMechanism(p.config)
    const label=!v.direct?'还有 '+v.gaps+' 项待补':v.ideas?'可以试，含 '+v.ideas+' 项联想':v.mine?'含你的自定项':scope?.kind==='analogy'?'可以试，玩法为联想':'三项都有局部依据'
    $('#mix-result').textContent=(v.edited?'预览中 · ':index===0?(v.changes?'建议 · ':'原序 · '):v.changes?'另一种 · ':'原序 · ')+label
    $('#mix-count').textContent=(index+1)+' / '+versions.length+' 种分工'
    $('#mix-preview').dataset.order=assigned.join('')
    const status=$('#mix-play-message')
    const active=byId.get(bag[assigned[0]]).title
    const newRole=roles[assigned.indexOf(0)]
    // A keeps its gameplay slot when B and C trade roles. State the trade
    // before adoption even when the player hasn't pinned a title.
    const swapped=assigned[0]===0&&assigned[1]===2
    const approximate=scope?.kind==='analogy'
    status.hidden=!playSource&&assigned[0]===0&&!swapped&&!approximate
    status.dataset.fixed=String(Boolean(playSource))
    status.dataset.trade=swapped?'art-feel':''
    if(swapped){
      const head=(playSource?'玩法固定为 A · ':'玩法仍用 A · ')+active+'。'
      const tail=!p.selections[0]?'还需要你选一个动作。':p.selections[0].mode==='custom'?'动作由你指定。':approximate?'这次只能借到相近动作。':''
      status.textContent=head+'画面改用 C，手感改用 B。'+tail+'确认后才会应用。'
    }else if(playSource){
      const note=!p.selections[0]?'还缺可用的动作，需要你补选。':
        p.selections[0].mode==='custom'?'动作由你指定，仅保留参考位置。':scope?.kind==='analogy'?'目前只有联想，先看看动作是否合适。':
        versions.length>1?'只比较其余两款的画面和手感。':'其他分工也已确定。'
      status.textContent='玩法固定为 '+letter(assigned[0])+' · '+active+'。'+note
    }else if(assigned[0]!==0){
      status.textContent='玩法从 A 换到 '+letter(assigned[0])+' · '+active+'，A 改作'+newRole+'参考。'+
        (p.selections[0]?.mode==='custom'?'这一项是自定动作。':'想保留 A，可点它下方的「用它的玩法」。')
    }else status.textContent=approximate?'目前只能借到《'+active+'》的相近动作。先试一试，或点「换动作」重选。':''
    const groups=actionMenu(versions,index,edits)
    $('#mix-choose')?.remove()
    if(groups.length||!v.direct&&!v.lost.length&&!p.options.challenge){
      const browse=makeButton(v.gaps?'从可玩动作里选 ›':'对比玩法 ›','',()=>{
        if(token!==stamp)return
        stamp++
        openActionMenu(dialog,{versions,groups,index,edits,paint,back(result){
          if(result){
            edits.clear()
            result.edits.forEach((value,key)=>edits.set(key,value))
          }
          draw(result?.index??index)
          $(result?'#mix-adopt':'#mix-choose')?.focus({preventScroll:true})
        }})
      })
      browse.id='mix-choose';browse.setAttribute('aria-label','并排看这三款能借哪些动作')
      $('#mix-pins').append(browse)
    }
    const route=sideRoute(versions,index,edits),shortcut=$('#mix-route')
    shortcut.hidden=!route
    shortcut.onclick=null
    shortcut.replaceChildren()
    if(route){
      const k=route.index,alt=versions[k]
      const verb=describeMechanism(route.action).verb
      const same=k===index
      const prefix=same?'还可以试':'借 '+letter(route.order[0])+' 的玩法'
      const trial=revise(alt,new Map([[entryKey(alt.plan,0),route.key]]))
      const swap=previewDelta(v,trial)
      const map=roles.map((name,i)=>name+'用 '+letter(route.order[i])).join('，')
      const note=(same?'只换玩法，画面和手感不变。':map+'。'+(swap?.trade||'')+'。')+'返回后再决定是否采用。'
      const phrase=el('span',null,verb)
      if(!same){
        const changes=swap?.trade||'同时换分工'
        phrase.append(el('small',null,(swap?.roles||map)+' · '+changes))
      }
      shortcut.append(el('b',null,prefix),phrase,el('strong',null,'›'))
      shortcut.title=map
      shortcut.onclick=()=>{
        if(token!==stamp)return
        if(!route.changed){draw(k);return}
        stamp++
        const origin=index
        refineFeature(dialog,{source:alt,edits,slot:0,paint,preselect:route.key,routeNote:note,back(j,accepted){
          draw(accepted?k:origin)
          $(accepted?'[data-refine="0"]':'#mix-route').focus({preventScroll:true})
        }})
      }
    }
    const details=$('#mix-roles')
    details.replaceChildren(...p.selections.map((value,i)=>{
      const entry=el('section','mix-role'),source=p.rows[i]
      const header=el('div')
      const sourceTier=i===0&&scope?.kind==='analogy'?'idea':v.levels[i]
      header.append(el('strong',null,roles[i]+' · '+letter(assigned[i])),el('span',sourceTier,i===0&&scope?scope.title:visibleTier[sourceTier]))
      const effect=i===0&&action?action.verb:i===2&&p.config?responseFor(p.config):i===1&&value?artFor(value):pickerCopy(value,i,p.selections[0]).description
      const label=value?selectionName(value,i,p.selections[0]):'由你决定'
      const name=el('p',null,source.title)
      const copy=el('small',null,label+(effect&&value?' · '+effect:''))
      const button=makeButton((value?'换':'选')+['动作','画面','手感'][i]+' ›','mix-refine',()=>{
        if(token!==stamp)return
        stamp++
        refineFeature(dialog,{source:versions[index],edits,slot:i,paint,back(k){
          draw(index)
          $('#mix-roles [data-refine="'+k+'"]').focus({preventScroll:true})
        }})
      })
      button.dataset.refine=String(i)
      button.setAttribute('aria-label','选择《'+source.title+'》的'+roles[i])
      entry.append(header,name,copy,button)
      if(v.edited?.includes(i))entry.classList.add('chosen')
      return entry
    }))
    const scene=$('#mix-scene')
    scene.replaceChildren()
    if(v.direct){
      const canvas=el('canvas')
      canvas.width=960;canvas.height=540;canvas.hidden=true
      canvas.setAttribute('aria-label','本分工的开局 · '+p.title)
      const status=el('span',null,'正在准备开局…')
      scene.append(status,canvas)
      const valid=()=>dialog.open&&stamp===token&&scene.contains(canvas)
      paint(canvas,p.config,valid).then(create=>{
        if(!valid())return
        status.remove()
        attachTrial(canvas,p,create)
      }).catch(()=>{if(valid())status.textContent='预览加载失败，仍可回工作台重试。'})
      $('#mix-title').textContent=p.title+' · '+(p.config.challenge?'进阶 · ':'')+p.config.target+' 分'
    }else{
      scene.append(el('span',null,'缺少'+p.missing.map(i=>roles[i]).join('、')+'依据。\n可以先选想玩的动作，再补齐其他项。'))
      $('#mix-title').textContent='三款都会保留'
    }
    $('#mix-arrows').hidden=versions.length===1
    $('#mix-first').hidden=versions.length===1||!original
    $('#mix-first').textContent=v.changes?'看原顺序':index?'看建议':'原序优先'
    $('#mix-first').disabled=!v.changes&&index===0
    let delta=''
    if(v.changes&&original){
      if(v.direct&&!original.direct)delta='按原序需要补选'+original.plan.missing.map(i=>roles[i]).join('、')+'，这个分工能先试玩。'
      else if(v.grounded>original.grounded)delta='有依据的方向从 '+original.grounded+' 项增加到 '+v.grounded+' 项。'
      else if(v.grounded<original.grounded)delta='比原顺序少 '+(original.grounded-v.grounded)+' 项有依据的方向。'
    }
    $('#mix-reason').textContent=v.edited?'刚选的'+v.edited.map(i=>roles[i]).join('、')+'只用于相同作品和分工。点下方按钮才会改动草稿。':delta+(index===0?'先看能否开局，再看待选项和玩法依据。同等条件保留原序。':'也可以换回第一种，所选作品不会变。')
    const glimpse=$('#mix-decision')
    glimpse.hidden=!action
    if(action){
      glimpse.firstElementChild.textContent=action.choice
      glimpse.lastElementChild.textContent=action.limit+'。'
    }
    const warning=$('#mix-warn')
    warning.hidden=!v.lost.length
    if(v.lost.length){
      const old=versions[index].lost
      const pending=v.pending||[]
      const composition=base?.options.composition&&base.options.composition!==p.options.composition
      warning.textContent=(old.length?'将替换原稿的'+old.map(i=>roles[i]).join('、')+'设定。':'')+
        (pending.length?'另一个分工里暂选的'+pending.map(i=>roles[i]).join('、')+'不会带入。采用前可切回查看。':'')+
        (composition?'当前背景构图不适用，将恢复默认。':'')+
        (base?.options.challenge&&!p.options.challenge?'将取消进阶目标。':'')+'原稿可撤销恢复。'
    }
    const button=$('#mix-adopt')
    button.textContent=swapped?(v.direct?'同意互换并试玩':'同意互换并补选'):
      !v.direct?'按这个分工补选':!playSource&&assigned[0]!==0?'用 '+letter(assigned[0])+' 的玩法试玩':
      approximate?'试玩相近动作':'用这个分工试玩'
    button.disabled=false
    body.scrollTop=0
  }
  q.oninput=results
  $('#mix-prev').onclick=()=>draw(index-1)
  $('#mix-next').onclick=()=>draw(index+1)
  $('#mix-first').onclick=()=>{
    const start=versions.findIndex(x=>!x.changes)
    if(start>=0)draw(versions[index].changes?start:0)
  }
  $('#mix-cancel').onclick=review
  $('#mix-draw').onclick=()=>{
    if(hasLocks())return
    edits.clear();bag.splice(0,3,...drawAll())
    review()
  }
  $('#mix-adopt').onclick=()=>{
    if(!versions[index]||editing>=0||!dialog.open)return
    const {plan:p,changes,lost,order}=revise(versions[index],edits)
    if(playSource&&p.ids[0]!==playSource)return
    const msg=(order[0]===0&&order[1]===2?'保留 A 的玩法来源，已互换画面和手感。':changes?'按你选定的分工搭配了三款。':'保留三款原序。')+(lost.length?'已替换原设定。':'')+
      (p.status!=='ready'?'还需补选'+p.missing.map(i=>roles[i]).join('、')+'。':p.tentative.length?'其中'+p.tentative.map(i=>roles[i]).join('、')+'是联想，可以再选。':'')+'可撤销。'
    dialog.close()
    commit(p,msg,playSource)
  }
  dialog.onclose=()=>{
    if(dialog.open)return
    stamp++;seq++
    body.hidden=false
    for(const id of ['#mix-list','#mix-scene','#mix-slots','#mix-roles','#mix-pins'])$(id).replaceChildren()
    for(const btn of dialog.querySelectorAll('button:not([data-close])'))btn.onclick=null
    q.oninput=dialog.onclose=null
  }
  dialog.showModal()
  const empty=bag.findIndex(x=>!x)
  if(empty<0)review()
  else search(empty)
}
