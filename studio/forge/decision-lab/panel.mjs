import {rehearsal} from './session.mjs'
import {lineFor} from '../brief.mjs'
import {mountPlayer} from '../host-player.mjs'
import {createGestures} from '../controls.mjs'
import {openingPrompt} from '../first-prompt/index.mjs'
import {observedEffect} from '../observed-effects/index.mjs'
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'
import {label} from '../all.mjs'
import {batonKit} from '../../highlights/portable/baton.mjs'

function el(tag,cls,text){
  const x=document.createElement(tag)
  if(cls)x.className=cls
  if(text)x.textContent=text
  return x
}
function button(cls,text,fn){
  const b=el('button',cls,text)
  b.type='button'
  b.onclick=fn
  return b
}
let dismiss=null
export function offerRehearsal(root,more,plan,host){
  dismiss?.()
  root.replaceChildren()
  root.hidden=more.hidden=true
  more.onclick=null
  const initial=rehearsal(plan)
  if(!initial)return
  const launch=button('rehearse-open','试玩再定 ↗',()=>open(plan,host,launch))
  if(!initial.required){
    more.hidden=false
    more.onclick=()=>open(plan,host,more)
    return
  }
  const lead=initial.questions[0]
  const title=el('div','rehearse-lead')
  const q=lead.i===2?'哪种手感更顺手？':lead.i===1?'想用哪种画面？':lead.question
  title.append(el('small',null,'待确认 · '+initial.questions.map(x=>x.role).join('、')),el('strong',null,q))
  root.append(title,launch)
  root.hidden=false
}

function open(plan,host,trigger){
  dismiss?.()
  if(!host.active())return
  host.pause()
  const session=rehearsal(plan)
  if(!session)return
  const dialog=el('dialog','rehearse')
  dialog.id='decision-preview'
  dialog.setAttribute('aria-labelledby','decision-prompt')
  const head=el('div','rehearse-header'),intro=el('div'),step=el('span','rehearse-step')
  const title=el('h2')
  title.id='decision-prompt'
  intro.append(step,title)
  const exit=button('rehearse-close','×',()=>close())
  exit.setAttribute('aria-label','关闭试玩，保留原稿')
  head.append(intro,exit)
  const grid=el('div','rehearse-grid'),body=el('div','rehearse-stage'),game=el('div','rehearse-game')
  const status=el('p','rehearse-event')
  status.setAttribute('role','status')
  const aside=el('div','rehearse-right'),options=el('div','rehearse-options'),explain=el('p','rehearse-facts')
  const src=el('p','rehearse-credit')
  aside.append(src,options,explain)
  body.append(game,status)
  grid.append(body,aside)
  const actions=el('div','rehearse-actions')
  const back=button('rehearse-back','上一步',()=>{if(session.back())render()})
  const cancel=button('rehearse-cancel','保留原稿',()=>close())
  const kit=batonKit()
  let tracker=null,factory=null
  const carry=button('rehearse-carry','从这一步继续',()=>commit(true))
  carry.hidden=true
  const apply=button('primary','采用这一版',()=>commit(false))
  function commit(include){
    if(!ready||!host.active())return
    let point=null
    if(include){
      const s=session.snapshot()
      if(s.another||!tracker||!factory)return
      playing.pause()
      const pin=tracker.pin(factory,s.preview.config)
      if(!pin||pin.back>0){
        status.textContent=tracker.reason()||'这一步太靠近结局。请重试，早点留一步。'
        return
      }
      point=pin.point
    }
    const decision=session.finish()
    if(!decision){render();return}
    close()
    if(!decision.kept)host.apply(decision.next,decision.choices,point)
  }
  const confirm=el('div','rehearse-confirm')
  confirm.append(back,carry,apply)
  actions.append(cancel,confirm)
  dialog.append(head,grid,actions)
  document.body.append(dialog)
  let active=true,turn=0,playing=null,ready=false,lastSignature=''
  function clear(){
    playing?.destroy()
    playing=null;tracker=null;factory=null
    carry.hidden=true
    game.replaceChildren()
  }
  function close(){
    if(!active)return
    active=false
    turn++
    clear()
    if(dialog.open)dialog.close()
    dialog.remove()
    if(dismiss===close)dismiss=null
    if(trigger.isConnected)trigger.focus({preventScroll:true})
  }
  dismiss=close
  dialog.addEventListener('close',close,{once:true})
  const change=key=>{
    session.choose(key)
    render(key)
    if(matchMedia('(max-width:890px)').matches)grid.scrollTop=0
  }
  async function render(focus){
    if(!focus)grid.scrollTop=0
    const serial=++turn
    ready=false
    apply.disabled=true
    let copy
    try{copy=session.snapshot()}catch(e){status.textContent=e.message;return}
    const {question:q,choice,preview:p,total,page,another,upcoming}=copy
    const c=p.config
    const rule=describeMechanism(c)
    title.textContent=q.i===2?'哪种手感更顺手？':q.i===1?'想用哪种画面？':q.question
    step.textContent=(total>1?(page+1)+' / '+total+'  ·  ':'')+q.role+'试选 · '+choice.text
    src.textContent=q.missing?'《'+q.title+'》 · 这项缺少依据，请自选':'参考《'+q.title+'》 · 试选改法'
    src.title=src.textContent
    options.replaceChildren()
    options.dataset.slot=String(q.i)
    q.choices.forEach((v,i)=>{
      const b=button('rehearse-pick',null,()=>change(v.key))
      const tag=el('span','rehearse-letter',String.fromCharCode(65+i))
      const copy=el('span','rehearse-copy')
      const detail=q.i===2?lineFor(v,p.selections[0],2):v.detail
      const text=v.pinned&&v.key!=='keep'?'沿用 · '+v.text:v.text
      copy.append(el('b',null,text),el('small',null,detail))
      b.append(tag,copy)
      b.dataset.pick=v.key
      b.setAttribute('aria-pressed',String(v.key===choice.key))
      options.append(b)
      if(v.key===focus)b.focus({preventScroll:true})
    })
    const locked=p.selections.map((v,i)=>i===q.i||upcoming.some(x=>x.role===['玩法','画面','手感'][i])?'':label(v,i)).filter(Boolean)
    const keep=locked.length?'保持 '+locked.join(' · ')+'。':''
    const later=upcoming.map(x=>x.role+'暂用「'+x.text+'」').join('，')
    explain.textContent=keep+(later?later+'，下一步再选。':choice.key==='keep'?'当前规则未改动。':'确认后记为你的改编。')
    back.hidden=page===0
    apply.textContent=another?'选这个，继续 →':choice.key==='keep'?'回到原稿':total>1?'采用这 '+total+' 项':'采用这个'+q.role
    if(q.i===2&&choice.key!=='keep'&&!another&&total===1)apply.textContent='采用这种手感'
    if(q.i===1&&choice.key!=='keep'&&!another&&total===1)apply.textContent='采用这版画面'
    const signature=JSON.stringify([page,choice.key,c])
    if(playing&&signature===lastSignature){
      ready=true;apply.disabled=false
      return
    }
    clear()
    const instruction=rule?.choice||'开始试玩后，可以随时切换选项。'
    status.textContent=instruction
    game.append(el('div','rehearse-loading','准备试玩…'))
    try{
      const create=await host.load(c)
      if(serial!==turn||!active||!host.active())return
      factory=create
      tracker=!another&&choice.key!=='keep'&&kit.supported(c)?kit.track(create({...c})):null
      let prev,last=0
      function onFrame(s,state){
        const show=tracker&&!tracker.reason()&&s.status==='playing'&&state!=='ready'
        if(carry.hidden===Boolean(show)){
          carry.hidden=!show
          if(show)apply.textContent='从头开始'
          else if(!another&&choice.key!=='keep')apply.textContent=total>1?'采用这 '+total+' 项':['采用这个玩法','采用这版画面','采用这种手感'][q.i]
        }
        if(state==='ready'||!prev){
          prev=structuredClone(s);status.textContent=instruction
          delete status.dataset.played
          return
        }
        if(state!=='playing'||performance.now()-last<90&&s.status==='playing')return
        last=performance.now()
        const action=observedEffect(c,prev,s)
        if(!action)return
        prev=structuredClone(s)
        status.textContent='刚才这一步 · '+action
        status.dataset.played=''
      }
      game.replaceChildren()
      playing=mountPlayer(game,tracker?()=>tracker.scene:create,c,createGestures,null,openingPrompt,onFrame)
      ready=true;apply.disabled=false;lastSignature=signature
      if(!focus||grid.clientWidth<700)grid.scrollTop=0
    }catch{
      if(serial!==turn||!active)return
      clear()
      game.append(el('div','rehearse-loading','此版本未能载入，请尝试另一项。'))
      status.textContent='没有改动你的原稿。'
    }
  }
  dialog.showModal()
  render()
}
