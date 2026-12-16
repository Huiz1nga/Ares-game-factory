import {createScene} from '../index.mjs'
import assert from 'node:assert/strict'
const started=Date.now()
const limit=process.argv.includes('--all')?9999:270
for(const pattern of ['sweep','switch','pulse']){
  const maps=new Set()
  let count=0
  for(const difficulty of ['easy','normal','hard'])for(let seed=1;seed<=limit;seed++){
    const cfg={engine:'construct',world:'ink',pattern,feel:'snap',target:7,difficulty,seed}
    const g=createScene(cfg),s=g.snapshot()
    assert.equal(s.score,0)
    assert.equal(s.status,'playing')
    assert.equal(s.grid[s.selected],'sea')
    assert.equal(s.ready.length,0)
    assert.equal(new Set(s.houses).size,pattern==='sweep'?7:0)
    assert.ok(s.houses.every(i=>Number.isInteger(i)&&i>=0&&i<35))
    if(pattern!=='sweep')assert.equal(s.grid[s.pin],'goal')
    maps.add(JSON.stringify([s.rocks,s.houses,s.pin,s.shape,s.quota]))
    count++
  }
  console.log(pattern,count,'opening boards',maps.size,'unique among them',Date.now()-started,'ms cumulative')
}
