import {data,panel,read,write,hash,load,count,frame} from './frame.mjs'
import {startingPoints} from './index.mjs'
import {authorChoice} from '../../fusion/weave/intent.mjs'
import assert from 'node:assert/strict'
const ids=new Set(),all=data.map(x=>{
 const choices=startingPoints(x.raw)
 assert.ok(choices.length<=3&&new Set(choices.map(v=>v.code)).size===choices.length)
 assert.ok(new Set(choices.map(v=>v.question)).size<=1)
 for(const c of choices){
  ids.add(c.code)
  assert.equal(authorChoice(0,'~'+c.code)?.mode,'custom')
  assert.ok(c.tag===x.raw.genre||x.raw.tags.includes(c.tag))
  assert.ok(c.question.endsWith('？')&&c.reason.length<=31&&c.limit.length<=32)
 }
 return {...x,choices}
})
function stats(items){
 const offered=items.filter(x=>x.choices.length)
 return {n:items.length,show:offered.length,rate:+(100*offered.length/items.length).toFixed(2),
  counts:count(items,x=>x.choices.length),
  differentFamilies:offered.filter(x=>new Set(x.choices.map(v=>v.code.split('.')[0])).size>1).length,
  distinctLabels:new Set(offered.map(x=>x.group)).size,branches:new Set(offered.flatMap(x=>x.choices.map(v=>v.code))).size}
}
const scopes=['absent','weak','alternative','head','gap','all']
const summary=Object.fromEntries(scopes.map(s=>{
 const a=all.filter(r=>s==='all'||r.scope===s||s==='gap'&&['absent','weak'].includes(r.scope))
 return [s,Object.fromEntries(['dev','hold','all'].map(t=>[t,stats(a.filter(r=>t==='all'||r.side===t))]))]
}))
const frozen={model:hash(read('index.mjs')),method:hash(read('freeze.mjs')),source:hash(load('sample.json')),
 outputs:hash(all.map(x=>x.choices)),panel:hash(panel.map(r=>startingPoints(r.raw))),branches:[...ids].sort(),summary}
if(process.argv[2]==='--lock'){
 write('freeze.json',JSON.stringify({...frozen,time:new Date().toISOString()},null,2))
 console.log('Frozen before inspection',frame.counts,panel.length)
}else{
 const {time,...locked}=load('freeze.json')
 assert.deepEqual(frozen,locked)
 console.log('same inputs and answers',all.length,ids.size)
 for(const s of scopes)console.log(s,summary[s].all)
}
