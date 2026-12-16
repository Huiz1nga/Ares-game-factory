import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

// A deliberately coarse five-target run. Wait before each subject, inspect
// visible coordinates only five times per second, and hold a single direction.
function deliberate(s){
  if(s.stageTick < [300,216,252,288,240][s.score])return {}
  if(s.ready)return {action:true}
  const x=s.subject.x-s.x-s.vx*.075,y=s.subject.y-s.y-s.vy*.075
  if(Math.max(Math.abs(x),Math.abs(y))<s.radius*.42)return {}
  if(Math.abs(x)>Math.abs(y))return x>0?{right:true}:{left:true}
  return y>0?{down:true}:{up:true}
}

// Each decision lasts 200 ms. A photo also waits 100 ms after seeing green.
// This is a synthetic stress test of the controls, not a user study.
const result=[]
for(const pattern of ['sweep','switch','pulse']){
  for(const difficulty of ['easy','normal','hard']){
    const ticks=[],losses=[]
    let misses=0
    for(const feel of ['flow','snap','weight'])for(let seed=1;seed<=30;seed++){
      const config={engine:'aim',pattern,world:'ink',difficulty,feel,seed,target:5}
      const game=createScene(config)
      let s=game.snapshot()
      while(s.status==='playing'&&s.tick<3600){
        const key=deliberate(s)
        for(let k=0;k<12;k++)game.step(1/60,key.action&&k<6?{}:key)
        s=game.snapshot()
      }
      if(s.status==='won')ticks.push(s.tick)
      else losses.push({seed,feel,status:s.status,score:s.score})
      misses+=s.misses
    }
    ticks.sort((a,b)=>a-b)
    assert.ok(ticks.length>0)
    result.push({pattern,difficulty,runs:ticks.length+losses.length,won:ticks.length,losses,misses,
      shortest:ticks[0],median:ticks[Math.floor(ticks.length/2)],longest:ticks.at(-1)})
  }
}
const controls=[]
for(const pattern of ['sweep','switch','pulse']){
  const config={engine:'aim',pattern,world:'dusk',difficulty:'normal',feel:'flow',target:5,seed:37}
  const scene=createScene(config),driver=makeDriver(config)
  for(const mode of ['idle','bad','replay']){
    scene.reset()
    let s=scene.snapshot()
    while(s.status==='playing'&&s.tick<3600){
      const input=mode==='replay'?driver(s,s.tick):mode==='idle'?{}:
        {left:true,up:true,action:s.tick>=190&&s.tick%30===0}
      scene.step(1/60,input)
      s=scene.snapshot()
    }
    assert.equal(s.status,{idle:'playing',bad:'lost',replay:'won'}[mode])
    assert.equal(s.score,mode==='replay'?5:0)
    controls.push({pattern,mode,status:s.status,score:s.score,ticks:s.tick,misses:s.misses})
  }
}
console.log(JSON.stringify({humanEvidence:false,hz:60,decisionFrames:12,actionDelay:6,controls,result},null,2))
