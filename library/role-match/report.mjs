import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {read,sha} from './source.mjs'
import {scopeFor,dispatchFor} from './index.mjs'
import {scopeFor as draft} from './stage.mjs'
const old=JSON.parse(read('base.json')),cases=JSON.parse(read('cases.json'))
const known=JSON.parse(read('scope.json'))
assert.equal(sha(old),known.identity)
const rows=new Map(records.map(r=>[stamp(r),r]))
const arr=[],samples=[],orders=[],notes=new Map()
for(const l of read('judgments.txt').trim().split('\n')){
 const [ticket,mark,note]=l.split(' ')
 assert.ok(!notes.has(ticket)&&note)
 notes.set(ticket,{mark,note})
}
assert.equal(cases.length,notes.size)
function verify(r,v){
 const s=scopeFor(r,v)
 assert.ok(['core','part','analogy','custom','none'].includes(s.kind))
 assert.ok(s.why.length>0&&s.why.length<=32&&s.loss.split('。').every(x=>x.length<=26))
 if(v?.mode!=='custom'&&v?.proof?.decision==='confirm')assert.equal(s.kind,'analogy')
 if(v?.mode==='custom')assert.equal(s.kind,'custom')
 if(!v)assert.equal(s.kind,'none')
 return s.kind
}
const points=pack=>pack.map(([engine,pattern,confidence,decision])=>({engine,pattern,confidence,proof:{decision}}))
for(const [key,raw] of Object.entries(old)){
 const r=rows.get(key),p=points(raw)
 assert.ok(r)
 if(!p.length)p.push(null)
 for(const [pos,v] of p.entries()){
   const status=verify(r,v),base=draft(r,v).kind
   if(status==='core')assert.equal(base,'core')
   if(v)verify(r,{...v,mode:'custom',key:'@'+v.engine+'.'+v.pattern})
   arr.push({key,pos,engine:v?.engine,status,base,confidence:v?.confidence,gate:v?.proof.decision||'none'})
 }
 for(const v of dispatchFor(r))orders.push({key,status:verify(r,v),confidence:v.confidence,pattern:v.pattern,field:v.store?.lang||'summary',gate:p[0]?.proof.decision||'none'})
}
for(const z of cases){
 const r=rows.get(z.key),v=z.group==='old'?points(old[z.key])[z.slot]:dispatchFor(r)[0]
 const {mark,note}=notes.get(z.ticket)
 assert.ok((z.group==='old'?'CPA':'YUN').includes(mark))
 assert.equal(z.observed,draft(r,v).kind)
 samples.push({...z,final:verify(r,v),mark,note})
}
const count=(a,f)=>a.reduce((m,x)=>{const k=f(x);m[k]=(m[k]||0)+1;return m},{})
const cross=(a,fn)=>Object.fromEntries([...new Set(a.map(fn))].sort().map(k=>[k,count(a.filter(x=>fn(x)===k),x=>x.mark)]))
const primary=arr.filter(x=>x.pos===0),offers=arr.filter(x=>x.engine),review=samples.filter(x=>x.group==='old')
const crew=samples.filter(x=>x.group!=='old')
assert.equal(offers.length,known.allOffers)
assert.equal(primary.length,3341)
const result={synthetic:true,human:false,base:known.identity,source:JSON.parse(read('build.json')).sourceHash,
 seal:sha(['index.mjs','stage.mjs','scope.mjs','roles.mjs','proofs.mjs','flags.mjs','dispatch.mjs','build.json','extract.mjs','language.mjs','fragment.mjs','strict.mjs','qualify.mjs','audit.mjs','report.mjs','judgments.txt','cases.json','scope.json'].map(read)),
 first:count(primary,x=>x.status),firstByGate:count(primary,x=>x.gate+'/'+x.status),
 strongPass:count(primary.filter(x=>x.confidence==='strong'&&x.gate==='pass'),x=>x.status),
 editorial:count(primary.filter(x=>x.confidence==='editorial'),x=>x.status),
 allChoices:count(offers,x=>x.status),byEngine:Object.fromEntries([...new Set(offers.map(x=>x.engine))].sort().map(k=>[k,count(offers.filter(x=>x.engine===k),x=>x.status)])),
 changes:count(offers.filter(x=>x.base!==x.status),x=>x.base+'/'+x.status),
 orders:orders.length,byOldHead:count(orders,x=>x.gate+'/'+x.confidence),byPattern:count(orders,x=>x.pattern+'/'+x.status),bySource:count(orders,x=>x.field),
 sample:{tickets:cases.length,distinct:new Set(cases.map(x=>x.key)).size,old:cross(review,x=>x.observed),
   recheck:cross(review,x=>x.final),dispatch:cross(crew,x=>x.confidence||'near'),
   differences:review.filter(t=>t.observed!==t.final).map(t=>[t.ticket,t.observed,t.final,t.mark])}}
const verdict=['票号\t类别\t候选\t初判\t独立复读\t收紧后同批复算\t依据',
 ...samples.map(x=>[x.ticket,x.group,x.engine?x.engine+'.'+x.pattern:'',x.observed,x.mark,x.final,x.note].join('\t'))].join('\n')
for(const [file,data] of [['results.json',JSON.stringify(result,null,2)],['examples.tsv',verdict]]){
 if(process.argv.includes('--lock'))writeFileSync(new URL(file,import.meta.url),data+'\n',{flag:'wx'})
 else if(read(file)!==data+'\n')throw Error('different '+file)
}
const {byEngine,...report}=result
console.log(JSON.stringify(report,null,2))
if(process.argv.includes('--integration')){
 const {byId}=await import('../../fusion/weave/catalog.mjs')
 const changes=[],live=[],mismatches=[]
 for(const [key,r] of rows){
   const p=byId.get(r.id)
   const first=p.available[0][0],initial=old[key][0]
   const ds=p.available[0].filter(v=>v.engine==='dispatch')
   if(ds.length!==dispatchFor(r).length)mismatches.push(r.id)
   const head=first?first.engine+'.'+first.pattern:'none'
   const previous=initial?initial[0]+'.'+initial[1]:'none'
   if(head!==previous)changes.push([r.id,previous,head,first?.proof?.decision])
   for(const v of p.available[0]){
    assert.deepEqual(scopeFor(p,v),scopeFor(r,v))
    assert.deepEqual(scopeFor(p,v.key),scopeFor(p,v))
   }
   verify(p,'@dispatch.sweep')
   assert.equal(scopeFor(p,'?dispatch.pulse').kind,'custom')
   live.push(scopeFor(p,first))
 }
 console.log({liveFirst:count(live,x=>x.kind),missingIntegration:mismatches.length,changed:changes.length,displaced:changes.filter(t=>t[1]!=='none').length})
 console.table(changes.filter(t=>t[2].startsWith('dispatch.')))
}
