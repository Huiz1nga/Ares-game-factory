import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {discover} from '../../studio/forge/discover.mjs'
import {plan,randomTrio,defaults} from '../../studio/forge/recipe.mjs'
import {rng,digest} from '../phase5/common.mjs'
import {prove} from '../phase5/proof-200.mjs'
const file=name=>JSON.parse(readFileSync(new URL('../phase5/'+name+'.json',import.meta.url),'utf8'))
const sample=(select,seed,n)=>{
  const next=rng(seed),rows=[],modes=new Map(),configs=new Map()
  for(let i=0;i<n;i++){
    const ids=select(next),p=plan(ids,defaults)
    assert.equal(p.status,'ready')
    rows.push({n:i+1,ids})
    const {engine,pattern,feel,world}=p.config
    const key=[engine,pattern,feel].join('/')
    modes.set(key,(modes.get(key)||0)+1)
    configs.set(key+'/'+world,p.config)
  }
  return {rows,modes,configs}
}
test('保留第一版均匀抽作品的完整序列，核对新的按玩法分组抽取，未经重抽',()=>{
  const old=sample(randomTrio,42,1000),next=sample(discover,42,1000)
  assert.deepEqual(old.rows,file('random-200-first').rows)
  assert.equal(Math.max(...old.modes.values()),107)
  assert.equal(next.modes.size,27)
  assert.ok(Math.max(...next.modes.values())<=100)
  const bank=file('batch-200-live')
  assert.equal(bank.passed,108)
  assert.equal(bank.issues.length,0)
  for(const c of next.configs.values())assert.ok(prove(c).ok)
  console.log('内部随机对照',JSON.stringify({first:next.rows[0],inputHash:digest(next.rows),oldMax:Math.max(...old.modes.values()),newMax:Math.max(...next.modes.values()),groups:next.modes.size,worldGroups:next.configs.size}))
})
test('在保留的 42 号种子之外，对照 20 个不同序列，任何题都不得重复选入同一款',()=>{
  const peaks=[]
  for(let seed=1;seed<=20;seed++){
    const draw=sample(discover,seed,1000)
    assert.ok(draw.rows.every(r=>new Set(r.ids).size===3))
    peaks.push(Math.max(...draw.modes.values()))
  }
  assert.ok(Math.max(...peaks)<=100)
  console.log('额外 20 组，每千次最高同交互数',Math.min(...peaks),Math.max(...peaks))
})
