import {read,hash,load,write,frame,count,panel} from './frame.mjs'
import {startingPoints} from './index.mjs'
import assert from 'node:assert/strict'
const lock=load('prior-lock.json'), before=load('freeze.json')
assert.equal(lock.votes,hash(read('prior.tsv')))
assert.equal(lock.frozen,hash(before))
assert.equal(before.source,hash(load('sample.json')))
assert.equal(before.model,hash(read('index.mjs')))
assert.ok(lock.time>before.time&&before.time>load('sample.json').created)
const labels=read('prior.tsv').split('\n')
assert.equal(labels.length,panel.length)
const result=panel.map((r,i)=>{
 const [n,pick,why]=labels[i].split('\t')
 assert.equal(+n,i+1)
 const expected=pick.split(',')
 const offers=startingPoints(r.raw)
 const judge=c=>expected.includes(c.code)||expected.includes(c.code.split('.')[0])?'direct':
   expected.includes('~'+c.code)||expected.includes('~'+c.code.split('.')[0])?'ask':'bad'
 const scores=offers.map(judge)
 const direct=scores.includes('direct'),has=direct||scores.includes('ask')
 const outcome=has?(direct?'direct':'ask'):offers.length?'misleading':pick==='-'?'empty':'miss'
 return {n,scope:r.scope,labels:[...new Set([r.raw.genre,...r.raw.tags])],pick,why,offers,scores,outcome}
})
assert.equal(hash(result.map(x=>x.offers)),before.panel)
const stats=xs=>{
 const shown=xs.filter(x=>x.offers.length)
 const countBy=k=>xs.filter(x=>x.outcome===k).length
 return {n:xs.length,shown:shown.length,outcomes:count(xs,x=>x.outcome),
  usable:countBy('direct')+countBy('ask'),sole:shown.filter(x=>x.scores.length===1).length,
  within:shown.filter(x=>!x.scores.includes('bad')).length,
  anyBad:shown.filter(x=>x.scores.includes('bad')).length,
  badExtra:shown.filter(x=>x.scores.includes('bad')&&x.outcome!=='misleading').length,
  usefulSplits:shown.filter(x=>x.scores.filter(v=>v!=='bad').length>=2).length,
  choices:count(shown.flatMap(x=>x.scores),s=>s)}
}
const summary={all:stats(result),absent:stats(result.filter(x=>x.scope==='absent')),weak:stats(result.filter(x=>x.scope==='weak')),
 disagreement:result.filter(x=>x.scores.includes('bad')||x.outcome==='miss').map(x=>+x.n)}
const compare=[['序','分组','类型与标签','事先可借范围','判读依据','输出代码','逐项评估','整题判断'],...result.map(x=>[x.n,x.scope,x.labels.join(' / '),x.pick,x.why,
 x.offers.map(c=>c.code+'('+c.tag+')').join('|')||'-',x.scores.join('|')||'-',x.outcome])].map(x=>x.join('\t')).join('\n')
for(const [file,str] of [['summary.json',JSON.stringify(summary,null,2)],['comparison.tsv',compare]]){
 if(process.argv[2]==='--save')write(file,str)
 assert.equal(read(file),str)
}
for(const s of ['absent','weak','gap','all'])console.log(s,before.summary[s].all,before.summary[s].hold)
console.log(summary)
for(const x of result.filter(x=>x.scores.includes('bad')||x.outcome==='miss'))console.log(x.n,x.scope,x.pick,x.offers.map(c=>c.code+' '+c.tag).join(' '),x.outcome)
