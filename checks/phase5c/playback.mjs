// Integration proofs use only public snapshots and button presses. No state injection.
// The independent juror has a separate controller and frozen eligibility rules.
import {run} from '../../production/forge/drive/tests/driver.mjs'
import {controls} from '../../production/forge/jump/tests/replay.mjs'
import {steer} from '../../production/forge/fly/tests/replay.mjs'
import {steer as avoid} from '../../production/forge/survive/tests/replay.mjs'
import {route} from '../../production/forge/traverse/tests/replay.mjs'
import {clockRate} from '../../studio/forge/runtime.mjs'
import {wrapGoal} from '../../production/goals/index.mjs'
import {decorate} from '../../studio/forge/finish.mjs'
import {digest} from '../phase5/common.mjs'

const keys=['left','right','up','down','action']
export const toMask=input=>keys.reduce((x,k,i)=>x|(input[k]?1<<i:0),0)
export const buttons=mask=>Object.fromEntries(keys.map((k,i)=>[k,!!(mask&1<<i)]))
export async function factory(c){
  const {createScene}=await import('../../production/forge/'+c.engine+'/index.mjs')
  return decorate(wrapGoal(createScene))
}
export async function strategy(c){
  if(c.challenge==='decision'){
    const {makeDriver}=await import('../../production/goals/tests/replay.mjs')
    return makeDriver(c)
  }
  if(c.engine==='drive')return null
  if(c.engine==='survive')return avoid(c)
  if(c.engine==='traverse')return s=>route(s)
  if(c.engine==='jump')return controls
  if(c.engine==='fly')return s=>steer(s,c.feel)
  const {makeDriver}=await import('../../production/forge/'+c.engine+'/tests/replay.mjs')
  return makeDriver(c)
}
export async function trace(config,max=7200){
  const make=await factory(config),scene=make(config),runs=[]
  const control=await strategy(config)
  const initial=scene.snapshot(),events=[[0,initial.score]]
  let frame=0,award=0,ms=0,last=initial.score
  function step(dt,input){
    const mask=toMask(input)
    const elapsed=1000/(60*clockRate(config,!!mask,award))
    ms+=elapsed
    award=Math.max(0,award-elapsed)
    if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
    else runs.push([mask,1])
    frame++;scene.step(dt,buttons(mask))
    const score=scene.snapshot().score
    if(score!==last){
      events.push([frame,score])
      if(score>last)award=124
      last=score
    }
  }
  if(config.engine==='drive')run({snapshot:()=>scene.snapshot(),step},config)
  else while(scene.snapshot().status==='playing'&&frame<max){
    const s=scene.snapshot()
    step(1/60,control(s,frame))
  }
  const state=scene.snapshot()
  const end=digest(state)
  scene.reset()
  const reset=digest(scene.snapshot())===digest(initial)
  return {status:state.status,score:state.score,target:state.target,reset,end,events,runs,frame,ms:Math.round(ms)}
}
export function apply(scene,script,remap=mask=>mask){
  let tick=0
  for(const [mask,n] of script){
    const input=buttons(remap(mask))
    for(let i=0;i<n;i++)scene.step(1/60,input),tick++
  }
  return {...scene.snapshot(),ticksExecuted:tick}
}
// A display schedule, in milliseconds per segment, for real browser keyboard playback.
// A previous template assumed every input lasted the same wall time for all games.
// Split at actual score boundaries so the short hit-stop can expire without drift.
export function displaySchedule(config,{runs,events},block=3){
  const queue=events.slice(1)
  let award=0,last=events[0][1],tick=0
  const out=[]
  for(const [mask,n] of runs){
    for(let i=0;i<n;){
      const rate=clockRate(config,!!mask,award)
      let frames=Math.min(block,n-i,(queue[0]?.[0]??Infinity)-tick)
      if(award)frames=Math.min(frames,Math.max(1,Math.ceil(award*60*rate/1000)))
      if(frames<1)throw Error('非递增事件')
      const elapsed=frames*1000/(60*rate)
      out.push([mask,frames,elapsed])
      i+=frames;tick+=frames
      award=Math.max(0,award-elapsed)
      if(queue[0]?.[0]===tick){
        const next=queue.shift()[1]
        if(next>last)award=124
        last=next
      }
    }
  }
  return out
}
export function virtualClock(){
  let counter=0,t=0,queue=new Map()
  window.requestAnimationFrame=f=>{queue.set(++counter,f);return counter}
  window.cancelAnimationFrame=id=>queue.delete(id)
  Object.defineProperty(performance,'now',{value:()=>t})
  window.advanceDisplay=ms=>{t+=ms;const a=queue;queue=new Map();for(const f of a.values())f(t)}
}
export function runKeyboard(schedule){
  const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  const click=id=>document.querySelector('[data-'+id+']').click()
  const state=()=>document.querySelector('.zcplay').dataset.state
  const points=()=>document.querySelector('[data-score]').textContent
  click('start')
  let was=0,elapsed=0
  const scores=[points()]
  const input=mask=>{
    for(let i=0;i<5;i++)if((mask^was)&(1<<i))
      window.dispatchEvent(new KeyboardEvent(mask&(1<<i)?'keydown':'keyup',{code:keys[i],bubbles:true}))
    was=mask
  }
  for(const [mask,frames,ms] of schedule){
    input(mask)
    window.advanceDisplay(ms);elapsed+=frames
    const score=points()
    if(score!==scores.at(-1))scores.push(score)
  }
  input(0)
  const outcome=state()
  click('reset')
  const restart={state:state(),score:points()}
  return {outcome,elapsed,scores,restart}
}
