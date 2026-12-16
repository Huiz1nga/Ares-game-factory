import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {play} from './replay.mjs'

// Sweep the entire seed range with one alternating feel per seed, all three layouts.
const totals={runs:0,won:0,minTicks:Infinity,maxTicks:0}
for(let seed=1;seed<=9999;seed++){
  for(const pattern of ['pulse','switch','sweep']){
    const config={engine:'jump',world:'alpine',seed,pattern,
      feel:['weight','flow','snap'][seed%3],difficulty:'hard',target:7}
    const s=play(createScene(config),660)
    totals.runs++
    assert.equal(s.status,'won',JSON.stringify({config,x:s.x,y:s.y,score:s.score}))
    assert.equal(s.score,7)
    totals.won++
    totals.minTicks=Math.min(totals.minTicks,s.tick)
    totals.maxTicks=Math.max(totals.maxTicks,s.tick)
  }
}
console.log(JSON.stringify(totals))
