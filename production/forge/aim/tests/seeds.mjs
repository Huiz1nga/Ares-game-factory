import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

const result=[]
for(const pattern of ['sweep','switch','pulse']){
  let shortest=Infinity,longest=0,runs=0,misses=0
  for(let seed=1;seed<=9999;seed++){
    const config={engine:'aim',seed,pattern,target:[3,5,7][seed%3],
      feel:['snap','flow','weight'][Math.floor(seed/3)%3],
      difficulty:['easy','normal','hard'][Math.floor(seed/9)%3],
      world:['ink','neon','alpine','dusk'][Math.floor(seed/27)%4]}
    const scene=createScene(config),drive=makeDriver(config)
    let s=scene.snapshot()
    assert.equal(s.score,0);assert.equal(s.ready,false)
    while(s.status==='playing'&&s.tick<3600){
      scene.step(1/60,drive(s,s.tick))
      s=scene.snapshot()
    }
    assert.equal(s.status,'won',JSON.stringify(config))
    assert.equal(s.score,config.target)
    misses+=s.misses
    shortest=Math.min(shortest,s.tick);longest=Math.max(longest,s.tick)
    runs++
  }
  result.push({pattern,runs,shortest,longest,misses})
}
console.log(JSON.stringify(result,null,2))
