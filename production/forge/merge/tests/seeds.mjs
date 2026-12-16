import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

const result=[]
for(const pattern of ['sweep','switch','pulse']){
  let runs=0,shortest=Infinity,longest=0,refills=0,bonus=0,maxChain=0
  for(let seed=1;seed<=9999;seed++){
    const cfg={engine:'merge',pattern,seed,target:[3,5,7][seed%3],
      difficulty:['easy','normal','hard'][Math.floor(seed/3)%3],
      feel:['snap','weight','flow'][Math.floor(seed/9)%3],
      world:['ink','alpine','neon','dusk'][Math.floor(seed/27)%4]}
    const game=createScene(cfg),drive=makeDriver(cfg)
    let s=game.snapshot()
    while(s.status==='playing'&&s.tick<1800){
      assert.ok(s.productive>0)
      const last=s.moves
      game.step(1/60,drive(s,s.tick))
      s=game.snapshot()
      if(s.moves>last&&s.earned>1)bonus++
    }
    assert.equal(s.status,'won',JSON.stringify(cfg))
    assert.equal(s.score,cfg.target)
    shortest=Math.min(shortest,s.tick)
    longest=Math.max(longest,s.tick)
    maxChain=Math.max(maxChain,s.best)
    refills+=s.refills
    runs++
  }
  result.push({pattern,runs,shortest,longest,maxChain,bonus,refills})
}
console.log(JSON.stringify(result,null,2))
