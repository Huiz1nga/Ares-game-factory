// 离线场景验证。只构造内部局面并读生产 snapshot，不修改场景状态。
import {advanceClock,clockRate} from '../../studio/forge/runtime.mjs'
import {createScene as duel} from '../../production/forge/duel/index.mjs'
import {createScene as pulse} from '../../production/forge/pulse/index.mjs'
import {createScene as sport} from '../../production/forge/sport/index.mjs'
import {createScene as drive} from '../../production/forge/drive/index.mjs'
import {createScene as jump} from '../../production/forge/jump/index.mjs'
import {createScene as dispatch} from '../../production/forge/dispatch/index.mjs'
import {createScene as idle} from '../../production/forge/idle/index.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const factories={duel,pulse,sport,drive,jump,dispatch,idle}
export function verifyTrial(seed=29,difficulty='normal'){
  function run(key,feel,tempo,n,input=()=>({})){
    const [engine,pattern]=key.split('.')
    const config={world:'ink',engine,pattern,feel,tempo,seed,difficulty,target:3}
    const scene=factories[engine](config)
    const initial=scene.snapshot()
    function execute(){
      let debt=0
      for(let frame=0;frame<n;frame++){
        const keys=input(frame,scene.snapshot())
        const rate=clockRate(config,Object.values(keys).some(Boolean),0)
        debt=advanceClock(debt,rate/60,dt=>scene.step(dt,keys))
      }
      return scene.snapshot()
    }
    const result=execute()
    scene.reset()
    assert.deepEqual(scene.snapshot(),initial)
    assert.deepEqual(execute(),result)
    return result
  }
  const diff={}
  const turn=t=>({right:t<10})
  const steering=['weight','snap'].map(f=>run('drive.sweep',f,'steady',18,turn).steering)
  assert.ok(steering[0]>steering[1])
  diff.turn={afterRelease:steering}
  const coast=['weight','snap'].map(f=>run('jump.sweep',f,'steady',18,turn).x-run('jump.sweep',f,'steady',10,turn).x)
  assert.ok(coast[0]>coast[1])
  diff.coast={extraDistance:coast}
  const charge=['flow','snap'].map(f=>run('sport.pulse',f,'steady',17,t=>({action:t<16})))
  assert.ok(charge.every(s=>s.shots===1)&&charge[0].power!==charge[1].power)
  const hold=run('sport.pulse','flow','steady',17,()=>({action:true}))
  assert.equal(hold.shots,0)
  diff.charge={power:charge.map(s=>s.power),heldShots:hold.shots}
  const press=run('pulse.pulse','snap','steady',0)
  const at=press.next.start-press.earlyTicks-1
  const early=['snap','flow'].map(f=>run('pulse.pulse',f,'steady',press.next.start+press.lateTicks+2,
    t=>({action:t+1===at})))
  const exact=run('pulse.pulse','snap','steady',press.next.start+1,t=>({action:t+1===press.next.start}))
  const exactFlow=run('pulse.pulse','flow','steady',press.next.start+1,t=>({action:t+1===press.next.start}))
  assert.ok(!early[0].hits&&early[1].hits===1&&exact.hits===1&&exactFlow.hits===1)
  diff.beat={earlyHits:early.map(s=>s.hits),onBeat:exact.hits}
  const initial=run('duel.pulse','snap','steady',0)
  const direction=initial.lane<initial.goal?{right:true}:{left:true}
  const go=(t,s)=>t===0?direction:{action:s.ticksToBeat===s.earlyWindow+6}
  const timing=['snap','flow'].map(f=>run('duel.pulse',f,'steady',initial.phaseTicks+145,go))
  const react=run('duel.pulse','snap','steady',initial.phaseTicks+145,(t,s)=>t===0?direction:{action:s.canReturn})
  assert.ok(!timing[0].score&&timing[1].score&&react.score)
  diff.cue={earlyScores:timing.map(s=>s.score),inWindow:react.score}
  const tennis=(earlyPress,t,s)=>{
    const d=s.receive.x-s.player
    return {left:d<-.23,right:d>.23,action:t===0||s.phase==='receive'&&(earlyPress||s.receive.canSwing)}
  }
  const strikes=[true,false].map(e=>run('sport.switch','snap','steady',146,(t,s)=>tennis(e,t,s)).shots)
  assert.ok(!strikes[0]&&strikes[1]===1)
  diff.timed={earlyAndGreen:strikes}
  const elapsed=(scene,feel,tempo)=>[false,true].map(active=>run(scene,feel,tempo,60,()=>({right:active})).tick)
  diff.scan=elapsed('duel.pulse','flow','watch')
  diff.plan=elapsed('dispatch.sweep','flow','think')
  diff.wait=elapsed('duel.pulse','flow','think')
  diff.urgent=elapsed('duel.pulse','snap','quick')
  assert.deepEqual(diff.scan,[38,60])
  assert.deepEqual(diff.plan,[22,60])
  assert.deepEqual(diff.wait,[22,60])
  assert.deepEqual(diff.urgent,[67,67])
  for(const tempo of ['quick','watch','think','relaxed','strike'])
    assert.deepEqual(elapsed('pulse.pulse','snap',tempo),[60,60])
  const rapid=['quick','steady'].map(k=>run('idle.pulse','snap',k,60,t=>({action:t===0||t===59})))
  assert.equal(rapid[0].charge,rapid[1].charge)
  assert.ok(rapid[0].chain<rapid[1].chain)
  diff.rapid={charge:rapid.map(s=>s.charge),chain:rapid.map(s=>s.chain)}
  return diff
}
export function checkAll(){
  const trials=[]
  for(const seed of [17,29,204])for(const difficulty of ['easy','normal','hard']){
    const measures=verifyTrial(seed,difficulty)
    trials.push({seed,difficulty,measures})
  }
  return trials
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const runs=checkAll()
  console.log(JSON.stringify({trials:runs.length,example:runs[4]},null,2))
}
