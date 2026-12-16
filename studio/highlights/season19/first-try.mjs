// 除实录外再按文案试一次，验证新手不必记住实录的帧。所有尝试均为脚本输入。
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {decorate} from '../../forge/finish.mjs'
import {batonKit} from '../portable/baton.mjs'
import {clips} from './manifest.mjs'
import {tapes} from './takes.mjs'
import {goals,visible} from './goals.mjs'
import {read,base,expand,decode} from './choreography.mjs'

const kit=batonKit()
const drills={
  drive:{simple:[[2,30],[0,4],[16,150]],error:[[16,170]],why:'只踩油门，错过修方向的时机'},
  fly:{simple:[[8,60],[0,70]],error:[[8,14],[0,116]],why:'只往下点了一下，落不进第二环'},
  jump:{simple:[[1,13],[0,58]],error:[[16,12],[0,59]],why:'只往上跳，没有横向移动'}
}
const rows=[]
for(const [i,c] of clips.entries()){
  const {config,id,engine}=c,goal=goals[i]
  const {createScene}=await import('../../../production/forge/'+engine+'/index.mjs')
  const make=decorate(createScene,true)
  const point=kit.seal(make,config,tapes[i].lead,54)
  const {simple,error,why}=drills[engine]
  function attempt(delay,runs){
    const {scene,s}=kit.open(make,config,point)
    assert.equal(goal.test(s,s),false)
    let step=0,at=null,missAt=null
    for(const m of [...Array(delay).fill(0),...expand(runs)]){
      scene.step(1/60,decode(m))
      const snap=scene.snapshot()
      step++
      if(at===null&&missAt===null){
        if(goal.test(snap,s))at=step
        else if(goal.miss(snap,s)||snap.status==='lost')missAt=step
      }
      if(snap.status!=='playing')break
    }
    const end=scene.snapshot()
    return {delay,at,missAt,step,status:end.status,...visible[engine](end)}
  }
  const trials=Array.from({length:61},(_,d)=>attempt(d,simple))
  const failed=trials.filter(s=>s.at===null||s.status!=='playing')
  const counter=attempt(0,error),idle=attempt(0,[[0,210]])
  assert.equal(counter.at,null)
  assert.equal(idle.at,null)
  const hits=trials.filter(r=>r.at!==null).map(t=>t.at)
  rows.push({id,goal:goal.title,simple,delayTicks:[0,60],attempts:trials.length,passed:trials.length-failed.length,
    firstHitRange:[Math.min(...hits),Math.max(...hits)],failed,counter:{runs:error,why,...counter},idle})
  console.log(id,'0 至 60 步延迟',trials.length-failed.length,'/',trials.length,'反例',why,counter)
}
const result={synthetic:true,humanEvidence:false,rows}
if(process.argv.includes('--record'))writeFileSync(base('first-try.json'),JSON.stringify(result,null,2)+'\n')
else assert.deepEqual(result,read('first-try.json'))
