// Synchronized short takes use the real scenes and controls. No input reaches the author's game.
import {profiles,changeRoles,plan,compact,label,roles} from './all.mjs'
import {makeDemo} from './lens/index.mjs'
import {clockRate,advanceClock,edgeBuffer} from './runtime.mjs'
import {explainFeel} from './guidance.mjs'
import {artFor} from '../../fusion/weave/evidence.mjs'

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const fixed=['engine','pattern','difficulty','seed','target','challenge']
const fields=[[],['world','look','grade','composition'],['feel','tempo']]
const equalFields=(a,b,keys)=>keys.every(k=>same(a[k],b[k]))
export function comparable(a,b,slot){
  if(!a||!b||![1,2].includes(slot))return false
  if(!equalFields(a,b,[...fixed,...fields[3-slot]]))return false
  if(slot===2&&(a.engine==='pulse'||(a.tempo||'steady')===(b.tempo||'steady')))return a.feel!==b.feel
  return !equalFields(a,b,fields[slot])
}
// A previous edit is useful only when it is a genuine single-variable comparison.
// Other choices come from their own default, supported offers. No new inferred role is assigned to A.
export function alternatives(p,slot,previous){
  if(!p?.config||![1,2].includes(slot))return []
  const result=[], seen=new Set(), originals=compact(p)
  const key=c=>slot===1?(c.look||c.world):c.feel
  const add=(r,prior=false)=>{
    if(!r?.config||!comparable(p.config,r.config,slot))return
    if(r.ids.some((id,i)=>i!==slot&&id!==p.ids[i]))return
    if(!prior&&seen.has(key(r.config)))return
    seen.add(key(r.config))
    result.push({plan:r,prior})
  }
  if(previous)add(previous,true)
  const rows=profiles.filter(r=>{
    const v=r.available[slot][0]
    if(p.ids.includes(r.id)||v?.proof?.decision!=='pass')return false
    return slot===2?v.feel!==p.config.feel:v.world!==p.config.world
  })
  // Prefer a visible change of scenery and a distinct treatment. All same-world alternatives
  // remain available in the full role picker.
  if(slot===1)rows.sort((a,b)=>Number(!!b.look&&b.look!==p.config.look)-Number(!!a.look&&a.look!==p.config.look))
  for(const r of rows){
    if(result.length>=5)break
    if(seen.has(key(r)))continue
    const ids=[...p.ids];ids[slot]=r.id
    add(plan(ids,changeRoles(ids,p.ids,originals.options)))
  }
  return result
}
const mask=k=>(k.left?1:0)|(k.right?2:0)|(k.up?4:0)|(k.down?8:0)|(k.action?16:0)
// A separate close-up, never substituted for the standard motion check.
// Pick a legal first direction using only the initial board, before either
// timing is measured. The same one-frame input goes to both copies.
export function boardStep(create,a,b){
  if(a.engine!=='logic'||!comparable(a,b,2))return null
  const initial=create(a).snapshot()
  const move=initial.previews.filter(x=>!x.block).sort((x,y)=>y.tiles-x.tiles)[0]
  if(!move)return null
  const direction=({left:'左',right:'右',down:'下',up:'上'})[move.key]
  const press=8
  const demo={name:'一步慢放',guide:'轻点'+direction+'，走 '+move.tiles+' 格。¼ 速回放，标注原速用时。',frames:68,
    keys:t=>t===press?{[move.key]:true}:{},metric:s=>s.turn===0?'等按键':s.motionFrames?'移动中':'已停步',
    single:{press,at:move.to},speed:.25}
  return paired(create,a,b,2,demo)
}
export function paired(create,a,b,slot,closeUp=null){
  if(!comparable(a,b,slot))throw Error('只允许比较一项变化。')
  const demo=closeUp||makeDemo(a)
  if(!demo)throw Error('没有对应的对照动作。')
  let tick=0,firstDifference=null,started=false,timingOnly=false
  // Compare outcomes, not window settings or the attempt counter of a blocked move.
  const observed=a.engine==='logic'?['player','boxes','lit','turn','status']:
    a.engine==='pulse'?['last','hits','misses','holding']:null
  const sides=[a,b].map(c=>{
    const scene=create(c)
    const s=scene.snapshot()
    return {c,scene,s,metric:demo.metric(s),buffer:edgeBuffer(),debt:0,award:0}
  })
  function sameOutcome(){
    return observed?equalFields(sides[0].s,sides[1].s,observed):sides[0].metric===sides[1].metric
  }
  function step(){
    if(tick>=demo.frames)return false
    const input=mask(demo.keys(tick++))
    if(input)started=true
    for(const part of sides){
      if(part.s.status!=='playing')continue
      const rate=clockRate(part.c,!!input,part.award)
      part.award=Math.max(0,part.award-1000/60)
      part.buffer.push(input)
      part.debt=advanceClock(part.debt,rate/60,dt=>{
        const v=part.buffer.take()
        part.scene.step(dt,{left:!!(v&1),right:!!(v&2),up:!!(v&4),down:!!(v&8),action:!!(v&16)})
      })
      const s=part.scene.snapshot()
      if(s.score>part.s.score)part.award=124
      part.s=s
      part.metric=demo.metric(s)
      if(demo.single&&s.turn===1&&s.player===demo.single.at){
        if(s.motionFrames)part.began=true
        else if(part.began&&part.stopped==null)part.stopped=tick-1-demo.single.press
        if(part.stopped!=null)part.metric='约 '+Math.round(part.stopped*1000/60)+' 毫秒停步'
      }
    }
    if(demo.single&&sides.every(x=>x.stopped!=null))demo.frames=Math.min(demo.frames,tick+7)
    if(started&&!firstDifference){
      if(!sameOutcome())firstDifference={tick,metrics:sides.map(s=>s.metric)}
      else if(a.engine==='logic'&&sides[0].metric!==sides[1].metric)timingOnly=true
    }
    return true
  }
  return {demo,step,sides,get tick(){return tick},get first(){return firstDifference},
    get timingOnly(){return !firstDifference&&timingOnly},
    get sameEnd(){return sameOutcome()}}
}
export function observation(take,slot){
  const {first,sides,sameEnd,timingOnly}=take
  const {engine}=sides[0].c
  if(take.demo.single){
    if(!sameEnd||sides.some(x=>x.stopped==null))return '这一步没法对照停步时间。'
    const [a,b]=sides.map(x=>x.stopped)
    return '同一格停住，'+(a===b?'时间相同。':(a<b?'A':'B')+' 早约 '+Math.round(Math.abs(a-b)*1000/60)+' 毫秒。')
  }
  const flying=sides.map(({s},i)=>{
    const air=engine==='duel'?s.airborne:(engine==='jump'||engine==='quest'&&s.phase==='run')&&!s.grounded
    return air?(i?'B':'A'):''
  }).filter(Boolean)
  if(flying.length)return '片段结束时 '+flying.join('、')+' 仍在空中，无法比较落点。'
  if(slot===1)return first||timingOnly?'换画面后操作读数有偏差，请换一款。':'只换画面，本段操作读数始终相同。'
  if(!first){
    if(timingOnly)return (sides[0].s.presses!==sides[1].s.presses?'尝试次数':'动作时机')+'不同，棋局始终相同。'
    if(engine==='pulse')return '容错范围不同，这次每拍判定都相同。'
    return '本段操作读数始终相同。'
  }
  const what=engine==='pulse'?'判定':engine==='logic'?'棋局':'读数'
  const when=(first.tick/60).toFixed(2)+' 秒时'
  return when+what+'首次不同'+(sameEnd?'，最终相同。':'。')
}
function versionLabel(recipe,slot){
  if(slot===1&&recipe.config.composition)return label(recipe.selections[slot],slot)+' · '+(recipe.config.composition==='waterwheel'?'水车':'高架站')
  return slot===2&&recipe.config.engine==='pulse'?explainFeel(recipe.config).label:label(recipe.selections[slot],slot)
}
function el(tag,cls,txt){
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(txt)n.textContent=txt
  return n
}
export function showComparison(dlg,p,previous,create,commit,initial=2){
  const $=s=>dlg.querySelector(s)
  let frame=0,slot=initial,options,index=0,take,views=[],paused=false,done=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const status=$('[data-observation]'),list=$('select'),progress=$('progress'),toggle=$('[data-toggle]')
  const adopt=$('[data-adopt]'),closeUp=$('[data-board-step]')
  let magnified=false
  const setBusy=txt=>{status.textContent=txt}
  function playback(label){
    toggle.textContent=label
    toggle.classList.toggle('primary',!done)
    adopt.classList.toggle('primary',done)
  }
  function redraw(){
    for(const [i,v] of views.entries()){
      const side=take.sides[i]
      side.scene.draw(v.ctx)
      if(v.metric.textContent!==side.metric)v.metric.textContent=side.metric
    }
    progress.max=take.demo.frames
    progress.value=take.tick
  }
  function revealPair(){
    $('details').open=false
    $('.cmp-body').scrollTop=0
  }
  function animate(){
    cancelAnimationFrame(frame)
    revealPair()
    paused=false
    let last,elapsed=0
    playback('暂停')
    setBusy('正在同步演示同一组按键。')
    const update=now=>{
      if(!dlg.open||paused)return
      elapsed+=Math.min(120,now-(last??now))*(take.demo.speed||1);last=now
      let changed=false
      while(elapsed+1e-6>=1000/60&&take.tick<take.demo.frames){
        take.step();elapsed-=1000/60;changed=true
      }
      if(changed)redraw()
      if(take.tick===take.demo.frames){
        done=true
        playback('重播')
        setBusy(observation(take,slot))
      }else frame=requestAnimationFrame(update)
    }
    frame=requestAnimationFrame(update)
  }
  function render(autoPlay=!reduced){
    cancelAnimationFrame(frame);paused=true;done=false
    const second=options[index].plan
    closeUp.hidden=slot!==2||p.config.engine!=='logic'
    take=magnified&&boardStep(create,p.config,second.config)||paired(create,p.config,second.config,slot)
    magnified=!!take.demo.single
    closeUp.setAttribute('aria-pressed',String(magnified))
    closeUp.textContent=magnified?'看四向试走':'一步慢放'
    const board=$('[data-duet]');board.replaceChildren()
    views=[p,second].map((recipe,i)=>{
      const figure=el('figure'),caption=el('figcaption')
      caption.append(el('b','',i?'B':'A'),el('span','',recipe.rows[slot].title),el('small','',versionLabel(recipe,slot)))
      const canvas=el('canvas'),metric=el('output')
      canvas.width=960;canvas.height=540
      canvas.setAttribute('aria-label',(i?'对照':'当前')+'版本，'+recipe.rows[slot].title)
      const guide=explainFeel(recipe.config)
      const description=slot===2?guide.how:artFor(recipe.selections[slot])+(recipe.config.composition?' · 另选构图':'')
      $('[data-note="'+i+'"]').textContent=(i?'B':'A')+' · '+recipe.rows[slot].title+'　'+description
      figure.append(caption,canvas,metric)
      board.append(figure)
      return {ctx:canvas.getContext('2d'),metric}
    })
    $('[data-direction]').textContent=take.demo.guide
    const limits=[...new Set([p,second].map(r=>explainFeel(r.config).limit))]
    $('[data-limits]').textContent=slot===2?(limits.length===1?limits[0]:'A '+limits[0]+' B '+limits[1]):'保持玩法、路线、目标、难度与手感一致。'
    progress.max=take.demo.frames
    adopt.textContent='采用 B 的'+roles[slot]
    redraw()
    if(autoPlay)animate()
    else {revealPair();playback('播放');setBusy('尚未播放。点播放查看同一组按键的结果。')}
  }
  function change(n){
    slot=n;magnified=false
    for(const b of dlg.querySelectorAll('[data-compare-slot]'))b.setAttribute('aria-pressed',String(+b.dataset.compareSlot===n))
    options=alternatives(p,n,previous);index=0
    if(!options.length)throw Error('没有符合条件的第二种参考。')
    list.replaceChildren(...options.map(({plan:r,prior},k)=>new Option((prior?'上次的版本 · ':'')+r.rows[n].title+' · '+versionLabel(r,n),String(k))))
    render()
  }
  for(const b of dlg.querySelectorAll('[data-compare-slot]'))b.onclick=()=>change(+b.dataset.compareSlot)
  closeUp.onclick=()=>{magnified=!magnified;render(true)}
  list.onchange=()=>{index=Number(list.value);render()}
  function pause(){
    paused=true
    cancelAnimationFrame(frame)
    playback('继续')
    setBusy('已暂停，两边停在同一时间。')
  }
  $('details').ontoggle=event=>{
    if(event.target.open&&!done&&!paused)pause()
  }
  toggle.onclick=()=>{
    if(done)render(true)
    else if(paused)animate()
    else pause()
  }
  adopt.onclick=()=>{
    const r=options[index].plan
    if(slot===1&&(take.first||take.timingOnly)){setBusy('这次操作有偏差，请换一款画面参考。');return}
    dlg.close();commit(compact(r),slot)
  }
  dlg.onclose=()=>{
    cancelAnimationFrame(frame);views=[];take=null
    $('[data-duet]').replaceChildren()
    for(const btn of dlg.querySelectorAll('[data-compare-slot],[data-adopt],[data-toggle]'))btn.onclick=null
    $('details').ontoggle=null
    closeUp.onclick=null;closeUp.hidden=true
    list.onchange=null;dlg.onclose=null
  }
  dlg.showModal()
  try{change(initial)}catch(e){dlg.close();throw e}
}
