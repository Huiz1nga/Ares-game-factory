import {previewAction,fillMissing,manualAction,frameKeys} from './action-menu.mjs'
import {drawDirectory,manualDirectory} from './move-shelf.mjs'
import {roles,labels} from './all.mjs'
import {attachTrial} from './trial-ui.mjs'

const el=(tag,cls,txt)=>{
  const a=document.createElement(tag)
  if(cls)a.className=cls
  if(txt!==undefined)a.textContent=txt
  return a
}
const letter=n=>'ABC'[n]
function button(cls,label,run){
  const b=el('button',cls,label)
  b.type='button';b.onclick=run
  return b
}
const originLabel={source:'借局部动作',idea:'参考联想',design:'由你改编',author:'你选的动作'}
// A reversible staging area. No write to the workbench until the user
// returns to the role screen and explicitly adopts the preview.
export function openActionMenu(dialog,{versions,groups,index,edits,paint,back}){
  const $=q=>dialog.querySelector(q)
  const body=$('.mix-body'),foot=$('#fit-actions'),panel=$('#mix-fit'),apply=$('.mix-accept')
  const heading=$('#pairing-title'),oldTitle=heading.textContent
  const wrap=el('div','action-list')
  wrap.dataset.columns=groups.length
  const help=el('p','action-help','先试玩，不改原稿。用箭头换动作，选好后再确认分工。')
  if(!groups.some(x=>x.options.length>1))help.textContent='先试玩，不改原稿。选好动作后再确认分工。'
  const remainder=el('span','action-more',groups.length<3?'这里只列出有动作可选、符合固定分工的作品。':'同一组三款 · 只调整各自负责的部分')
  const cancel=button('fit-cancel','‹ 返回分工',()=>leave())
  let showing=true
  function clear(e){
    if(!showing||e?.type==='close'&&dialog.open)return
    body.hidden=false
    showing=false;heading.textContent=oldTitle
    panel.hidden=foot.hidden=true
    panel.replaceChildren();foot.replaceChildren()
    dialog.removeEventListener('cancel',escape)
    dialog.removeEventListener('close',clear)
  }
  function leave(result){
    clear()
    body.hidden=apply.hidden=false
    back(result)
  }
  function escape(e){e.preventDefault();leave()}
  dialog.addEventListener('close',clear);dialog.addEventListener('cancel',escape)
  body.hidden=apply.hidden=true;panel.hidden=foot.hidden=false
  heading.textContent='你最想玩哪一种？'
  panel.replaceChildren(help,wrap);foot.replaceChildren(cancel,remainder)
  if(!groups.length)help.textContent='三款都没有明确的玩法线索。从能玩的动作里挑一个，三款仍会保留，玩法记为自己设计。'
  function createCard(group,parent){
    const card=el('article','action-sample')
    const title=el('h3',null,group.manual?'自己选的玩法':letter(group.slot)+' · '+group.row.title)
    title.title=group.manual?'替换原参考「'+group.row.title+'」的玩法':group.row.title
    const art=el('div','action-shot'),copy=el('div','action-copy')
    const fill=el('div','action-fill')
    const answers=new Map(),count=el('span','action-pos')
    const controls=el('div','action-steps')
    const choose=button('pick-action','看这版分工',()=>leave(result))
    let result,i=0,generation=0
    const size=group.options.length
    const move=delta=>{
      i=(size+i+delta)%size
      show()
    }
    if(size>1){
      for(const delta of [-1,1]){
        const b=button('',delta===1?'›':'‹',()=>move(delta))
        b.setAttribute('aria-label',group.row.title+' · '+(delta===1?'下一个动作':'上一个动作'))
        b.dataset.step=delta;controls.append(b)
        if(delta===-1)controls.append(count)
      }
    }
    function show(){
      const token=++generation
      const a=group.options[i],{rule,extra}=a
      const initial=previewAction(versions,edits,group,a)
      result=fillMissing(versions,initial,answers)
      const p=result.trial.plan
      fill.replaceChildren()
      for(const k of initial.trial.plan.missing){
        if(k===0)continue
        const field=el('div'),label=el('b',null,letter(group.order[k])+' · 自己定'+roles[k])
        field.append(label)
        for(const value of frameKeys[k]){
          const b=button('',labels[value.split('.')[0]],()=>{
            answers.set(k,value);show()
            fill.querySelector('[data-fill="'+value+'"]')?.focus({preventScroll:true})
          })
          b.dataset.fill=value
          b.setAttribute('aria-pressed',String(answers.get(k)===value))
          field.append(b)
        }
        fill.append(field)
      }
      fill.hidden=!fill.childElementCount
      count.textContent=(i+1)+' / '+size
      card.dataset.source=group.slot
      card.dataset.kind=a.origin
      card.dataset.code=a.code
      choose.disabled=!p.config
      choose.textContent=!p.config?'先补选'+p.missing.map(k=>roles[k]).join('、'):a.active&&!answers.size?'当前分工 ›':extra||group.manual||answers.size?'预览我的改编 ›':'看这版分工 ›'
      choose.dataset.actionKey=a.value.key
      const source=el('small','action-basis',originLabel[a.origin]+(extra?' · 从「'+extra.tag+'」联想':' · '+a.scope.title))
      const ask=el('strong',null,extra?.reason??rule.verb)
      const takeaway=el('p',null,rule.choice)
      const limit=el('small','action-limits',extra?.limit??(a.origin==='author'?rule.limit:a.scope.loss||rule.limit))
      const assignments=el('span','action-roles',group.order.map((k,idx)=>roles[idx]+' '+letter(k)).join('　'))
      copy.replaceChildren(source,ask,takeaway,limit,assignments)
      const status=el('span',null,'准备实景…')
      art.replaceChildren(status)
      if(!p.config){status.textContent='还需选'+p.missing.map(k=>roles[k]).join('、');return}
      const canvas=el('canvas')
      canvas.width=960;canvas.height=540;canvas.hidden=true
      const valid=()=>showing&&token===generation&&dialog.open&&card.isConnected&&art.contains(canvas)
      canvas.setAttribute('aria-label',p.title+'的开局')
      art.append(canvas)
      paint(canvas,p.config,valid).then(create=>{
        if(!valid())return
        status.remove()
        attachTrial(canvas,p,create,()=>{if(valid())leave(result)})
      })
        .catch(()=>{if(valid())status.textContent='暂时无法载入，可回到分工再试。'})
    }
    const header=el('div','action-head')
    header.append(title,controls)
    copy.setAttribute('aria-live','polite')
    card.append(header,art,copy,fill,choose);parent.append(card);show()
  }
  for(const group of groups)createCard(group,wrap)
  if(!versions[index].lost.length&&!versions[index].plan.options.challenge){
    const manual=el('section','action-manual')
    const draft=el('div','action-list')
    draft.dataset.columns='1'
    const shelf=drawDirectory(manualDirectory(),code=>{
      const custom=manualAction(versions,index,code)
      if(!custom)return
      shelf.open=false
      draft.replaceChildren()
      createCard(custom,draft)
      shelf.querySelector('summary').textContent='改选其他动作'
      panel.scrollTop+=manual.getBoundingClientRect().top-panel.getBoundingClientRect().top
      draft.querySelector('button')?.focus({preventScroll:true})
    })
    if(groups.length)shelf.querySelector('summary').textContent='都不合适？用原分工自己挑个动作'
    else shelf.open=true
    manual.append(shelf,draft)
    panel.append(manual)
  }
  panel.scrollTop=0;heading.focus({preventScroll:true})
}
