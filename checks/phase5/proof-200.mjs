// Controllers maintained in the three local runtime test directories.
import assert from 'node:assert/strict'
import {createScene as drive} from '../../production/forge/drive/index.mjs'
import {createScene as fly} from '../../production/forge/fly/index.mjs'
import {createScene as jump} from '../../production/forge/jump/index.mjs'
import {run as steerRoad} from '../../production/forge/drive/tests/driver.mjs'
import {steer as steerGate} from '../../production/forge/fly/tests/replay.mjs'
import {controls as cross} from '../../production/forge/jump/tests/replay.mjs'
import {digest} from './common.mjs'

const factories={drive,fly,jump}
const keys=['left','right','up','down','action']
const decode=mask=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(mask&(1<<i))]))
const tick=1/60
const scoreStamp=(event,frame)=>[frame,event.score,event.status]
export function repeat(scene,runs){
  const scores=[]
  let frame=0,previous=scene.snapshot()
  for(const [mask,n] of runs){
    assert(Number.isInteger(mask)&&mask>=0&&mask<=31)
    assert(Number.isInteger(n)&&n>0&&frame+n<=3600)
    for(let i=0;i<n;i++){
      scene.step(tick,decode(mask))
      const s=scene.snapshot()
      frame++
      if(previous.score!==s.score||previous.status!==s.status)scores.push(scoreStamp(s,frame))
      previous=s
    }
  }
  return {frame,scores,finalHash:digest(previous),score:previous.score,status:previous.status}
}
export function prove(config){
  const result={config,runs:[],ok:false}
  try{
    const scene=factories[config.engine]({...config}),opening=scene.snapshot()
    assert.equal(opening.status,'playing')
    assert.equal(opening.score,0)
    assert.equal(opening.target,config.target)
    const scores=[]
    let frame=0,previous=opening
    function step(dt,input){
      assert.equal(dt,tick)
      assert(frame<3600)
      assert(keys.every(k=>typeof input[k]==='boolean'))
      const mask=keys.reduce((v,k,i)=>v|((input[k]?1:0)<<i),0)
      const last=result.runs.at(-1)
      if(last?.[0]===mask)last[1]++
      else result.runs.push([mask,1])
      scene.step(dt,input)
      const s=scene.snapshot()
      frame++
      if(previous.score!==s.score||previous.status!==s.status)scores.push(scoreStamp(s,frame))
      previous=s
    }
    if(config.engine==='drive')steerRoad({step,snapshot:()=>scene.snapshot()},config)
    else while(frame<3600&&previous.status==='playing')
      step(tick,config.engine==='jump'?cross(previous):steerGate(previous,config.feel))
    result.live={frame,scores,finalHash:digest(previous),score:previous.score,status:previous.status}
    result.inputHash=digest(result.runs)
    scene.reset()
    assert.deepEqual(scene.snapshot(),opening)
    result.replay=repeat(scene,result.runs)
    assert.deepEqual(result.replay,result.live)
    assert.deepEqual(scores.map(x=>x[1]),[1,2,3,4,5])
    assert.equal(previous.status,'won')
    result.ok=true
  }catch(e){result.issue=e.message.slice(0,240)}
  return result
}
