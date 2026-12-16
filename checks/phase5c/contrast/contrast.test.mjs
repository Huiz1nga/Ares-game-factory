import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {study,defaults,seeds,patterns} from './study.mjs'
import {createScene as drive} from '../../../production/forge/drive/index.mjs'
import {createScene as logic} from '../../../production/forge/logic/index.mjs'
import {createScene as story} from '../../../production/forge/story/index.mjs'

const saved=async name=>JSON.parse(await readFile(new URL('./'+name,import.meta.url),'utf8'))
const {results}=await saved('live.json')
test('统计分母、来源互斥与两两回放的去重口径',async()=>{
  const {stats:s,scenes}=await saved('measures.json')
  const total=(a,fn)=>a.reduce((sum,x)=>sum+fn(x),0)
  assert.equal(s.catalog,s.preferred.action.n+s.unmapped)
  assert.equal(s.preferred.action.n,s.distinctTitles)
  for(const cohort of [s.preferred,s.approved]){
    for(const group of [cohort.action,cohort.engine,cohort.topology]){
      const values=Object.values(group.bins)
      assert.equal(total(values,v=>v),group.n)
      assert.equal(total(values,v=>v*(v-1)/2),group.same)
      assert.equal(group.pairs,group.n*(group.n-1)/2)
    }
    assert.ok(cohort.action.same<=cohort.topology.same&&cohort.topology.same<=cohort.engine.same)
  }
  assert.equal(total(Object.values(s.grid),r=>r.selectable),s.offered.n)
  for(const scene of Object.values(scenes)){
    assert.deepEqual(Object.keys(scene.table),patterns)
    assert.deepEqual(scene.cases.map(c=>c.seed),seeds)
    const groups=Object.values(scene.pairs)
    assert.equal(groups.length,3)
    assert.equal(total(groups,x=>x.sameMode.n),2*total(Object.values(scene.table),m=>m.own.won))
    for(const g of groups)assert.equal(g.sameMode.n,g.cross.n)
  }
})

test('共用驾驶脚本在所有种子上保留转向与速度响应，门距改变会影响横向偏移',()=>{
  for(const seed of seeds){
    const runs=patterns.map(pattern=>{
      const scene=drive({...defaults,seed,engine:'drive',pattern})
      const start=scene.snapshot(),trace=[]
      for(let i=0;i<52;i++){
        scene.step(1/60,{right:i<11,action:i>=26&&i<45,left:i>=45})
        const {speed,steering,roadLimit}=scene.snapshot()
        trace.push([speed,steering,roadLimit])
      }
      return {start,trace,end:scene.snapshot()}
    })
    for(const v of runs.slice(1))assert.deepEqual(v.trace,runs[0].trace)
    assert.equal(new Set(runs.map(x=>x.start.nextGate)).size,3)
    assert.equal(new Set(runs.map(x=>x.end.offset)).size,3)
  }
})

test('浏览器采样与单独回放均可区分同分不同因果及同格同轨迹',()=>{
  const [a,b,c,,, ,g,h]=results
  assert.notEqual(a.source,b.source)
  assert.deepEqual(a.trace,b.trace)
  assert.equal(c.trace.at(-1).status,'lost')
  for(const r of [a,b,c]){
    const scene=story(r.config)
    for(const [i,s] of r.trace.entries()){
      if(i)for(let tick=0;tick<32;tick++)scene.step(1/60,{action:tick===0})
      const {status,score,committed,clues}=scene.snapshot()
      assert.deepEqual({status,score,committed,clues},{status:s.status,score:s.score,committed:s.committed,clues:s.clues})
    }
  }
  for(const r of [g,h]){
    const scene=logic(r.config)
    for(const [i,key] of ['up','up','action','up','right'].entries()){
      for(let tick=0;tick<19;tick++)scene.step(1/60,{[key]:tick===0})
      const v=scene.snapshot()
      for(const k of ['score','turn','boxes','rewinds','closed'])assert.deepEqual(v[k],r.trace[i+1][k])
    }
  }
  assert.deepEqual(g.trace.map(s=>s.score),h.trace.map(s=>s.score))
  assert.notEqual(g.trace[1].boxes.length,g.trace[2].boxes.length)
  assert.notEqual(h.trace[1].closed,h.trace[2].closed)
})

test('重算公共来源、驱动与对照，再核对归档矩阵',async()=>{
  await study()
  await import('./report.mjs')
})
