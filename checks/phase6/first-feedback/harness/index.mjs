// Production scenes only. No event injection, solutions, frame thresholds or UI text matching.
import {signal,facts} from '../signals.mjs'
import {describe,engines} from './guide.mjs'
import {worldName,response,tempos} from '../../../../fusion/weave/components.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../../../studio/forge/runtime.mjs'
import {decorate} from '../../../../studio/forge/finish.mjs'
import {wrapGoal,goalsFor} from '../../../../production/goals/index.mjs'
export {describe,listGuides} from './guide.mjs'

const makers=new Map()
for(const name of engines){
  const {createScene}=await import('../../../../production/forge/'+name+'/index.mjs')
  makers.set(name,decorate(wrapGoal(createScene)))
}

const keys=['left','right','up','down','action']
const plain=(v)=>v!==null&&typeof v==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(v))
function fields(o,allowed,what){
  if(!plain(o)||Object.keys(o).some(k=>!allowed.includes(k)))throw new TypeError(what+' 格式或字段错误')
}
function check(c){
  fields(c,['engine','world','feel','pattern','difficulty','seed','target','look','grade','tempo','challenge','reducedMotion'],'config')
  describe(c)
  for(const [k,allowed] of [['world',Object.keys(worldName)],['feel',Object.keys(response)],['difficulty',['easy','normal','hard']],['target',[3,5,7]],['tempo',[undefined,...Object.keys(tempos)]]]){
    if(!allowed.includes(c[k]))throw new RangeError('config.'+k)
  }
  if(!Number.isInteger(c.seed)||c.seed<1||c.seed>9999)throw new RangeError('config.seed')
  if(c.challenge!==undefined&&(c.challenge!=='decision'||!goalsFor(c)))throw new RangeError('config.challenge')
  if(c.look!==undefined&&typeof c.look!=='string')throw new TypeError('config.look')
  if(c.reducedMotion!==undefined&&typeof c.reducedMotion!=='boolean')throw new TypeError('config.reducedMotion')
  if(c.grade!==undefined&&(!Array.isArray(c.grade)||!c.grade.every(x=>typeof x==='string'||Number.isFinite(x))))throw new TypeError('config.grade')
}
function mask(input){
  fields(input,keys,'按键')
  if(Object.values(input).some(v=>typeof v!=='boolean'))throw new TypeError('按键只接受布尔值')
  return keys.reduce((m,k,i)=>input[k]?m|(1<<i):m,0)
}
const buttons=m=>keys.filter((k,i)=>m&(1<<i))
const controls=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
const sec=n=>Number((n/60).toFixed(6))
function evidence(c,s){
  const e=facts(c,s)
  if(c.engine==='idle')Object.assign(e,{double:s.double,sold:s.sold,warehouse:s.warehouse})
  if(c.engine==='quest')Object.assign(e,{phase:s.phase,teamSize:s.team.length})
  if(c.engine==='dispatch'&&s.window)e.required=s.window.need
  if(c.engine==='settle')Object.assign(e,{placed:s.placed,homes:s.homes,streets:s.streets})
  if(c.challenge)e.goal=s.goal
  return structuredClone(Object.fromEntries(Object.entries(e).filter(([,v])=>v!==undefined)))
}

// Reuse the existing signal definitions. Compare adjacent states, so an earlier mistake does not hide a later, valid commitment.
function observed(c,prev,s){
  if(s.status==='lost')return null
  if(c.engine==='idle'){
    if(s.sold>prev.sold)return '卖出晶石，获得金币'
    if(s.invested>prev.invested&&s.double&&!prev.double)return '支付金币开启双产'
    if(s.invested>prev.invested&&s.warehouse>prev.warehouse)return '花费资源扩仓'
  }
  // Persistent achievements are not new edges on every subsequent frame.
  if(c.engine==='stealth'&&s.score===prev.score&&!s.pads.some((p,i)=>p.marked&&!prev.pads[i]?.marked))return null
  if(c.engine==='quest'&&s.phase==='run'&&c.pattern==='pulse'){
    if(s.stamina>prev.stamina&&prev.phase==='supply')return '野炊恢复体力'
    if(s.stars>prev.stars||s.fruits>prev.fruits)return '取得星果，推进委托'
  }
  if(c.engine==='quest'&&s.phase==='run'&&prev.phase==='run'&&s.score===prev.score)return null
  if(c.engine==='dispatch'&&c.pattern==='pulse'&&prev.misses!==s.misses)return null
  return signal(c,prev,s)
}
function lane(c,clock){
  const scene=makers.get(c.engine)(c),edge=edgeBuffer()
  let s=scene.snapshot(),tick=0,debt=0,award=0,prior=0,latestPress=null
  const log={firstSample:null,firstInput:null,firstFeedback:null,firstPoint:null,win:null,loss:null}
  function advance(frame,raw,align=null){
    if(s.status!=='playing')return
    if(raw)log.firstSample??={frame,seconds:sec(frame),keys:buttons(raw)}
    const rate=clock==='player'?clockRate(c,!!raw,award):1
    award=Math.max(0,award-1000/60)
    const oldScore=s.score
    edge.push(raw)
    debt=advanceClock(debt,rate/60,dt=>{
      if(s.status!=='playing')return
      const step=edge.take()
      const reference=align?.()
      const prev=s
      scene.step(dt,controls(step));s=scene.snapshot();tick++
      const when={frame,seconds:sec(frame),tick,simSeconds:sec(tick)}
      if(step&~prior){
        latestPress={...when,keys:buttons(step)}
        log.firstInput??=latestPress
      }
      prior=step
      function event(change){
        return {...when,keys:buttons(step),sampled:buttons(raw),latestPress,change,
          before:evidence(c,prev),after:evidence(c,s)}
      }
      const point=s.score>prev.score
      const change=!log.firstFeedback?observed(c,prev,s):null
      // Input can change the production clock. An equal-tick control prevents
      // awarding a free event solely because the active clock ran faster.
      if(change&&(!align||(log.firstInput&&!reference.signal&&(!point||s.score>reference.score)))){
        log.firstFeedback=event(change)
        if(reference)log.firstFeedback.idleAtTick=reference.state()
      }
      if(point&&!log.firstPoint)log.firstPoint=event('分数从 '+prev.score+' 升到 '+s.score)
      if(s.status==='won')log.win=event('本局达成')
      if(s.status==='lost')log.loss=event(s.goal?.baseStatus==='won'?'原局完成，附加目标未达成':'本局失败')
    })
    if(s.score>oldScore)award=124
  }
  return {advance,read:()=>s,report:()=>({...log,ticks:tick,simSeconds:sec(tick),end:evidence(c,s)})}
}

function matchedIdle(c){
  const scene=makers.get(c.engine)(c)
  let s=scene.snapshot()
  return ()=>{
    const prev=s
    const running=s.status==='playing'
    if(running){scene.step(1/60,controls(0));s=scene.snapshot()}
    return {signal:running&&observed(c,prev,s),score:s.score,state:()=>evidence(c,s)}
  }
}
function timeRelation({firstFeedback:f,firstPoint:p}){
  if(!f)return p?'point-only':'unobserved'
  if(!p)return 'feedback-only'
  return f.tick===p.tick?'same-tick':f.tick<p.tick?'feedback-first':'point-first'
}

export function createProbe(config,options={}){
  check(config)
  fields(options,['clock'],'options')
  const {clock='player'}=options
  if(!['player','simulation'].includes(clock))throw new RangeError('options.clock')
  const c=structuredClone(config)
  let frame,active,idle,align
  function reset(){
    frame=0
    active=lane(c,clock);idle=lane(c,clock);align=matchedIdle(c)
  }
  reset()
  function step(input={}){
    const m=mask(input)
    frame++
    active.advance(frame,m,align)
    idle.advance(frame,0)
    return active.read().status
  }
  function report(){
    const a=active.report(),b=idle.report()
    const idleAlso=Object.fromEntries(['firstFeedback','firstPoint','win','loss'].map(k=>[k,!!b[k]]))
    return structuredClone({format:'zaochang/first-feedback/1',config:c,guide:describe(c),clock,hz:60,
      frames:frame,seconds:sec(frame),active:a,idle:b,idleAlso,relation:timeRelation(a),
      leadSeconds:a.firstFeedback&&a.firstPoint?sec(a.firstPoint.frame-a.firstFeedback.frame):null})
  }
  return {step,reset,report,snapshot:()=>structuredClone(active.read())}
}

export function measure(config,inputs,options={}){
  fields(options,['clock','tailFrames'],'options')
  const {clock,tailFrames=0}=options
  if(!Number.isSafeInteger(tailFrames)||tailFrames<0)throw new RangeError('options.tailFrames')
  if(inputs==null||typeof inputs==='string'||typeof inputs[Symbol.iterator]!=='function')throw new TypeError('inputs 需要有限的按键序列')
  const probe=createProbe(config,{clock})
  for(const row of inputs){
    if(plain(row)&&Object.hasOwn(row,'frames')){
      fields(row,['frames','keys'],'连续按键')
      if(!Number.isSafeInteger(row.frames)||row.frames<1||!plain(row.keys))throw new TypeError('连续按键需正整数 frames 和 keys 对象')
      for(let j=0;j<row.frames;j++)probe.step(row.keys)
    }else{
      if(!plain(row))throw new TypeError('每帧请传按键对象，空帧用 {}')
      probe.step(row)
    }
  }
  for(let i=0;i<tailFrames;i++)probe.step()
  return probe.report()
}
