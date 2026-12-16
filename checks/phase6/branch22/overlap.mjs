// Keep the official rule metric. An identical scripted route also deserves
// review when its event times and end state coincide across source titles.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {byId} from '../../../studio/forge/all.mjs'
import {createHash} from 'node:crypto'
const dest=new URL('../../../docs/pm/evidence/round22/',import.meta.url)
const read=n=>readFileSync(new URL(n,dest),'utf8')
const sha=value=>createHash('sha256').update(value).digest('hex')
const input=read('as-chosen.jsonl'),strict=read('strict.json')
const kept=JSON.parse(strict).rows
const rows=input.trim().split('\n').map(s=>JSON.parse(s)).map((r,i)=>{
 const g=kept[i].policies['as-chosen']
 assert.equal(r.n,i+1);assert.equal(kept[i].n,r.n);assert.equal(g.order,'ABC')
 if(g.ready){
  assert(r.played&&r.input.tape.length&&r.input.events.length&&r.repeat.agreed)
  assert.equal(g.rule,r.roles[0].key)
 }
 return {...g,n:r.n,ids:r.ids,trace:r.input}
})
assert.equal(rows.length,100)
const groups=(t,k)=>{
 const all=Object.values(Object.groupBy(t,k)).sort((a,b)=>b.length-a.length||a[0].n-b[0].n)
 const cap=Math.floor(t.length/10),peak=all[0].length
 return {unique:all.length,peak,pct:+(100*peak/t.length).toFixed(3),cap,
     atLeastChanges:all.reduce((n,a)=>n+Math.max(0,a.length-cap),0),
     pairs:all.reduce((n,a)=>n+a.length*(a.length-1)/2,0),repeats:all.filter(x=>x.length>1).map(x=>x.map(r=>r.n))}
}
const key=r=>sha(JSON.stringify([r.trace.tape,r.trace.events,r.trace.status,r.trace.score,r.trace.target]))
const result={internal:true,humanEvidence:false,source:{fixed:sha(input),strict:sha(strict)},
 policy:'as-chosen',note:'A matching test trace is a warning, not proof of identical gameplay. Denominator stays fixed. Overlapping lower bounds must not be added.'}
for(const k of ['ready','primary','partialOrCore']){
 const t=rows.filter(x=>x[k])
 result[k]={count:t.length,rule:groups(t,x=>x.rule),trace:groups(t,key),traceAndEnd:groups(t,x=>key(x)+'/'+x.trace.end)}
}
const selected=rows.filter(v=>v.partialOrCore)
result.priority=selected.filter(x=>['settle.sweep','collect.sweep'].includes(x.rule)).map(x=>({
   n:x.n,rule:x.rule,titles:x.ids.map(i=>byId.get(i).title),reference:byId.get(x.ids[0]).source,frames:x.trace.frames,
   timeline:x.trace.events,trace:key(x),end:x.trace.end}))
assert.equal(result.priority.length,7)
assert.deepEqual(result.partialOrCore.rule.repeats.slice(0,2),[[24,32,83,90],[9,48,56]])
assert.deepEqual(result.partialOrCore.traceAndEnd.repeats,[[9,48,56],[45,84]])
assert.equal(result.partialOrCore.rule.atLeastChanges,3)
const out=JSON.stringify(result,null,2)+'\n'
if(process.argv.includes('--record'))writeFileSync(new URL('overlap.json',dest),out,{flag:'wx'})
assert.equal(read('overlap.json'),out)
for(const name of ['ready','primary','partialOrCore']){
 const v=result[name]
 console.log(name,v.count,'counts by rule / inputs / inputs + same terminal digest',...[v.rule,v.trace,v.traceAndEnd].map(t=>[t.unique,t.peak,t.pairs]))
}
