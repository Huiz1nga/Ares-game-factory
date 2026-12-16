// A local, disposable play session. A preview cannot save a draft or confirm weak evidence.
import {mountPlayer} from './host-player.mjs'
import {createGestures} from './controls.mjs'
import {openingPrompt} from './first-prompt/index.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'
import {decisionScope} from './intent.mjs'
import {roles} from './all.mjs'
import {observedEffect} from './observed-effects/index.mjs'

const element=(kind,cls,text)=>{
  const x=document.createElement(kind)
  if(cls)x.className=cls
  if(text)x.textContent=text
  return x
}
const button=(cls,text,onClick)=>{
  const x=element('button',cls,text)
  x.type='button';x.onclick=onClick
  return x
}
export function attachTrial(canvas,plan,create,choose=null){
  if(!canvas.isConnected||!plan.config||!create)return
  const {config,rows,selections}=plan
  const rule=describeMechanism(config)
  const stage=canvas.parentElement
  const launch=button('try-move','先试玩',start)
  launch.setAttribute('aria-label','先试玩 · '+rule.verb+'，不改草稿')
  launch.dataset.tryMove=config.engine+'.'+config.pattern
  stage.append(launch)
  function start(){
    const parent=canvas.closest('dialog')
    if(!parent?.open||!launch.isConnected||document.getElementById('trial'))return
    const modal=element('dialog','trial')
    modal.id='trial'
    modal.setAttribute('aria-labelledby','trial-title')
    const title=element('h2',null,rule.verb)
    title.id='trial-title'
    const header=element('div','heading')
    const exit=button('trial-close','×',()=>finish())
    exit.setAttribute('aria-label','结束临时试玩，保留原稿')
    header.append(title,exit)
    const main=element('div','trial-content')
    const sources=element('div','trial-sources')
    const kind=decisionScope(rows[0],selections[0])
    rows.forEach((row,i)=>{
      const source=element('span')
      const label=i===0?kind.title:selections[i].mode==='custom'?'由你指定':
        selections[i].proof?.decision==='confirm'?'联想待确认':'有局部依据'
      source.title=roles[i]+' · '+row.title+' · '+label
      source.append(element('b',null,roles[i]+' '),document.createTextNode(row.title))
      sources.append(source)
    })
    const player=element('div','trial-player')
    const attribution=element('p','trial-note')
    attribution.append(element('b',null,kind.title+'　'),document.createTextNode(kind.loss||rule.limit))
    const latest=element('div','trial-effect')
    const report=element('span')
    latest.append(element('b',null,'这一步'),report)
    latest.hidden=true
    let previous,lastRead=0
    function observe(snapshot,state){
      if(state==='ready'){
        previous=structuredClone(snapshot)
        lastRead=0
        report.textContent=''
        latest.hidden=true
        return
      }
      if(state!=='playing'||!previous)return
      const now=performance.now()
      if(snapshot.status==='playing'&&now-lastRead<150)return
      lastRead=now
      const outcome=observedEffect(config,previous,snapshot)
      if(!outcome)return
      previous=structuredClone(snapshot)
      report.textContent=outcome
      latest.hidden=false
    }
    main.append(sources,player,latest,attribution)
    const footer=element('div','trial-actions')
    footer.append(element('small',null,'临时试玩 · 原稿不变'))
    const goBack=button(choose?'':'primary',choose?'继续比较':'返回分工',()=>finish())
    footer.append(goBack)
    if(choose)footer.append(button('primary','看这版分工',()=>finish(true)))
    modal.append(header,main,footer)
    let session,closed=false
    function finish(adopt=false){
      if(closed)return
      closed=true
      session?.destroy()
      parent.removeEventListener('close',abort)
      if(modal.open)modal.close()
      modal.remove()
      if(!parent.open||!launch.isConnected)return
      if(adopt&&choose)choose()
      else launch.focus({preventScroll:true})
    }
    function abort(){finish()}
    parent.addEventListener('close',abort)
    modal.addEventListener('close',abort,{once:true})
    modal.addEventListener('cancel',event=>{
      event.preventDefault()
      // Escape pauses a running game. A second Escape returns to the cards.
      if(session?.snapshot().mode==='paused'&&pausedByEscape){pausedByEscape=false;return}
      finish()
    })
    let pausedByEscape=false
    modal.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        pausedByEscape=session?.snapshot().mode==='playing'
        if(pausedByEscape)event.preventDefault()
      }
    },true)
    document.body.append(modal)
    modal.showModal()
    try{
      session=mountPlayer(player,create,config,createGestures,null,openingPrompt,observe)
      player.querySelector('[data-start]').focus({preventScroll:true})
    }catch{
      player.textContent='载入这局时出了问题。返回后可保留分工，或选择另一种动作。'
      goBack.focus()
    }
  }
}
