// A decision starts from an identical recorded state, not a restart or a saved score.
import {anchors} from './shorts/anchors.mjs'
import {stories} from './story-bank.mjs'
const $=selector=>document.querySelector(selector)
const branches=new Map(stories.map(p=>[p.id,p]))
const kit=location.protocol==='file:'?globalThis.__ZC_OFFLINE__:undefined
const asset=file=>new URL('./'+file,kit?location.href:import.meta.url).href
const cuts=new Map()
async function startPoint(id){
  if(!cuts.has(id)){
    const base=branches.get(id)?.base
    if(!base)throw Error('片段暂无分岔')
    let pairs=kit?.cuts
    if(!pairs){
      const response=await fetch(new URL('./'+base+'/replays.json',import.meta.url))
      if(!response.ok)throw Error('分岔画面未就绪')
      pairs=(await response.json()).pairs
    }
    for(const p of pairs)if(branches.get(p.id)?.base===base&&Number.isInteger(p.frame)&&p.frame>=0&&p.seconds===p.frame/30)cuts.set(p.id,p.seconds)
  }
  if(!cuts.has(id))throw Error('没有对应的分岔时间')
  return cuts.get(id)
}
export function installDecisions({pauseClip,begin,resume}){
  const entry=new URLSearchParams(location.search)
  const reelId=entry.get('fork')==='1'&&entry.get('from')==='shorts'?entry.get('clip'):null
  const trigger=$('#decision'),modal=$('#crossroads'),note=$('#branch-note')
  const results=$('.branches'),replay=$('#repeat-path'),play=$('#try-path')
  let current,item,session=0,serial=0,legs=[],last,frame=0
  function stop(){
    serial++;cancelAnimationFrame(frame)
    for(const {clip} of legs){clip.onended=null;clip.pause()}
  }
  function reveal(){
    for(const {caption,side} of legs){caption.hidden=false;caption.textContent=side.outcome}
    note.textContent='同一个起点，两段实机按键回放。还可以从这个时刻自己玩。'
    replay.hidden=false
  }
  async function show(pick){
    stop()
    const token=serial
    last=pick
    replay.hidden=true
    note.textContent='你选了「'+legs[pick].side.title+'」，两边从同一帧出发。'
    for(const [i,{button,caption,clip}] of legs.entries()){
      button.setAttribute('aria-pressed',String(i===pick));caption.hidden=true
      clip.currentTime=0
    }
    const [a,b]=legs.map(v=>v.clip)
    const ended=()=>{if(token===serial&&a.ended&&b.ended)reveal()}
    try{
      for(const clip of [a,b])clip.onended=ended
      await Promise.all([a.play(),b.play()])
      // Keep siblings within two media frames. A slow side never changes the game state.
      const align=()=>{
        if(token!==serial||!modal.open||a.ended||b.ended)return
        if(!a.seeking&&!b.seeking&&Math.abs(a.currentTime-b.currentTime)>.075){
          const fast=a.currentTime>b.currentTime?a:b
          fast.currentTime=Math.min(a.currentTime,b.currentTime)
        }
        frame=requestAnimationFrame(align)
      }
      align()
    }catch{
      if(!modal.open||token!==serial)return
      stop();reveal()
      for(const {clip,side} of legs)clip.poster=asset(side.poster)
      note.textContent='当前浏览器未能同时播放两段视频，已显示分支结果。'
    }
  }
  trigger.onclick=async()=>{
    const story=branches.get(current?.id)
    if(!story)return
    item=current;stop()
    const token=++session
    pauseClip();results.replaceChildren()
    $('#branch-title').textContent=story.prompt
    note.textContent='先选一种做法，再看这一步让两局有了什么不同。'
    play.disabled=true;replay.hidden=true
    const anchor=story.id===reelId?anchors[story.id]:null
    const order=anchor?.order==='ba'?['b','a']:['a','b']
    legs=order.map((key,i)=>{
      const side=story[key]
      const button=document.createElement('button'),label=document.createElement('b'),clip=document.createElement('video'),caption=document.createElement('span')
      button.type='button';button.setAttribute('aria-pressed','false')
      button.dataset.path=key
      label.textContent=(i===0?'A　':'B　')+side.title
      caption.hidden=true
      clip.preload='auto';clip.playsInline=true;clip.muted=true
      clip.disablePictureInPicture=true;clip.src=asset(side.video)
      // Show the same question frame as the short. Replay includes the run-up to that moment.
      if(anchor?.quiz>anchor?.frame)clip.addEventListener('loadedmetadata',()=>{
        if(token===session&&replay.hidden&&button.getAttribute('aria-pressed')==='false'&&clip.paused&&
          !results.querySelector('[aria-pressed=true]'))clip.currentTime=(anchor.quiz-anchor.frame)/30
      },{once:true})
      clip.setAttribute('aria-label',side.title+'的实机回放')
      button.append(clip,label,caption);results.append(button)
      button.onclick=()=>show(i)
      return {button,clip,caption,side}
    })
    modal.showModal()
    try{
      const point=await startPoint(story.id)
      const seek=anchor&&anchor.frame/30===point?anchor.quiz/30:point
      if(token!==session||!modal.open||current!==item||story.id!==item.id)return
      play.disabled=false;play.onclick=()=>{modal.close();begin(item,seek)}
    }catch{if(token===session&&modal.open&&story.id===item.id)note.textContent='暂时无法接手，仍可比较两种走法。'}
  }
  replay.onclick=()=>show(last)
  modal.addEventListener('close',()=>{
    session++;stop()
    for(const {clip} of legs){clip.removeAttribute('src');clip.load()}
    legs=[];results.replaceChildren();resume()
  })
  return p=>{
    current=p
    const story=branches.get(p.id)
    trigger.hidden=!story
    if(story)trigger.querySelector('strong').textContent=story.prompt
  }
}
