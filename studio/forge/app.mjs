import {byId,profiles,labels,roles,plan,compact,readRecipe,presets,parseIdea,defaults,drawAll,available,offer,describe,label,validatePicks,changeRoles,question} from './all.mjs'
import {explainQuestion} from '../../fusion/clarity/index.mjs'
import {guideChoice as verifiedControl} from '../../fusion/weave/catalog.mjs'
import {comparable} from './compare.mjs'
import {receiptFor,goalUnit} from '../highlights/portable/notice.mjs'
import {decisionFor} from './decision.mjs'
import {decisionScope,designPanel} from './intent.mjs'
import {explainFork} from '../../library/author-forks/index.mjs'
import {explainGoal} from '../../library/goal-advice/index.mjs'
import {authorBrief} from './brief-ui.mjs'
import {offerRehearsal} from './decision-lab/panel.mjs'
import {feelStudy} from './feel-test.mjs'
import {offerTest} from './reference-feel.mjs'
import {matchingDraft,returningClip} from './resume.mjs'
import {openArrangement} from './arrange-ui.mjs'
import {wishEditor} from './request-ui.mjs'
import {filterChoices,pickerCopy,selectionName,fitsChoice} from './picker.mjs'
import {responseFor,artFor} from '../../fusion/weave/evidence.mjs'
import {goalsFor,wrapGoal} from '../../production/goals/index.mjs'
import {decorate} from './finish.mjs'
import {questScreen} from './visual-choice/screen.mjs'
import {questChoice,withQuestArt,mountVisualChoice} from './visual-choice/live/index.mjs'
import {makeDraw} from './discover.mjs'
import {mountPlayer} from './host-player.mjs'
import {batonKit,mountBaton} from '../highlights/portable/baton.mjs'
import {choicesFor} from '../highlights/portable/choice/index.mjs'
import {clipCommands} from '../highlights/portable/cuts.mjs'
import {decodeStep} from '../highlights/portable/transfer.mjs'
import {mountInspector} from './reference-inspector/panel.mjs'
import {quickEdit} from './quick-edit.mjs'
import {openingPrompt} from './first-prompt/index.mjs'
import {createGestures,firstStep} from './controls.mjs'
import {assemble} from './export.mjs'
import {lookup,fromParams,changed,href,remixChoices,saveEdit,shelf,toPath} from '../highlights/model.mjs'
const localKit=location.protocol==='file:'?globalThis.__ZC_OFFLINE__:undefined
const discover=makeDraw(profiles)
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)]
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ns=localKit?'zaochang.offline.v1.':'zaochang.studio.v1.'
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(ns+key))??fallback}catch{return fallback}}
const write=(key,val)=>{try{localStorage.setItem(ns+key,JSON.stringify(val));return true}catch{return false}}
function notice(s=''){
  const bar=$('#notice'),copy=bar.querySelector('#copy-original')
  delete bar.dataset.download
  bar.hidden=!s
  bar.textContent=s
  // Keep the option to open a separate draft when a download updates the notice.
  if(copy&&s)bar.append(copy)
}
function theme(t){
  const light=t==='paper'
  document.documentElement.dataset.theme=light?'paper':'night'
  $('#theme').textContent=light?'夜蓝':'纸白'
  $('meta[name=theme-color]').content=light?'#f5f3eb':'#0c121a'
}
theme(read('theme','night'))
$('#theme').onclick=()=>{theme(document.documentElement.dataset.theme==='paper'?'night':'paper');write('theme',document.documentElement.dataset.theme)}
let entries=[],cursor=0,player,revision=0,rows=[],current,ids=[],options={...defaults},slot=0,filter='',suggestion,coverMap
const dimension=['engine','world','feel']
const values=[available,['alpine','dusk','neon','ink'],['flow','snap','weight']]
function cover(p){
  if(localKit)return ''
  return '<div class="cover"><span>官方封面</span><img data-id="'+escape(p.id)+'" alt="" loading="lazy"></div>'
}
function loadCovers(){
  if(!coverMap)return
  for(const img of $$('img[data-id]:not([src])')){
    const id=img.dataset.id
    if(!Object.hasOwn(coverMap,id)){img.previousElementSibling.textContent='暂无封面';img.remove();continue}
    img.onerror=()=>{img.previousElementSibling.textContent='封面未载入';img.remove()}
    img.src='/covers/'+encodeURIComponent(id)+'.jpg'
  }
}
if(!localKit)fetch('/covers/index.json').then(r=>r.json()).then(rows=>{coverMap=rows;loadCovers()}).catch(()=>{coverMap={};loadCovers()})
function valid(s){
  return s?.version===1&&Array.isArray(s.ids)&&s.ids.length===3&&s.ids.every(id=>id===null||byId.has(id))&&
    validatePicks(s.ids,s.options?.picks)&&(!Object.hasOwn(s.options||{},'challenge')||
      s.options.challenge==='decision'&&Boolean(goalsFor({...offer(byId.get(s.ids[0]),0,s.options.picks?.[0]),target:s.options.target})))&&Number.isInteger(s.options?.seed)&&s.options.seed>0&&s.options.seed<=9999&&[3,5,7].includes(s.options.target)&&['normal','easy','hard'].includes(s.options.difficulty)
}
// A sample is a separate session draft. Opening or editing it must not truncate
// the user's current project, including versions beyond the current undo cursor.
let sampleKey='',pendingStep=null,pendingLocal=null,pendingHistory=null,pendingBranch=null,fastChange=false
const isHistory=s=>Array.isArray(s?.entries)&&s.entries.length<=25&&s.entries.every(valid)&&Number.isInteger(s.cursor)&&!!s.entries[s.cursor]
function sampleSession(key,stored){
  sampleKey=key
  entries=stored?.entries||[];cursor=stored?.cursor||0
  $('#sample-panel').hidden=false
  if(key.startsWith('copy-')){
    const anchor=$('#sample-panel a:first-child')
    if(anchor)anchor.hidden=true
    $('#sample-panel span').textContent='独立副本 · 原稿和重做记录已保留。副本只存在本标签页，离开前可存配方。'
  }
  // A same-URL navigation may reload the current history.state and reopen this
  // sample. Navigate to a distinct URL so the old entry still supports Back.
  const back=$('#sample-panel a:last-child')
  if(back)back.setAttribute('href','?workspace=1')
  if(back&&!localKit)back.onclick=event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
    event.preventDefault()
    location.assign(location.pathname+'?workspace=1')
  }
}
function remember(){
  let saved=false
  if(sampleKey){
    try{sessionStorage.setItem(ns+sampleKey,JSON.stringify({entries,cursor}));saved=true}catch{}
  }else saved=write('forge',{entries,cursor})
  $('#save-state').textContent=saved?(sampleKey?'仅本标签页 · 版本 ':'已存于本机 · 版本 ')+(cursor+1)+' / '+entries.length:'保存失败，建议下载配方'
  if(sampleKey){
    const link=document.createElement('a')
    link.href='?workspace=1'
    link.textContent=(sampleKey.startsWith('copy-')?'副本':'试作')+' · 回主稿 ↗'
    $('#save-state').append('　',link)
  }
  $('#undo').disabled=cursor<=0;$('#redo').disabled=cursor>=entries.length-1
}
function set(next,opts=options,msg='',origin=entries[cursor]?.origin,clip=entries[cursor]?.clip,roleHistory=next===ids?entries[cursor]?.roleHistory:null,playSource=(next[0]===ids[0]&&entries[cursor]?.clip===clip?entries[cursor]?.playSource:null)){
  const copy={version:1,ids:[...next],options:opts===options?changeRoles(next,ids,opts):{...opts}}
  if(lookup.has(clip))copy.clip=clip
  // This is a local editing preference. Do not disclose it in game files.
  if(playSource&&playSource===next[0])copy.playSource=playSource
  if(Array.isArray(roleHistory)&&roleHistory.length)copy.roleHistory=roleHistory
  if(Array.isArray(origin)&&next.some(id=>!id))copy.origin=next.map((id,i)=>id?null:origin[i])
  if(copy.options.challenge&&!goalsFor({...offer(byId.get(next[0]),0,copy.options.picks?.[0]),target:copy.options.target})){
    delete copy.options.challenge
    msg+=(msg?' ':'')+'新玩法没有这项进阶目标，已恢复基础目标。'
  }
  if(!valid(copy))return notice('选项无效，请重新选择。')
  if(copy.options.composition&&(!copy.ids.every(Boolean)||!plan(copy.ids,copy.options).config?.composition)){
    delete copy.options.composition
    msg+=(msg?' ':'')+'场景已改变，本版采用对应的默认背景。'
  }
  if(current?.config&&copy.ids.every(Boolean)&&copy.ids.some((v,i)=>v!==ids[i])){
    const changed=plan(copy.ids,copy.options)
    if(JSON.stringify(changed.config)===JSON.stringify(current.config)){
      msg+=(msg?' ':'')+'新旧参考对应同样的玩法、画面和手感，本局不变。可以选择标有不同效果的作品。'
    }
  }
  if(JSON.stringify(copy)!==JSON.stringify(entries[cursor])){
    entries=entries.slice(0,cursor+1).concat(copy).slice(-25);cursor=entries.length-1
  }
  notice(msg);show()
}
function selected(i){
  return current?.selections?.[i]||offer(rows[i],i,options.picks?.[i])
}
function effect(p,i){
  const choice=selected(i)
  if(!choice)return describe(null,i)
  if(i===2&&selected(0))return responseFor({...selected(0),feel:choice.feel,tempo:choice.tempo})
  if(i===1)return artFor(choice)
  return pickerCopy(choice,i).description
}
function chips(v){
  if(!v?.grade)return ''
  return '<span class="swatches" aria-label="'+(v.mode==='custom'?'自选配色':'来自公开截图的阴影、中间调和亮部')+'">'+v.grade.slice(0,3).map(hex=>'<i style="background:'+hex+'"></i>').join('')+'</span>'
}
function openTrait(i){
  player?.pause()
  const row=rows[i],choice=selected(i),offers=row.available[i]
  const guide=i===2&&current?.config?verifiedControl(row,current.config):null
  const branch=question(row,i,choice)
  const answered=choice?.rule==='author-answer'
  const preview=selected(0)
  const manual=offers.length?[]:values[i].map(k=>offer(row,i,'@'+k)).filter(Boolean)
  const variants=[]
  if(i===0&&choice&&!branch?.design){
    for(const pattern of ['sweep','switch','pulse']){
      const item=offer(row,0,'@'+choice.engine+'.'+pattern)
      if(item&&(offers.length||pattern!=='sweep'||item.key===choice.key))variants.push(item)
    }
  }
  $('#trait-title').textContent='《'+row.title+'》 · '+roles[i]
  $('#trait-intro').textContent=answered?'改回答仍算自定，也能选回参考特征。':
    offers.length?'选择本局要借的特征，当前项已标记。':'缺少可靠依据，自己指定只影响本局。'
  if(answered&&!offers.length)$('#trait-intro').textContent='当前回答已标记，改回答仍算自定。'
  const list=$('#trait-list')
  list.replaceChildren()
  const fork=i===0&&choice?explainFork(row,choice):null
  if(fork)$('#trait-intro').textContent=fork.question+' 下面两种玩法各取一条路。'
  const other=designPanel(i,choice,preview,item=>{
    $('#trait').close()
    set(ids,pickOptions(ids,i,item.key),roles[i]+'已改为你的设定。其余两项保留。可撤销。')
  })
  function group(title,items){
    if(!items.length)return
    if(title){
      const h=document.createElement('h3')
      h.textContent=title;list.append(h)
    }
    for(const v of items){
      const button=document.createElement('button')
      button.dataset.trait=v.key
      button.setAttribute('aria-pressed',String(choice?.key===v.key))
      const answer=v.rule==='author-answer'?branch?.choices.find(x=>'?'+x.value===v.key):null
      const {tag,description}=pickerCopy(v,i,preview)
      const lead=v.mode==='dossier'?'原有档案':answer?'你的回答 · 自定':v.mode==='custom'?'由你指定':v.origin+'「'+v.cues.join('、')+'」'
      const detail=i===1?artFor(v):i===2&&preview?responseFor({...preview,feel:v.feel,tempo:v.tempo}):description
      button.innerHTML='<b>'+escape(answer?answer.text+' · 自定':tag)+'</b><span>'+chips(v)+escape(detail)+'</span><small>'+escape(lead)+'</small>'+(v.proof?.note?'<small class="weak">'+escape(v.proof.note)+'</small>':'')
      if(v===guide){
        const caveat=document.createElement('small')
        caveat.textContent=v.limit
        button.append(caveat)
      }
      const contrast=fork?.choices.find(x=>x.key===v.key)
      if(contrast){
        button.dataset.contrast=contrast.kind
        button.innerHTML='<b>'+escape(contrast.label)+'</b><span>'+escape(contrast.action)+'。</span>'+
          '<small>'+escape(contrast.effect)+'。'+escape(contrast.cost)+'。</small>'+
          '<small class="provenance">'+escape(contrast.level)+' · '+escape(lead)+'</small>'+
          (contrast.needsConfirmation?'<small class="weak">这项是造场的联想，你可以改成自己的设定。</small>':'')
      }
      button.onclick=()=>{
        $('#trait').close()
        if(choice?.key===v.key)return
        set(ids,pickOptions(ids,i,v.mode==='dossier'&&offers[0]?.key===v.key?null:v.key),
          v.mode==='custom'?roles[i]+'已自定为「'+(answer?.text||label(v,i))+'」，不算原作特征。可撤销。':'已选择「'+tag+'」。可撤销。')
      }
      list.append(button)
    }
  }
  // Keep ?answer and @manual distinct even if the base parameters happen to match.
  const replies=(branch?.choices||[]).map(c=>offer(row,i,(branch.design?'~':'?')+c.value)).filter(Boolean)
  if(answered){
    if(!replies.some(v=>v.key===choice.key))replies.unshift(choice)
    group(branch?.question||'上次的回答',replies)
  }
  if(guide)group('这局可以试的原作操作',[guide])
  if(choice?.rule==='separate-control')group('已保留的自定手感',[choice])
  if(fork){
    const pair=fork.choices.map(c=>offers.find(o=>o.key===c.key)).filter(Boolean)
    group('',pair)
    group('其他参考特征',offers.filter(o=>!pair.includes(o)))
  }else group(answered?'参考特征':'',offers)
  if(!answered||i===0)group(answered?'指定其它玩法':'',manual)
  group('同类玩法，自己改编',variants)
  if(!answered&&offers.length&&replies.length){
    const why=explainQuestion(row,i,branch,choice)
    group(branch.question+' · 自定',replies)
    const note=document.createElement('p')
    note.textContent=why.retains+' '+why.cost
    list.querySelector('h3:last-of-type').after(note)
  }
  if(choice?.rule==='author-design')list.prepend(other)
  else if(offers.length)list.append(other)
  else list.prepend(other)
  if(i===2&&current?.config){
    const token=revision
    const applyResponse=(value,label)=>{
      if(token!==revision||!value)return
      $('#trait').close()
      set(ids,pickOptions(ids,2,value.key),'已将手感改为「'+label+'」。沿用原节奏，保留另外两项。可撤销。')
    }
    list.prepend(feelStudy(current.config,engine=>import('../../production/forge/'+engine+'/index.mjs'),applyResponse))
    const comparison=offerTest(row,current.config,applyResponse)
    if(comparison)list.prepend(comparison)
  }
  $('#trait').showModal()
  $('#trait-title').focus();list.scrollTop=0
  if(answered)list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
}
function drawRows(){
  $('#roles').innerHTML=rows.map((p,i)=>{
    const choice=selected(i)
    const weak=choice?.proof?.decision==='confirm'
    const origin=choice?choice.mode==='dossier'?'档案':choice.mode==='custom'?'自定':weak?'联想':choice.measurement?'截图取色':choice.confidence==='partial'?'建议':'提炼':'待补'
    const more=!p?'':choice?.rule==='author-answer'?'改回答':i===0&&choice?'换玩法':i===2&&choice&&current?.config?'试手感':p.available[i].length>1?'换特征':!p.available[i].length?'自己定':weak?'看依据':question(p,i)?'换思路':'自己调'
    return '<div class="reference"><div class="ref-top"><strong>0'+(i+1)+'　'+roles[i]+'</strong><span>'+escape(p?selectionName(choice,i,selected(0)):'待选')+(choice?.mode==='custom'?' · 自定':'')+(weak?' <i class="weak">联想</i>':'')+'</span>'+
      (more?'<button class="trait-link" data-edit-trait="'+i+'">'+more+' ›</button>':p?'<small class="basis">'+origin+'</small>':'')+'</div>'+
      '<button class="ref" data-slot="'+i+'" aria-label="更换'+roles[i]+'参考" title="点击更换'+roles[i]+'">'+(p?cover(p)+'<div><b>'+escape(p.title)+'</b><small>'+chips(choice)+escape(choice?.mode==='custom'&&choice.rule!=='author-answer'?'自选设置，未取自这款参考。'+effect(p,i):effect(p,i))+'</small></div>':'<div class="cover">＋</div><b>选择'+roles[i]+'参考</b>')+'<em>›</em></button></div>'
  }).join('')
  for(const b of $$('#roles [data-slot]'))b.onclick=()=>openPicker(+b.dataset.slot)
  for(const b of $$('[data-edit-trait]'))b.onclick=()=>openTrait(+b.dataset.editTrait)
  loadCovers()
}
const manual=new Map(profiles.slice(200).filter(r=>r.editorial).map(r=>[r.id,'待复核']))
const reviews=localKit?Promise.resolve(localKit.review):fetch('/library/dna/review.json').then(r=>r.json())
reviews.then(data=>{
  for(const row of data.records)manual.set(row.id,row.level)
  annotate()
}).catch(()=>{})
function annotate(){
  $$('.ref-top strong').forEach((el,i)=>{
    const state=manual.get(rows[i]?.id)
    if(state==='待复核')el.title='该档案的体验描述尚待逐项复核'
  })
  const foot=$('#quality')
  if(foot)foot.textContent=current?.coverage==='custom'?'标为自定的特征来自你的补选。':current?.coverage==='rule'?'从所选作品的公开描述提炼。参数为设计推演，未测量原作数值。':rows.some(p=>manual.get(p?.id)==='待复核')?'组合含待复核的参考。请以本局实际表现为准。':'参数为造场的设计推演，并非原作数值。'
}
async function offerRecovery(token,index){
  const incoming=entries[cursor].origin?.[index]||ids[index]
  if(!incoming)return
  try{
    const {records}=await import('../../library/live-catalog.mjs')
    const record=records.find(r=>r.id===incoming)
    if(!record||token!==revision)return
    const area=$('.missing')
    const name=document.createElement('p')
    name.textContent='《'+record.title+'》'+(ids[index]?'缺少'+roles[index]+'依据。':ids.includes(incoming)?'已用于'+roles[ids.indexOf(incoming)]+'，请为'+roles[index]+'另选一款。':'尚无对应档案。')
    if(!ids[index])area.querySelector('p').replaceWith(name)
    const {suggestions}=await import('../../library/recovery/index.mjs')
    if(token!==revision)return
    const candidates=suggestions(record,index,profiles.filter(p=>p.available[index].length),[...ids].filter(Boolean))
    if(!candidates.length)return
    const intro=document.createElement('p')
    intro.textContent='也可以明确改用以下相近参考'
    area.append(intro)
    for(const item of candidates){
      const other=byId.get(item.id)
      if(!other||ids.includes(item.id))continue
      const button=document.createElement('button')
      button.className='proposal';button.dataset.offer=item.id
      button.textContent='改用《'+other.title+'》 · '+item.reason
      button.onclick=()=>{
        const chosen=[...ids];chosen[index]=other.id
        set(chosen,options,'已将'+roles[index]+'参考从《'+record.title+'》改为《'+other.title+'》。可撤销。')
      }
      area.append(button)
    }
  }catch{}
}
function renderRemix(){
  const post=lookup.get(entries[cursor]?.clip)
  $('#remix-panel').hidden=!post
  document.body.classList.toggle('editing',Boolean(post))
  const share=$('#portable')
  share.disabled=true
  share.textContent=post?'导出分享版 ↓':'导出可改版 ↓'
  share.title='下载一个可以在本地试玩、改版、再导出的 HTML 文件'
  share.classList.add('primary')
  $('#share-start').hidden=true
  $(post?'.finish':'.exports').append($('#share-start'),share)
  // Comparing a clip's target is an explicit, single-number opt-in. Keep
  // the saved game independent from everything else in the source clip.
  const ticket=$('#goal-ticket'), prior=post?.config, now=current?.config
  const allowed=!!(prior&&now&&prior.engine===now.engine&&prior.pattern===now.pattern&&prior.target!==now.target)
  ticket.checked=false
  $('#target-share').hidden=!allowed
  $('#target-pair').textContent=allowed?'附上目标对照 '+prior.target+' → '+now.target+'，朋友能切换试玩':''
  const note=receiptFor(prior,now)
  const facets={world:'场景',feel:'操控',difficulty:'难度',pattern:'玩法',challenge:'进阶'}
  $('#note-ticket').checked=false
  $('#note-share').hidden=!note
  $('#note-fields').textContent=note?'附上改动说明　'+Object.keys(note).map(k=>facets[k]).join('、'):''
  if(!post)return
  $('#source-back').href=localKit?'./index.html?clip='+post.id:href(post.id)
  $('#source-back').hidden=!!localKit&&!localKit.gallery
  $('#keep').hidden=!!localKit
  $('#edit-label').textContent='改编自「'+post.channel.name+'」的《'+post.title+'》'
  $('#looks').replaceChildren()
  $('#original').onclick=()=>set(post.recipe.ids,post.recipe.options,'已还原视频中的版本。')
  $('#keep').disabled=true
  if(!current?.config){$('#change').textContent='补齐参考后再保存';return}
  const data=compact(current),diff=changed(post.recipe,data)
  const originChanged=data.ids.some((id,i)=>id!==post.recipe.ids[i]||
    (data.options.picks?.[i]??null)!==(post.recipe.options.picks?.[i]??null))
  const byAuthor=current.selections.flatMap((v,i)=>v?.mode==='custom'&&v.key!==post.recipe.options.picks?.[i]?[roles[i]]:[])
  const attribution=byAuthor.length?byAuthor.join('、')+'由你指定':'参考已调整'
  $('#change').textContent=diff.length?'已改 '+diff.join('、'):originChanged?
    '试玩参数相同 · '+attribution+'，可存配方':'原版配方 · 点下方按钮换个感觉'
  const previous=shelf().some(row=>row.path===toPath(data,post.id))
  $('#keep').disabled=!diff.length||previous
  $('#keep').textContent=previous?'已存到我的改版':'保存改版'
  $('#keep').onclick=()=>{
    if(!saveEdit(post.id,data))return notice('未保存，请确认有实际改动并允许本机存储。')
    $('#keep').textContent='已存到我的改版';$('#keep').disabled=true
    notice('已保存。你可以在发现页的「我的改版」中继续。')
  }
  for(const k of ['world','feel']){
    const choice=remixChoices(data,k)[0]
    if(!choice)continue
    const b=document.createElement('button')
    b.dataset.quick=k
    b.title='更换'+(k==='world'?'画面':'手感')+'参考为「'+choice.title+'」'
    b.textContent=(k==='world'?'换成':'手感换成')+choice.label
    b.onclick=()=>set(choice.recipe.ids,choice.recipe.options,'已将'+(k==='world'?'画面':'手感')+'参考换成「'+choice.title+'」。其余设置保持不变。')
    $('#looks').append(b)
  }
  const detach=document.createElement('button')
  detach.dataset.independent=''
  detach.textContent='另开独立版'
  detach.title='保留三款与设置，解除和原片的关联。原来的改版仍在。'
  detach.onclick=()=>set(data.ids,data.options,'已独立保存为工作台草稿，未更改原片或已保存的改版。',null,null)
  $('#looks').append(detach)
  if(localKit)return
  const mine=document.createElement('a')
  mine.href='/studio/highlights/?kind=mine';mine.textContent='我的改版 ↗'
  $('#looks').append(mine)
}
$('#portable').onclick=()=>exportPortable()
async function exportPortable(ticket=null,take=null){
  if(!player||!current?.config||$('#portable').disabled)return false
  const token=revision, input=compact(current)
  const previous=lookup.get(entries[cursor]?.clip)?.config
  const targetFrom=$('#goal-ticket').checked&&previous?.engine===current.config.engine&&previous?.pattern===current.config.pattern&&previous.target!==current.config.target?previous.target:null
  const editsFrom=$('#note-ticket').checked?previous:null
  const point=take?null:player.baton?.()??null
  player.pause();$('#portable').disabled=true
  try{
    const {makePortable}=await import('../highlights/portable/index.mjs')
    const pack=await makePortable(input,localKit?.read,{targetFrom,editsFrom,point,ticket,take})
    if(token!==revision)return
    if(!take&&JSON.stringify(point)!==JSON.stringify(player.baton?.()??null))return notice('起点刚有变化，未生成旧版。请按当前起点重新导出。')
    download(pack.filename,pack.html,'text/html')
    notice(take?'已生成回放版。朋友可先看操作，再从同一刻接手。':(ticket?'已附挑战题。':'')+(point?'刚下载的文件已附接力点，朋友能直接接手，也能从头玩。':'刚下载的文件从头开始。')+(targetFrom===null?'已生成可再创作的 HTML。':'已生成分享版，朋友能试 '+targetFrom+' 和 '+input.options.target+' 两个目标。')+(editsFrom?'打开后可见本次改动。':'下载后可直接交给朋友，无需造场账号。'))
    $('#notice').dataset.download='yes'
    return true
  }catch{notice('暂时没能导出。请保留当前配方，再试一次。')}
  finally{if(token===revision)$('#portable').disabled=false}
}
function consultation(index,required=false){
  const box=$('#consult')
  box.hidden=true;box.replaceChildren()
  if(!current||!rows[index]||selected(index)?.mode==='custom')return
  const token=revision
  const brief=authorBrief(current,{
    onPause:()=>player?.pause(),
    onApply:(next,text)=>{
      if(token!==revision)return
      set(next.ids,next.options,text,entries[cursor]?.origin,entries[cursor]?.clip,entries[cursor]?.roleHistory)
      $('#notice').scrollIntoView({block:'start',behavior:'instant'})
    },
    paint:async(canvas,config,valid)=>{
      const {createScene}=await import('../../production/forge/'+config.engine+'/index.mjs')
      if(!valid()||token!==revision)return
      const scene=decorate(artFactory(createScene))(config)
      const stage=document.createElement('canvas')
      stage.width=960;stage.height=540
      scene.draw(stage.getContext('2d'))
      const ctx=canvas.getContext('2d')
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(stage,0,0,canvas.width,canvas.height)
      canvas.hidden=false
    }
  })
  if(brief){box.append(brief);box.hidden=false;return}
  // A settled proposal can be compared within its own family. Do not show
  // fallback catalogue guesses for a different kind of game in this slot.
  if(!required&&index===0&&current.status==='ready'&&!current.tentative.length&&!$('#rehearse-more').hidden){
    box.hidden=false
    const button=document.createElement('button')
    button.type='button'
    button.textContent=current.config.engine==='workshop'?'比较三种经营玩法 ↗':'试玩其他改法 ↗'
    button.onclick=()=>{if(token===revision)$('#rehearse-more').click()}
    box.append(button)
    return
  }
  const branch=question(rows[index],index,selected(index))
  if(!branch)return
  box.hidden=false
  const details=document.createElement('details')
  details.open=required
  const title=document.createElement('summary')
  const why=explainQuestion(rows[index],index,branch,selected(index))
  details.dataset.basis=why.kind
  const strength=({partial:'可借一步',preference:'由你改编',unsupported:required?'需换方向':'另选动作'})[why.kind]
  title.textContent=(required?strength:'换个思路 · '+strength)+' · '+branch.question
  const caption=document.createElement('p')
  caption.textContent='《'+rows[index].title+'》 · '+why.retains+' '+why.cost
  const replies=document.createElement('div')
  for(const choice of branch.choices){
    const button=document.createElement('button')
    button.type='button';button.dataset.answer=choice.value
    const strong=document.createElement('b'),sub=document.createElement('span')
    strong.textContent=choice.text
    sub.textContent=index===2&&selected(0)?.engine==='pulse'?responseFor({...selected(0),feel:choice.value}):choice.detail
    button.append(strong,sub)
    button.onclick=()=>{
      const picks=[...options.picks||[null,null,null]]
      picks[index]=(branch.design?'~':'?')+choice.value
      set(ids,{...options,picks},'三款名称保留。'+roles[index]+'由你指定为「'+choice.text+'」，不再归为原作特征。可撤销。')
      $('.preview-title').scrollIntoView({block:'nearest'})
    }
    replies.append(button)
  }
  details.append(title,caption,replies)
  details.ontoggle=()=>{if(details.open)player?.pause()}
  box.append(details)
}
const artDialog=$('#art-choices')
let visualPanel=null
function closeArt(){
  visualPanel?.destroy()
  visualPanel=null
  if(artDialog.open)artDialog.close()
  $('#art-slot').replaceChildren()
}
$('#art-cancel').onclick=closeArt
artDialog.addEventListener('close',()=>{if(!artDialog.open)closeArt()})
function configureArt(token,c,source){
  const btn=$('#composition'),q=questChoice(c)
  btn.hidden=true;btn.onclick=null
  if(!q||typeof OffscreenCanvas!=='function'||typeof Path2D!=='function')return
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches
  btn.textContent=c.composition?'看原背景 · '+q.before:'试试'+q.after+'背景'
  btn.hidden=false
  btn.onclick=()=>{
    if(revision!==token)return
    player.pause()
    closeArt()
    visualPanel=mountVisualChoice($('#art-slot'),{
      config:c,create:wrapGoal(source),decorate,still,valid:()=>token===revision,
      onConfirm({composition}){
        if(token!==revision)return
        closeArt()
        if((c.composition||null)===composition)return
        const next={...options}
        if(composition)next.composition=composition
        else delete next.composition
        set(ids,next,'已选'+(composition?q.after:q.before)+'背景，原来的动作和手感没变。可撤销。')
      }
    })
    if(!visualPanel){notice('此设备暂时不能对比背景，原版保留。');return}
    artDialog.showModal()
  }
}
function artFactory(create){
  return withQuestArt(create,{...questScreen(),
    onFallback:()=>notice('当前设备无法绘制自选背景，已显示原景。')})
}
async function show(){
  closeArt()
  $('#reference-tools').hidden=true
  mountInspector($('#reference-inspector'),null)
  $('#composition').hidden=true
  $('#copy-original')?.remove()
  const token=++revision,carried=pendingStep,received=pendingLocal,retrace=pendingHistory,branch=pendingBranch,fromQuick=fastChange
  fastChange=false
  pendingStep=null;pendingLocal=null;pendingHistory=null;pendingBranch=null
  ;({ids,options}=entries[cursor])
  rows=ids.map(id=>byId.get(id))
  current=rows.every(Boolean)?plan(ids,options):null
  player?.destroy();player=null;$('#player').replaceChildren()
  const ready=current?.status==='ready'
  drawRows();remember();annotate();renderRemix()
  offerRehearsal($('#decision-lab'),$('#rehearse-more'),current,{
    pause:()=>player?.pause(),
    active:()=>token===revision,
    async load(config){
      const {createScene}=await import('../../production/forge/'+config.engine+'/index.mjs')
      return decorate(config.engine==='quest'?artFactory(wrapGoal(createScene)):wrapGoal(createScene))
    },
    apply:(next,changes,point)=>{
      if(token!==revision)return
      const selected=changes.map(x=>x.role+'「'+x.text+'」').join('、')
      pendingStep=point
      set(next.ids,next.options,'已采用'+selected+'。三款分工不变，自选项可撤销。'+(point?'已带入试玩位置，请在刷新前导出接力版。':''),entries[cursor]?.origin,entries[cursor]?.clip,entries[cursor]?.roleHistory)
      $('.preview-title').scrollIntoView({block:'nearest'})
    }
  })
  const lunch=$('#try-lunch')
  lunch.hidden=!(ready&&current.config.engine==='workshop'&&(!localKit||localKit.gallery))
  if(lunch.hidden)lunch.removeAttribute('href')
  else lunch.href=localKit?'./orchard/lunch.html':'/studio/orchard/queue-trial/'
  const market=$('#try-market')
  market.hidden=lunch.hidden
  if(market.hidden)market.removeAttribute('href')
  else market.href=localKit?'./orchard/market.html':'/studio/orchard/market16/play.html'
  const quote=$('#try-decision')
  quote.hidden=lunch.hidden
  if(quote.hidden)quote.removeAttribute('href')
  else quote.href=localKit?'./orchard/quote.html':'/studio/orchard/decision17/play.html'
  const practice=$('#try-practice'),group=current?.config?.engine
  const samples={
    workshop:['回头客 · 明天谁先来？','/studio/orchard/two-shifts18/play.html','orchard/returning.html'],
    traverse:['雪峰 · 什么时候松手？','/studio/forge/practice18/travel-web.html','practice/travel.html'],
    survive:['追光 · 早一拍能保住两颗心吗？','/studio/forge/practice18/survival-web.html','practice/survival.html'],
    story:['潮灯渡口 · 上一回合留下什么？','/research/opensource/choices18/lab.html','practice/ferry.html']
  }
  const trial=samples[group==='promise'?'story':group]
  practice.hidden=!(ready&&trial&&(!localKit||localKit.gallery))
  if(practice.hidden)practice.removeAttribute('href')
  else{
    practice.textContent='独立试玩 · '+trial[0]+' ↗'
    practice.href=localKit?'./'+trial[2]:trial[1]
  }
  const [objective,unit]=goalUnit(current?.config)
  $('#target').parentElement.querySelector('legend').textContent=objective
  for(const b of $$('#target button'))b.textContent=b.dataset.value+' '+unit
  for(const key of ['difficulty','target'])for(const b of $$('#'+key+' button'))b.setAttribute('aria-pressed',String(String(options[key])===b.dataset.value))
  for(const id of ['html','json','route'])$('#'+id).disabled=true
  $('#arrange').disabled=false
  // An offline browser may paint the controls before loading the module.
  // Enable them only after their handlers have actually been attached.
  for(const b of $$('button[data-boot]')){b.disabled=false;b.removeAttribute('data-boot')}
  $('#free-pick').disabled=false
  $('#total').textContent=profiles.length.toLocaleString('en-US')+' 款 · '+available.length+' 种玩法'
  const goal=goalsFor(current?.config)
  $('#challenge-option').hidden=!goal
  if(goal){
    $('#challenge').setAttribute('aria-pressed',String(Boolean(current.config.challenge)))
    $('#challenge').textContent=(current.config.challenge?'✓ 进阶中 · ':'加个挑战 · ')+goal.title
    $('#challenge-option p').textContent=goal.description
    const detail=$('#goal-advice'),info=explainGoal(current.config)
    detail.hidden=!info
    if(info){
      detail.querySelector('summary').textContent=current.config.challenge?'第一步怎么做？':'要不要加这个挑战？'
      detail.querySelectorAll('li').forEach((li,i)=>{li.lastElementChild.textContent=[info.base,info.extra,info.tip,info.example][i]})
      detail.open=Boolean(current.config.challenge)
    }
  }
  $('#more').hidden=true
  $('#scope').hidden=true
  $('#consult').hidden=true;$('#consult').replaceChildren()
  if(!ready){
    $('#name').textContent='确认三款参考';$('#badge').textContent='';$('#active').textContent='待补充'
    $('#player').innerHTML='<div class="missing"><h2>还差一步</h2><p></p><button class="primary"></button></div>'
    const index=current?.missing?.[0]??Math.max(0,rows.findIndex(r=>!r))
    const original=entries[cursor]?.origin?.[index]
    if(current?.missing?.length){
      $('.missing h2').textContent=current.missing.length>1?'三款都保留，缺的由你定':'请定一下'+roles[index]
    }
    $('.missing p').textContent=rows[index]?'现有资料没能确定'+(current?.missing||[index]).map(i=>roles[i]).join('、')+'。':
      original&&ids.includes(original)?'这款已用于'+roles[ids.indexOf(original)]+'，请为'+roles[index]+'另选一款。':
      original&&!byId.has(original)?'没有找到原选作品，请补选'+roles[index]+'。':'请补选'+roles[index]+'参考。'
    $('.missing button').textContent='选择'+roles[index]+'参考';$('.missing button').onclick=()=>openPicker(index)
    $('#explain').textContent='补选、换位或换作品后可以撤销。'
    if(rows[index]){
      consultation(index,true)
      if(!$('#consult').hidden){
        // Keep the primary repair question immediately below the problem, above optional replacements.
        $('.missing').classList.add('has-consult')
        $('.missing p').replaceWith($('#consult').firstElementChild)
        $('#consult').hidden=true
      }
      const btn=document.createElement('button')
      btn.className=$('.missing .decision-sheet')?'secondary':'primary';btn.dataset.assign=index;btn.textContent='更多'+roles[index]+'选项'
      btn.onclick=()=>openTrait(index)
      const browse=$('.missing > button')
      browse.className='';browse.before(btn)
      const swap=current?.alternatives?.[0]
      if(swap){
        const b=document.createElement('button')
        b.className='order-choice';b.dataset.reorder=''
        const move=prepareMove(swap)
        b.textContent='按这个分工重排　'+move.summary
        b.onclick=()=>applyMove(move,'已按你的选择调整三款分工。可撤销。')
        $('.missing').append(b)
      }
    }
    if(!localKit&&rows[0]?.orchard){const orchard=document.createElement('a');orchard.href='/studio/orchard/';orchard.textContent='先试玩采收经营原型 ↗';$('.missing').append(orchard)}
    else offerRecovery(token,index)
    return
  }
  const p=current,c=p.config
  $('#name').textContent=p.title;$('#active').textContent=({dossier:'实景预览',rule:'特征试作',custom:'自定试作'})[p.coverage]
  $('#badge').textContent=labels[c.engine]+' · '+selectionName(p.selections[1],1)+(c.composition?' · '+questChoice(c).after:'')
  const summary=$('#scope')
  const retention=decisionScope(p.rows[0],p.selections[0]),opening=firstStep(c),decision=decisionFor(c)
  if(p.coverage!=='dossier'){
    const tentative=p.tentative.map(i=>roles[i]).join('、')
    const sub=[p.coverage==='custom'?'含你的改编':'',tentative?tentative+'属创意联想':''].filter(Boolean).join(' · ')||retention.title
    const idx=p.tentative.find(i=>question(rows[i],i,p.selections[i]))??p.selections.findIndex((v,i)=>v.mode==='rule'&&v.confidence==='partial'&&question(rows[i],i,v))
    if(idx>=0)consultation(idx)
    summary.hidden=false
    summary.innerHTML='<b'+(tentative?' class="weak"':'')+'>'+escape(sub)+'</b><span>'+escape(opening||p.boundary)+'</span>'
  }
  const fork=decision?'<details class="decision-tip"><summary>'+escape(decision.prompt)+'</summary><p>'+escape(decision.move+' '+decision.cost)+'</p><p>也可以试试 · '+escape(decision.alternative)+'</p></details>':''
  $('#explain').innerHTML=fork+'<details><summary>这三款各自改变了什么？有哪些没做到？</summary><p>'+escape(p.summary)+'</p>'+
    '<p><b>'+escape(retention.title)+'</b>　'+escape(retention.why)+' '+escape(retention.loss)+'</p>'+
    p.contributions.map((s,i)=>'<p>'+escape(s)+' <a rel="noopener noreferrer" target="_blank" href="'+escape(p.selections[i]?.source||rows[i].source)+'">来源 ↗</a></p>').join('')+
    p.gaps.map(s=>'<p>'+escape(s)+'</p>').join('')+'<p>路线编号 '+c.seed+'。<span id="quality"></span></p></details>'
  annotate()
  try{
    const {createScene}=await import('../../production/forge/'+c.engine+'/index.mjs')
    if(token!==revision)return
    const create=decorate(c.engine==='quest'?artFactory(wrapGoal(createScene)):wrapGoal(createScene))
    const kit=batonKit()
    const source=clipCommands(entries[cursor]?.clip,kit.tag(c))
    player=mountBaton($('#player'),create,c,createGestures,openingPrompt,mountPlayer,kit,{
      source,carried,received,retrace,choice:choicesFor(c),invite:exportPortable,exportTake:take=>exportPortable(null,take),download:()=>$('#portable').click(),
      edit(){
        if(token!==revision)return
        const historyStep=player.previous?.()
        quickEdit(c,!!historyStep,choice=>{
          if(token!==revision)return
          const next={...options,target:choice.target,difficulty:choice.difficulty}
          if(choice.challenge)next.challenge='decision'
          else delete next.challenge
          if(historyStep&&choice.difficulty===c.difficulty&&choice.target===c.target)pendingHistory=historyStep
          fastChange=true
          set(ids,next,pendingHistory?'可用原选择试新规则，再决定要不要附上接力点。':'已换成你的版本，三款分工保留。试玩满意后可导出。')
        },$('#reference-tools').hidden?null:i=>{
          if(token!==revision)return
          const details=$('#reference-tools')
          details.open=true
          const tab=$('#reference-inspector').firstElementChild?.shadowRoot?.querySelector('[data-slot="'+i+'"]')
          tab?.click()
          details.scrollIntoView({block:'start',behavior:'instant'})
          tab?.focus({preventScroll:true})
        })
      },
      onPoint(attached,detail){
        if(token!==revision)return
        const label=$('#share-start')
        label.hidden=false
        label.textContent=attached?'分享版 · 从接力点开始'+(detail?' · '+detail:''):'分享版 · 从头开始'
        if($('#notice').dataset.download)notice(attached?'已更新接力点，重新导出才会改变分享版。':'已移除接力点。下次导出的分享版从头开始，之前下载的文件不变。')
      }
    })
    if(carried||received||fromQuick)$('#player').scrollIntoView({block:'start',behavior:'instant'})
    if(branch!==null&&carried)player.preview?.(branch)
    if(retrace){
      const use=$('#player [data-baton=retrace]')
      use?.scrollIntoView({block:'center'});use?.focus({preventScroll:true})
    }
    configureArt(token,c,createScene)
    $('#more').hidden=false
    let last
    try{if(entries[cursor-1])last=readRecipe(entries[cursor-1])}catch{}
    // Comparisons run in disposable copies. Reset their controls on every edit.
    try{
      const panel=mountInspector($('#reference-inspector'),p,{previous:last,create,opening:player.snapshot(),player:$('#player'),
        acceptTouch(recipe){
          if(token!==revision)return
          const next=readRecipe(recipe)
          if(!comparable(c,next.config,2)||!ids.every((id,i)=>id===next.ids[i]))return
          fastChange=true
          set(next.ids,next.options,'已按对照换成你选的手感。三款分工、玩法和画面不变。可撤销。')
        }
      })
      $('#reference-tools').hidden=!panel
    }catch{notice('暂时无法比较参考效果，仍可正常试玩和导出。')}
    const priorSlot=[1,2].find(i=>comparable(c,last?.config,i)&&last.ids.every((id,k)=>k===i||p.ids[k]===id))
    const compare=$('#compare')
    compare.textContent=priorSlot?'对比上版'+roles[priorSlot]:'试两版画面或手感'
    compare.title=priorSlot?'用同一段操作对比这次改动和上个版本':'同一操作，尝试另一款参考的画面或手感。其他设置不变。'
    compare.onclick=async()=>{
      player.pause()
      try{
        const {showComparison}=await import('./compare.mjs')
        if(token!==revision)return
        showComparison($('#compare-dialog'),p,last,create,(next,i)=>{
          if(token===revision)set(next.ids,next.options,'只更换了'+roles[i]+'参考。可以撤销，回到 A 版。')
        },priorSlot||2)
      }catch{notice('对照没有载入，你的原局已保留。')}
    }
    $('#sheet').onclick=async()=>{
      player.pause()
      try{
        const {productionNote}=await import('./production-note.mjs')
        if(token!==revision)return
        download('造场-'+c.engine+'-'+c.seed+'-制作单.md',productionNote(p),'text/markdown;charset=utf-8')
        notice('制作单已导出，包含三项参考的依据、玩法取舍和后续试验建议。')
      }catch{notice('制作单暂时没有载入，游戏仍可继续。')}
    }
    $('#portable').disabled=false
    for(const id of ['html','json','route'])$('#'+id).disabled=false
  }catch{
    if(token!==revision)return
    $('#player').innerHTML='<div class="missing">场景没有载入，已保留参考。请刷新页面重试。</div>'
    $('#active').textContent='未就绪'
  }
}
let guided=null,guidedPicks=[],guideSteps=[]
function startGuide(){
  guided=[];guidedPicks=[];guideSteps=[]
  openPicker(0)
}
$('#guide').onclick=startGuide
$('#choose').addEventListener('close',()=>{if(!$('#choose').open){guided=null;guideSteps=[]}})
function saveStep(id,key){
  guideSteps[slot]={id,key,filter,query:$('#query').value,limit:limitNow,top:$('#list').scrollTop,left:$('#filters').scrollLeft}
}
$('#prior').onclick=()=>{
  if(!guided?.length)return
  saveStep(guideSteps[slot]?.id,guideSteps[slot]?.key)
  guided.pop();guidedPicks.pop()
  openPicker(guided.length)
}
function featured(){
  const chosen=[]
  const key=dimension[slot]
  for(const code of values[slot]){
    const options=profiles.filter(p=>p[key]===code&&!(guided||ids).includes(p.id))
    const seen=new Set()
    for(const p of options){
      const label=slot===0?p.pattern:slot===1?p.engine:p.world
      if(!seen.has(label)){chosen.push(p);seen.add(label)}
      if(seen.size===2)break
    }
  }
  return chosen
}
function guideChoice(i){
  return guided?offer(byId.get(guided[i]),i,guidedPicks[i]):selected(i)
}
function openPicker(i){
  player?.pause();slot=i
  const prior=guided&&guideSteps[i]
  filter=prior?.filter??'featured'
  $('#choose-title').textContent=(guided?(i+1)+' / 3　':'')+'选择'+roles[i]+'参考'
  $('#query').value=prior?.query||''
  $('#step-info').hidden=!guided
  $('#prior').hidden=!guided?.length
  if(guided)$('#picked').textContent=guided.length?guided.map((id,k)=>{
    const v=guideChoice(k)
    return roles[k]+'用《'+byId.get(id).title+'》 · '+(v?selectionName(v,k):'待补选')
  }).join('　/　'):'先选怎么玩。搜作品名也能找到待补选的参考。'
  const filters=i===0?['featured','mainPlay','partPlay','grounded','']:['featured','grounded','']
  const text={featured:'精选',mainPlay:'主要玩法',partPlay:'含局部动作',grounded:'有依据'}
  $('#filters').innerHTML=filters.concat(values[i]).map(k=>'<button data-filter="'+k+'">'+(text[k]||labels[k]||'全部')+'</button>').join('')
  for(const b of $$('#filters button'))b.onclick=()=>{filter=b.dataset.filter;results()}
  results(prior?.limit)
  if(!$('#choose').open)$('#choose').showModal()
  if(!guided)$('#query').focus()
  else $('#choose-title').focus()
  $('#list').scrollTop=prior?.top||0
  $('#filters').scrollLeft=prior?.left||0
}
// Only a reorder of this same trio carries its previous role choices. This is
// local history metadata, never part of a recipe, score or global preference.
function recalled(id,i){
  const saved=entries[cursor]?.roleHistory
  const key=Array.isArray(saved)&&saved.find(x=>x?.id===id&&x.slot===i)?.key
  return typeof key==='string'?offer(byId.get(id),i,key):null
}
function prepareMove(next,active=-1,feature=null){
  const opts=changeRoles(next,ids,options)
  const picks=opts.picks?.slice()||[null,null,null]
  const history=[]
  for(const id of ids.filter(Boolean)){
    for(let i=0;i<3;i++){
      const v=ids[i]===id?selected(i):recalled(id,i)
      if(v)history.push({id,slot:i,key:v.key})
    }
  }
  const changes=[]
  for(let i=0;i<3;i++){
    if(ids[i]===next[i])continue
    picks[i]=i===active?feature:recalled(next[i],i)?.key||null
    changes.push(i)
  }
  if(picks.some(Boolean))opts.picks=picks
  else delete opts.picks
  const chosen=next.map((id,i)=>offer(byId.get(id),i,picks[i]))
  const summary=changes.map(i=>{
    if(!next[i])return roles[i]+'留空'
    const v=chosen[i]
    const {tag,description}=pickerCopy(v,i,chosen[0])
    return roles[i]+'用《'+byId.get(next[i]).title+'》 · '+tag+(v&&i===0?'（'+description+'）':'')
  }).join('。')
  const issue=changes.some(i=>!chosen[i])?' 互换后需要补选特征。':''
  const manual=changes.some(i=>selected(i)?.mode==='custom')?' 本次会替换原分工的自定项。':''
  return {next,opts,history,summary:summary+'。'+issue+manual}
}
function applyMove(move,msg){
  set(move.next,move.opts,msg,undefined,undefined,move.history)
}
let swapPlan=null,limitNow=48
function clearSwap(){swapPlan=null;$('#swap').hidden=true;$('#list').hidden=false}
$('#cancel-swap').onclick=clearSwap
$('#confirm-swap').onclick=()=>{
  if(!swapPlan)return
  const move=swapPlan
  clearSwap()
  $('#choose').close()
  applyMove(move,'已按预告互换分工。可撤销。')
}
function results(limit=48){
  const previousTop=$('#list').scrollTop
  limitNow=limit
  clearSwap()
  for(const b of $$('#filters button'))b.setAttribute('aria-pressed',String(filter===b.dataset.filter))
  const query=$('#query').value.trim()
  const {matches:visible,other,taken,cross,hiddenName}=filterChoices(slot,filter,query,{exclude:guided||[],pool:filter==='featured'?featured():profiles})
  const future=cross>=0?'命中'+roles[cross]+'，此步只选'+roles[slot]:guided?['再挑画面','再挑手感','选完即可预览或补选'][slot]:'点已选作品可互换分工'
  const sameName=query&&visible.filter(x=>x.rank===0).length>1
  const limitCopy=slot===0&&({mainPlay:'能保留一个关键选择',partPlay:'可借主要玩法或局部动作',grounded:'也包含根据题材联想的玩法'})[filter]
  $('#found').textContent=visible.length?'找到 '+visible.length+' 款 · '+(sameName?'有同名或别名，请核对特征':limitCopy||future):other?'有 '+other+' 款匹配，当前分类没有对应特征。':taken&&query?'这款已选过，请换一款或返回上一步。':'没有匹配的作品，试试简称或英文名。'
  const prior=guided&&guideSteps[slot],context=guideChoice(0)
  $('#list').innerHTML=visible.slice(0,limit).map(({row:p,value,matched,rank})=>{
    const position=guided?-1:ids.indexOf(p.id)
    const returning=prior?.id===p.id
    const saved=returning?offer(p,slot,prior.key):position>=0&&position!==slot?recalled(p.id,slot):null
    // Respect an explicit feature query/category. Only restore a previously
    // chosen detail when it still belongs in this result.
    if(saved&&!matched&&(filter!=='featured'||returning)&&fitsChoice(p,saved,slot,filter))value=saved
    if(position===slot&&!value&&selected(slot)?.mode==='custom')value=selected(slot)
    const same=Boolean(!guided&&value&&selected(slot)?.key===value.key&&
      JSON.stringify(selected(slot)?.grade)===JSON.stringify(value.grade))
    const thisSlot=position===slot,disabled=thisSlot&&(same||!value)
    const {tag,description}=pickerCopy(value,slot,context)
    const again=returning&&(value?.key||null)===prior.key?'上次选择 · ':''
    const how=limitCopy?(({core:'主要玩法',part:'局部动作',dossier:'编辑选定',analogy:'玩法联想'})[decisionScope(p,value).kind]||'需确认')+' · ':''
    const note=how+(position<0?again+tag+(same?' · 效果相同':''):thisSlot?(disabled?'当前选择 · '+tag:'改用 '+tag):'与'+roles[position]+'互换 · '+tag)
    const extra=sameName&&rank===0?(p.en&&p.en!==p.title?p.en:p.genre||'')+' · ':''
    return '<button class="result" data-choice="'+escape(p.id)+'" data-feature="'+escape(value?.key||'')+'" '+(disabled?'disabled':'')+'>'+cover(p)+'<div><b>'+escape(p.title)+'<i>'+escape(note)+'</i></b><small>'+escape(extra+description)+'</small></div></button>'
  }).join('')||'<button id="clear">'+(other?'仅移除分类，保留搜索':'清除筛选，查看其他参考')+'</button>'
  if(hiddenName&&visible.length){
    const reset=document.createElement('button')
    reset.id='clear';reset.className='named-outside'
    reset.textContent='有 '+hiddenName+' 款同名作品不在此分类，查看全部匹配 ↗'
    $('#list').prepend(reset)
  }
  if($('#clear'))$('#clear').onclick=()=>{
    filter='';if(!other)$('#query').value='';results()
    const current=$('#filters [aria-pressed=true]')
    if(current)current.scrollIntoView({inline:'nearest',block:'nearest'})
    $('#list [data-choice]:not(:disabled)')?.focus({preventScroll:true})
  }
  if(visible.length>limit){
    const more=document.createElement('button')
    more.className='show-more'
    more.textContent='再看 '+Math.min(48,visible.length-limit)+' 款 · 还有 '+(visible.length-limit)+' 款'
    more.onclick=()=>results(limit+48)
    $('#list').append(more)
  }
  $('#list').scrollTop=limit>48?previousTop:0;loadCovers()
}
function pickOptions(next,at,feature){
  const opts=changeRoles(next,ids,options)
  const picks=opts.picks?.slice()||[null,null,null]
  picks[at]=feature||null
  if(picks.some(Boolean))opts.picks=picks
  else delete opts.picks
  return opts
}
$('#list').onclick=e=>{
  const b=e.target.closest('[data-choice]')
  if(!b||b.disabled)return
  const feature=b.dataset.feature||null
  if(guided){
    saveStep(b.dataset.choice,feature)
    guided.push(b.dataset.choice)
    guidedPicks.push(feature)
    if(guided.length<3)return openPicker(guided.length)
    const next=[...guided],picks=[...guidedPicks]
    guided=null;$('#choose').close()
    set(next,{...defaults,...(picks.some(Boolean)?{picks}:{})},picks.includes(null)?'保留三款和分工，请补选缺少的特征。':'已按你的选择组合玩法、画面和手感。',null,null)
    $('.preview').scrollIntoView({block:'nearest'})
    return
  }
  const taken=ids.indexOf(b.dataset.choice)
  if(taken>=0&&taken!==slot){
    const next=[...ids]
    ;[next[slot],next[taken]]=[next[taken],next[slot]]
    swapPlan=prepareMove(next,slot,feature)
    $('#swap p').textContent=swapPlan.summary
    $('#list').hidden=true;$('#swap').hidden=false;$('#confirm-swap').focus()
    return
  }
  const next=[...ids];next[slot]=b.dataset.choice;$('#choose').close()
  set(next,pickOptions(next,slot,feature))
}
$('#query').oninput=()=>{if(filter==='featured')filter='';results()}
for(const b of $$('[data-close]'))b.onclick=()=>b.closest('dialog').close()
$('#undo').onclick=()=>{if(cursor>0){cursor--;notice();show()}}
$('#redo').onclick=()=>{if(cursor<entries.length-1){cursor++;notice();show()}}
$('#challenge').onclick=()=>{
  if(!goalsFor(current?.config))return
  const next={...options}
  if(options.challenge)delete next.challenge
  else next.challenge='decision'
  pendingHistory=player?.previous?.()||null
  set(ids,next,pendingHistory?'已按新规则开局。点「用原选择试新规则」可核实之前每一步，接着玩。':next.challenge?'这次还需完成附加条件，进度会显示在游戏下方。':'已恢复基础目标。')
}
$('#route').onclick=()=>set(ids,{...options,seed:options.seed%9999+1},'路线 '+options.seed+' → '+(options.seed%9999+1)+'。撤销可回看上一局。')
for(const key of ['difficulty','target'])for(const b of $$('#'+key+' button'))b.onclick=()=>{
  const before=$('#'+key+' [aria-pressed=true]')?.textContent
  if(String(options[key])===b.dataset.value)return
  set(ids,{...options,[key]:key==='target'?Number(b.dataset.value):b.dataset.value},
    (key==='target'?'目标 ':'难度 ')+before+' → '+b.textContent+'。撤销可回看上一版，试玩会从头开始。')
}
for(const e of available){
  if(!presets[e]||$('[data-preset="'+e+'"]'))continue
  const btn=document.createElement('button')
  btn.dataset.preset=e
  btn.innerHTML='<em>'+String(available.indexOf(e)+1).padStart(2,'0')+'</em>'+escape(labels[e])+'<span>↗</span>'
  const orchard=$('#examples a')
  if(orchard)orchard.before(btn)
  else $('#examples').append(btn)
}
for(const b of $$('[data-preset]'))b.onclick=()=>{set(presets[b.dataset.preset],defaults,'',null,null);$('.preview').scrollIntoView({block:'nearest'})}
function arrange(fresh){
  player?.pause()
  const token=revision
  openArrangement($('#pairing'),{
    base:fresh?null:current,initial:fresh?[]:ids,cover,loadCovers,
    preferred:fresh?null:entries[cursor]?.playSource,
    async paint(canvas,config,valid){
      const {createScene}=await import('../../production/forge/'+config.engine+'/index.mjs')
      if(!valid()||token!==revision)return
      const create=decorate(artFactory(wrapGoal(createScene))),scene=create(config)
      scene.draw(canvas.getContext('2d'))
      canvas.hidden=false
      return create
    },
    commit(p,msg,playSource){
      if(token!==revision)return
      const origin=entries[cursor]
      const sameGroup=!fresh&&ids.length===3&&p.ids.every(id=>ids.includes(id))
      if(sameGroup){
        const {history}=prepareMove(p.ids)
        set(p.ids,p.options,msg,origin?.origin,origin?.clip,history,playSource)
      }else set(p.ids,p.options,msg,null,null,null,playSource)
      $('.preview').scrollIntoView({block:'start',behavior:'instant'})
    }
  })
}
$('#arrange').onclick=()=>arrange(false)
$('#free-pick').onclick=()=>arrange(true)
$('#random').onclick=()=>set(discover(),defaults,'从已支持的特征中组合，三款参考都可以更换。',null,null)
$('#blind').onclick=()=>set(drawAll(),defaults,'全库盲抽 · 依次借玩法、画面和手感。没有依据的部分会留给你选择。',null,null)
function download(filename,data,type){
  const url=URL.createObjectURL(new Blob([data],{type})), a=document.createElement('a')
  a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
for(const ext of ['html','json'])$('#'+ext).onclick=async()=>{
  if(!player)return
  player.pause();const token=revision
  try{
    const pack=await assemble(compact(current),localKit?.read)
    if(token!==revision)return notice('方案已变化，请导出当前版本。')
    download(pack.slug+'.'+ext,ext==='html'?pack.html:JSON.stringify(pack.recipe,null,2),ext==='html'?'text/html':'application/json')
    notice(ext==='html'?'已生成离线游戏，下载后直接打开即可玩。':'已生成配方，导入后可继续修改。')
  }catch{notice(localKit?'导出失败。请用新版桌面浏览器打开完整的离线工作台。':'导出失败，请确认本机服务可用。')}
}
let readVersion=0
const returnDesk=$('#return-desk')
const returnReview=$('#return-review')
let pendingCopy=null,activeRead=null
let resumeCopy=null,fillCopy=null,copyRead=0
returnReview.onclose=()=>{
  if(returnReview.open)return
  pendingCopy=null;resumeCopy=null;fillCopy=null;copyRead++
  $('#copy-json').value=''
}
$('#copy-file').onclick=()=>$('#copy-json').click()
$('#copy-related').onclick=()=>fillCopy?.('related')
$('#copy-open').onclick=()=>fillCopy?.('open')
$('#copy-json').onchange=async e=>{
  const file=e.target.files?.[0]
  e.target.value=''
  if(!file||!fillCopy||!returnReview.open)return
  const read=++copyRead,apply=fillCopy
  try{
    if(file.size>12000)throw Error()
    const recipe=readRecipe(JSON.parse((await file.text()).replace(/^\uFEFF/,'')))
    if(read!==copyRead||apply!==fillCopy||!returnReview.open)return
    if(!Array.isArray(recipe.ids)||recipe.ids.length!==3||new Set(recipe.ids).size!==3||!recipe.ids.every(id=>byId.has(id)))throw Error()
    apply('file',recipe.ids)
  }catch{
    if(read!==copyRead||apply!==fillCopy||!returnReview.open)return
    $('#copy-status').textContent='没读到三款参考。请选择工作台的配方 JSON，现有名单未改。'
    $('#copy-status').hidden=false
  }
}
$('#copy-place').onchange=()=>{
  $('#copy-policy').textContent=$('#copy-place').checked&&resumeCopy?
    '仅此页可续玩。换设置后重开，导出的文件不转发这段进度。':'带入设置，从头开局。改版后可留自己的接力点。'
}
returnDesk.onclose=()=>{
  activeRead?.close()
  activeRead=null
  $('#return-copy').disabled=true
  $('#return-stage').replaceChildren()
}
$('#return-copy').onclick=async()=>{
  const frame=$('#return-stage iframe'),v=readVersion
  if(!frame?.contentWindow||!returnDesk.open)return
  const b=$('#return-copy')
  b.disabled=true
  const ch=new MessageChannel()
  activeRead=ch.port1
  let deadline
  try{
    const answer=new Promise((resolve,reject)=>{
      ch.port1.onmessage=e=>resolve(e.data)
      deadline=setTimeout(()=>reject(Error('timeout')),3000)
    })
    frame.contentWindow.postMessage('zc-read-settings','*',[ch.port2])
    const [{config,local},{proposeCopy,suggestions}]=await Promise.all([answer,import('./return-draft.mjs')])
    if(v!==readVersion||!returnDesk.open||frame!==$('#return-stage iframe'))return
    const related=suggestions(config)
    const available=ids.length===3&&ids.every(id=>byId.has(id))&&new Set(ids).size===3
    const defaultDesk=ids.every((id,i)=>id===presets.drive[i])&&cursor===0&&entries.length===1
    $('#copy-open').hidden=!available||related.every((id,i)=>id===ids[i])
    fillCopy=(kind,list)=>{
      const proposal=proposeCopy(config,kind==='open'?ids:kind==='file'?list:related)
      copyRead++
      $('#copy-description').textContent='目标 '+config.target+' · '+(kind==='file'?'只取配方里的三款，保持这局设置。':kind==='open'?'来自你正在编辑的工作台。':'按这局的玩法提供三款可换的灵感。')
      $('#copy-sources').replaceChildren(...proposal.titles.map((title,i)=>{
        const line=document.createElement('li')
        line.textContent=roles[i]+'　'+title
        return line
      }))
      for(const [k,id] of [['open','#copy-open'],['related','#copy-related'],['file','#copy-file']])$(id).setAttribute('aria-pressed',String(kind===k))
      $('#copy-status').hidden=true
      pendingCopy=proposal.recipe
    }
    fillCopy(available&&!defaultDesk&&!$('#copy-open').hidden?'open':'related')
    resumeCopy=batonKit().clean(local?.point,config)
    $('#copy-resume').hidden=!resumeCopy
    $('#copy-place').checked=!!resumeCopy
    $('#copy-score').textContent=resumeCopy?'在本机继续当前局 · '+local.score+' / '+config.target:''
    $('#copy-place').onchange()
    returnReview.showModal()
  }catch{
    if(returnDesk.open&&v===readVersion)$('#return-hint').textContent='设置未能完整保留，请留在单局里下载改版。'
  }finally{
    clearTimeout(deadline)
    ch.port1.close()
    if(activeRead===ch.port1){activeRead=null;b.disabled=false}
  }
}
$('#confirm-return').onclick=()=>{
  if(!returnReview.open||!returnDesk.open||!pendingCopy)return
  const copy=pendingCopy
  if(!valid(copy))return
  const resume=$('#copy-place').checked?resumeCopy:null
  copyRead++
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
  returnReview.close()
  returnDesk.close()
  sampleSession('copy-'+nonce)
  pendingLocal=resume
  set(copy.ids,copy.options,resume?'已在本页接续当前局。仅留在本机，改设置会重新开局。':'已另开副本。先沿用单局设置，换一款才提取那一项。',null,null,null,null)
  history.replaceState({zaochangSample:sampleKey},'',location.pathname)
  $('#sample-panel').scrollIntoView({block:'start'})
}
$('#read').onclick=$('#receive').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return
  e.target.value=''
  const v=++readVersion
  player?.pause()
  let shared=/\.html?$/i.test(file.name)
  try{
    if(file.size>2*1024*1024)throw Error()
    const raw=(await file.text()).replace(/^\uFEFF/,'').trimStart()
    const data=!shared&&file.size<=12000&&raw.startsWith('{')?JSON.parse(raw):null
    if(v!==readVersion)return
    if(data&&Object.hasOwn(data,'ids')){
      const p=readRecipe(data)
      const changed=data.sha256&&data.sha256!==(await assemble(p,localKit?.read)).recipe.sha256
      if(v!==readVersion)return
      set(p.ids,p.options,changed?'组件有更新，这次预览与原离线游戏可能有差异。':'已按配方还原。',null,null)
    }else{
      shared=true
      const {reopenPortable}=await import('../highlights/portable/index.mjs')
      const pack=await reopenPortable(raw,localKit?.read)
      if(v!==readVersion)return
      // Only the new page produced from our own renderer crosses this boundary.
      const view=document.createElement('iframe')
      view.title='试玩与修改收到的版本'
      view.allowFullscreen=true
      $('#return-copy').disabled=true
      const activeView=()=>view===$('#return-stage iframe')&&v===readVersion
      if(localKit){
        view.setAttribute('sandbox','allow-scripts allow-downloads')
        view.onload=()=>{if(activeView())$('#return-copy').disabled=false}
        view.srcdoc=pack.html.replace('<html lang="zh-CN">','<html lang="zh-CN" data-workbench="">')
      }else{
        // The server only accepts scripts loaded from our own origin. A static
        // player imports local modules. User HTML is never a navigation target.
        view.onload=async()=>{
          if(!activeView())return
          try{
            await view.contentWindow.startReturned(pack.html)
            if(activeView())$('#return-copy').disabled=false
          }catch{
            if(activeView())$('#return-hint').textContent='未能载入本地试玩页。请检查服务，原稿不变。'
          }
        }
        view.src='./return-player.html'
      }
      $('#return-title').textContent=labels[pack.config.engine]+' · 单独改版'
      $('#return-hint').textContent=pack.hasTake?'已带入操作回放。点「看」先看片段，再回到片头接手。普通下载只带走设置。':
        pack.hasPoint?'有接力进度，可在本页续玩。下载不转发收到的进度。':(pack.discarded?'附带的进度或操作不匹配，已从头开始。':'')+'按设置重建，原稿不变。离开前请下载改版。'
      $('#return-stage').replaceChildren(view)
      returnDesk.showModal()
      return
    }
  }catch{
    if(v!==readVersion)return
    notice(shared?'无法打开。请选择造场导出的分享版 HTML 或本局设置 JSON，文件不超过 2 MB。已保留当前版本。':'导入失败，请选择工作台生成的有效配方。已保留当前版本。')
  }
  $('#notice').scrollIntoView({block:'nearest',behavior:'instant'})
}
let proposalRev=0,proposalNote='',proposalEdit=false
function invalidate(){proposalRev++;proposalEdit=false;proposalNote='';suggestion=null;$('#suggestion').replaceChildren();$('#apply').hidden=true;$('#apply').textContent='确认这三款';$('#wish-back').hidden=true;$('#wish-back').replaceChildren()}
$('#words').oninput=invalidate
const newBriefText=$('#words').placeholder
function refreshBriefMode(){
  const amend=$('#edit-current').checked
  $('#local').textContent=amend?'预览这次修改':'匹配三款参考'
  $('#ai').hidden=amend||$('#ai').disabled
  $('#words').placeholder=amend?'比如，把场景改为雪山，操作更灵敏一点。':newBriefText
  if(amend)$('#ai-note').textContent='改动在本机预览。确认前会保留原版，可以撤销。'
  else if($('#ai-note').dataset.default)$('#ai-note').textContent=$('#ai-note').dataset.default
}
$('#edit-current').onchange=()=>{invalidate();refreshBriefMode()}
$('#idea').onclick=async()=>{
  $('#edit-current').checked=false
  $('.wish-edit').hidden=!current?.config
  $('#edit-target').textContent=current?.title||''
  refreshBriefMode()
  player?.pause();invalidate();$('#brief').showModal();$('.wish-body').scrollTop=0;$('#words').focus()
  let enabled=false
  if(!localKit)try{enabled=(await(await fetch('/api/forge/ideas')).json()).available===true}catch{}
  $('#ai').disabled=!enabled;$('#ai').hidden=!enabled
  $('#ai-note').textContent=$('#ai-note').dataset.default=enabled?'本地匹配不联网。点击模型建议会向 OpenAI 提交文字与候选特征，可能产生用量费用。':'可按玩法、画面、手感分别点名作品。用《》标出全名，未指定的部分会给建议。'
  refreshBriefMode()
}
const lookupWish=wishEditor($('#brief'),{
  base:()=>current,
  settings:()=>({seed:options.seed,target:options.target,difficulty:options.difficulty}),
  setDraft:(p,note,edit)=>{suggestion=p;proposalNote=note;proposalEdit=!!edit},browse:()=>arrange(true),reset:invalidate
})
$('#local').onclick=()=>lookupWish()
$('#ai').onclick=async()=>{
  if(localKit||$('#edit-current').checked)return
  invalidate();const text=$('#words').value.trim(),generation=proposalRev
  if(!text){$('#suggestion').textContent='请先写一句想法。';return}
  $('#ai').disabled=true;$('#suggestion').textContent='正在请求建议…'
  try{
    const r=await fetch('/api/forge/ideas',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text,authorInitiated:true})})
    const s=await r.json()
    if(!$('#brief').open||$('#words').value.trim()!==text||proposalRev!==generation)return
    if(!r.ok)throw Error(s.error)
    try{lookupWish({},s)}catch{invalidate();$('#suggestion').textContent='建议核对失败，请点「匹配三款参考」使用本地方案。原版不变。'}
  }catch{if(proposalRev===generation)$('#suggestion').textContent='未得到可用建议，当前版本不变。'}finally{$('#ai').disabled=false}
}
$('#apply').onclick=()=>{
  if(!suggestion)return
  $('#brief').close()
  if(proposalEdit){
    const {history}=prepareMove(suggestion.ids)
    set(suggestion.ids,suggestion.options,proposalNote||'已按原话修改。其余设置保留，可撤销。',undefined,undefined,history)
  }else set(suggestion.ids,suggestion.options,proposalNote,null,null)
  $('.preview').scrollIntoView({block:'start',behavior:'instant'})
}
function offerCopy(next,opts,clip=null){
  const restart=document.createElement('button')
  restart.type='button';restart.id='copy-original'
  restart.textContent=clip?'从原片另开':'另开副本，从头组合'
  restart.onclick=()=>{
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
    restart.remove()
    sampleSession('copy-'+nonce)
    set(next,opts,'这是独立副本，原版保留在工作台。',null,clip)
    history.replaceState({zaochangSample:sampleKey},'',location.pathname)
  }
  $('#notice').append(restart)
}
const saved=read('forge',null)
if(isHistory(saved)){entries=saved.entries;cursor=saved.cursor}
const query=new URLSearchParams(location.search)
const priorSample=history.state?.zaochangSample
let fromSession
if(!query.size&&typeof priorSample==='string'&&/^(?:sample|copy)-[0-9a-f]{32}$/.test(priorSample)){
  try{fromSession=JSON.parse(sessionStorage.getItem(ns+priorSample))}catch{}
}
if(query.size===1&&query.get('inbox')==='1'){
  if(entries.length)show()
  else set(presets.drive,defaults)
  history.replaceState(null,'',location.pathname)
  notice('请点「打开朋友的版本」，选择对方发来的分享版 HTML 或设置 JSON。先在单独的预览中试玩。')
  const button=$('#receive')
  button.dataset.inbox='true'
  button.focus({preventScroll:true})
  button.addEventListener('click',()=>{delete button.dataset.inbox},{once:true})
  window.scrollTo(0,0)
}else if(query.size===1&&query.get('workspace')==='1'){
  history.replaceState(null,'',location.pathname)
  if(entries.length)show()
  else set(presets.drive,defaults)
}else if(isHistory(fromSession)){
  sampleSession(priorSample,fromSession)
  show()
}else if(query.has('stage')){
  try{
    const {starts}=await import('../highlights/portable/choice/start.mjs')
    const id=query.get('stage'),arm=query.get('choose')
    if(!Object.hasOwn(starts,id)||query.size!==(arm===null?1:2)||![null,'a','b','ask'].includes(arm))
      throw Error('请选择造场的实机题')
    const {recipe,point}=starts[id]
    const p=readRecipe(recipe),kit=batonKit()
    if(!kit.clean(point,p.config))throw Error('录制已更新')
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
    sampleSession('copy-'+nonce)
    pendingStep=point
    pendingBranch=arm===null?null:arm==='a'?0:arm==='b'?1:-1
    set(p.ids,p.options,'这是团队实录的独立副本。保留了做选择前的这一步，可自己接手或改版。',null,lookup.has(id)?id:null)
  }catch{
    pendingStep=null;pendingBranch=null
    if(entries.length)show()
    else set(presets.drive,defaults)
    notice('这段选择题暂时打不开，保留了原稿。')
  }
  history.replaceState(sampleKey?{zaochangSample:sampleKey}:null,'',location.pathname)
}else if(query.has('sample')){
  try{
    if([...query].length!==1||!/^[a-z0-9-]{1,48}$/.test(query.get('sample')))throw Error('未知对照')
    const {samples}=await import('../highlights/tasting/launch.mjs')
    const p=readRecipe(samples.get(query.get('sample')))
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
    sampleSession('sample-'+nonce)
    set(p.ids,p.options,'',null,null)
  }catch{
    if(entries.length)show()
    else set(presets.drive,defaults)
    notice('这份示例已不可用。请回到对照放映室重新选择。')
  }
  history.replaceState(sampleKey?{zaochangSample:sampleKey}:null,'',location.pathname)
}else if(query.has('mix')){
  try{
    const {recipe,postId}=fromParams(query)
    if(!lookup.has(postId))throw Error('无对应原片')
    const transfer=location.hash.startsWith('#step1-')
    if(transfer){
      const p=readRecipe(recipe)
      const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
      sampleSession('copy-'+nonce)
      pendingStep=decodeStep(location.hash,p.config)
      set(recipe.ids,recipe.options,pendingStep?'这是试玩副本。接力点只在本页保留，离开前请导出接力版。':'这一步和当前设置不符，已在副本从头开局。',null,postId)
    }else if(returningClip({entries,cursor},lookup.get(postId),recipe)){
      show()
      notice('已接回这条原片的本机草稿。'+(cursor+1<entries.length?'还可恢复后续修改。':''))
      offerCopy(recipe.ids,recipe.options,postId)
    }else set(recipe.ids,recipe.options,'',null,postId)
  }catch{
    if(entries.length)show()
    else set(presets.drive,defaults)
    notice('这份改版链接无效。未载入未知内容，请从发现页重新选择。')
  }
  history.replaceState(sampleKey?{zaochangSample:sampleKey}:null,'',location.pathname)
}else if(query.get('idea')==='1'){
  if(query.get('try')==='1'){
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
    sampleSession('copy-'+nonce)
  }
  if(entries.length)show()
  else set(presets.drive,defaults)
  history.replaceState(sampleKey?{zaochangSample:sampleKey}:null,'',location.pathname)
  $('#idea').click()
}else if(query.get('blind')==='1'){
  if(entries.length)show()
  history.replaceState(null,'',location.pathname)
  $('#blind').click()
}else if(query.get('guide')==='1'){
  if(entries.length)show()
  else set(presets.drive,defaults)
  history.replaceState(null,'',location.pathname)
  startGuide()
}else if(Object.hasOwn(presets,query.get('mode'))){
  set(presets[query.get('mode')],defaults,'',null,null)
  history.replaceState(null,'',location.pathname)
}else if(query.has('ids')){
  const ask=query.get('ids').split(',').slice(0,3),missing=[]
  const incoming=roles.map((role,i)=>{
    const id=ask[i]
    if(!id||!byId.has(id)||ask.indexOf(id)!==i){
      missing.push(role+(!id?'留空':!byId.has(id)?'未找到作品':'与'+roles[ask.indexOf(id)]+'重复'))
      return null
    }
    return id
  })
  const demo=query.get('try')==='1'&&!missing.length
  const retained=matchingDraft({entries,cursor},incoming)
  if(demo){
    const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
    sampleSession('copy-'+nonce)
    set(incoming,defaults,'独立试作。三款分工已定，具体玩法由你选择。',null,null)
    const trial=$('.rehearse-open')||$('#rehearse-more')
    if(trial&&!trial.hidden)trial.click()
  }else if(retained){
    show()
    notice('已接回相同三款的草稿。'+(retained.redo?'还有 '+retained.redo+' 个版本可以重做。':''))
    offerCopy(incoming,defaults)
  }else set(incoming,defaults,missing.length?missing.join('，')+'。请补选。':'已保留百科中指定的分工。',ask.map(v=>/^[\w-]{1,96}$/.test(v)?v:null),null)
  history.replaceState(sampleKey?{zaochangSample:sampleKey}:null,'',location.pathname)
}else if(entries.length)show()
else set(presets.drive,defaults)
