import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

const aggregate=[]
for(const pattern of ['sweep','switch','pulse']){
  let runs=0,shortest=Infinity,longest=0,exposed=0,slowCase
  for(let seed=1;seed<=9999;seed++){
    const cfg={engine:'stealth',pattern,seed,target:[3,5,7][seed%3],
      difficulty:['easy','normal','hard'][Math.floor(seed/3)%3],
      feel:['weight','flow','snap'][Math.floor(seed/9)%3],
      world:['ink','alpine','neon','dusk'][Math.floor(seed/27)%4]}
    const game=createScene(cfg),drive=makeDriver(cfg)
    let s=game.snapshot()
    while(s.status==='playing'&&s.tick<4200){
      game.step(1/60,drive(s,s.tick))
      s=game.snapshot()
    }
    assert.equal(s.status,'won',JSON.stringify(cfg))
    assert.equal(s.score,cfg.target)
    exposed+=s.exposed;shortest=Math.min(shortest,s.tick)
    if(longest<s.tick){longest=s.tick;slowCase=cfg}
    runs++
  }
  aggregate.push({pattern,runs,exposed,shortest,longest,slowCase})
}
console.log(JSON.stringify(aggregate,null,2))
