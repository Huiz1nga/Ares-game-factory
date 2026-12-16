// Counts only. Compute offers *before* comparing to the current pool.
// Never read an existing branch while deciding which question to ask.
import {profiles} from '../../studio/forge/all.mjs'
import {data,load,read,write,hash} from './frame.mjs'
import {startingPoints} from './index.mjs'
import assert from 'node:assert/strict'

const offers=data.map(r=>startingPoints(r.raw))
assert.equal(hash(offers),load('freeze.json').outputs)
const previous=profiles.map(row=>row.available[0].map(({engine,pattern})=>engine+'.'+pattern))
const table=data.map(({scope},i)=>{
 const old=previous[i],codes=offers[i].map(c=>c.code)
 const delta=codes.filter(code=>!old.includes(code))
 const newType=delta.filter(code=>!old.some(x=>x.split('.')[0]===code.split('.')[0]))
 return {scope,n:codes.length,delta:delta.length,newType:newType.length}
})
function count(rows){
 const shown=rows.filter(r=>r.n)
 return {
  rows:rows.length,shown:shown.length,options:shown.reduce((s,r)=>s+r.n,0),
  outside:shown.reduce((s,r)=>s+r.delta,0),
  allRepeated:shown.filter(r=>!r.delta).length,
  hasOtherCode:shown.filter(r=>r.delta).length,
  hasOtherFamily:shown.filter(r=>r.newType).length,
  hasTwoOutside:shown.filter(r=>r.delta>=2).length
 }
}
const gap=table.filter(r=>['absent','weak'].includes(r.scope))
const result={basis:hash(previous),absent:count(gap.filter(r=>r.scope==='absent')),weak:count(gap.filter(r=>r.scope==='weak')),gap:count(gap)}
const json=JSON.stringify(result,null,2)
if(process.argv[2]==='--save')write('delta.json',json)
assert.equal(read('delta.json'),json,'首次玩法候选发生变化，请保留原比较')
console.log(result)
