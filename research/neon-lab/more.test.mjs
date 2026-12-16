import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replenish,inquiry,footwork,landmark} from './more.mjs'
import {evidence} from './contrast.mjs'
import {readFileSync} from 'node:fs'
test('exhausted movement recovers only after the delay and reaching the minimum',()=>{
 const stamps=[599,600,601,1933,1934,2600]
 assert.deepEqual(replenish(stamps).map(r=>r.units),[0,0,15,19995,20010,30000])
 assert.deepEqual(replenish(stamps,10).map(r=>r.ready),[false,false,false,false,false,true])
 for(const ticks of [[2600],[0,600,2600],stamps,Array.from({length:2601},(_,i)=>i)]){
   assert.equal(replenish(ticks).at(-1).units,30000)
 }
 assert.equal(replenish([99999])[0].units,100000)
 assert.throws(()=>replenish([5,2]))
})
test('same reply never double-counts and refusing before finding proof does not block later inquiry',()=>{
 assert(inquiry().every(r=>r[1]===1))
 assert.deepEqual(inquiry().map(r=>r[3]),[false,false,false,false,true,true])
 assert.deepEqual(inquiry(false).map(r=>r[3]),[false,false,true,true,true,true])
})
test('accepted contact determines whose turn is next',()=>{
 assert.deepEqual(footwork(199).map(r=>r.steps),[1,1,1])
 assert.deepEqual(footwork(200).map(r=>r.steps),[1,2,3])
})
test('fixed and following camera diverge then agree after a complete turn',()=>{
 const fixed=landmark(false),moving=landmark(true)
 assert(fixed.every(o=>o.x===0&&o.y===-2))
 assert.deepEqual(moving.map(o=>[o.x,o.y]),[[0,-2],[-2,0],[0,2],[2,0],[0,-2]])
})
test('each group has one labeled comparison with consistently shaped rows',()=>{
 const groups=JSON.parse(readFileSync(new URL('groups.json',import.meta.url)))
 const all=evidence()
 assert.deepEqual(all.map(x=>x.family).sort(),groups.map(x=>x.id).sort())
 for(const x of all){
   assert(x.name&&x.outcome&&x.premise&&x.repair&&x.rows.length)
   assert(x.rows.every(r=>r.length===x.headings.length&&r.every(c=>c!==undefined)))
 }
})
