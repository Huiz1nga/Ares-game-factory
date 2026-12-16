// Only this independent script reads live offers. Runtime cannot import the workspace or this file.
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {dispatchFor,scopeFor} from './stage.mjs'
import {read,sha,get} from './source.mjs'
import {storeText} from './language.mjs'
import {evidence} from './proofs.mjs'
import {roles,specFor} from './roles.mjs'
const seed='zc12-J-role-intent-v1'
const table=new Map(records.map(r=>[stamp(r),r]))
const all=[],groups={},lookup=new Map()
function emit(name,value){
 const content=JSON.stringify(value,null,2)+'\n'
 if(content!==read(name))throw Error('Different scope in '+name)
}
const count=(xs,key)=>xs.reduce((o,r)=>{const k=key(r);o[k]=(o[k]||0)+1;return o},{})
function row(k,r,choice,i,kind='old'){
 const result=scopeFor(r,choice)
 assert.deepEqual(Object.keys(result),['kind','why','loss'])
 const x={k,group:kind,position:i,choice,observed:result.kind}
 const v=choice
 if(v){
   if(v.proof?.decision==='confirm')assert.ok(result.kind!=='core')
   assert.ok(result.why.length<=32&&result.loss.split('。').every(s=>s.length<=26))
   assert.ok(!/[\r\n<>]/.test(result.why+result.loss))
 }
 all.push(x)
 return x
}
const live=process.argv.includes('--live')
const current=live?await import('../../fusion/weave/catalog.mjs'):null
const shortlist=live?(await import('../../fusion/weave/evidence.mjs')).shortlist:null
const keys=[],frozen=live?null:JSON.parse(read('base.json'))
for(const [k,r] of table){
 const p=current?.byId.get(r.id)
 const options=live?p.available[0].filter(v=>v.engine!=='dispatch'):frozen[k].map(([engine,pattern,confidence,decision])=>({engine,pattern,confidence,proof:{decision}}))
 keys.push([k,options.map(x=>[x.engine,x.pattern,x.confidence,x.proof.decision])])
 if(!options.length)row(k,r,null,0)
 for(const [i,v] of options.entries()){
   row(k,r,v,i)
   if(live)assert.deepEqual(scopeFor(p,v),scopeFor(r,v))
 }
 const d=dispatchFor(r)
 assert.ok(d.length<=1)
 for(const v of d){
   const expected=v.confidence==='strong'?'pass':'confirm'
   if(live){
    const y=shortlist(r,0,[{...v,key:v.engine+'.'+v.pattern,mode:'rule'}])[0]
    assert.equal(y.proof.decision,expected)
    assert.deepEqual(scopeFor(p,y),scopeFor(r,v))
   }
   const x=row(k,r,v,0,'dispatch')
   x.before=options[0]?.proof.decision||'none'
 }
 if(!d.length&&/(?:分配|调度|安排|指挥|派出|分工|控制).{0,15}(?:队|人|任务|伙伴|行动|小组|班|组)|(?:队友|队员|伙伴|角色|多个).{0,15}(?:分配|调度|安排|指挥|派出|分工|选择)/.test(r.summary||'')){
  row(k,r,null,0,'near')
 }
}
const baseline=Object.fromEntries(keys)
assert.equal(sha(baseline),sha(JSON.parse(read('base.json'))))
const old=all.filter(x=>x.group==='old')
const first=old.filter(x=>x.position===0)
const active=old.filter(x=>x.choice)
const dispatch=all.filter(x=>x.group==='dispatch')
const strong=x=>x.choice?.confidence==='strong'&&x.choice.proof.decision==='pass'
const gate=x=>x.choice?.proof?.decision||'none'
const stats={seed,identity:sha(baseline),catalog:first.length,byFirst:count(first,x=>x.observed),allOffers:active.length,
 byOffer:count(active,x=>x.observed),byGate:count(first,x=>gate(x)+'/'+x.observed),
 strong:count(first.filter(strong),x=>x.observed),editorial:count(first.filter(x=>x.choice?.confidence==='editorial'),x=>x.observed),
 byEngine:Object.fromEntries([...new Set(active.map(x=>x.choice.engine))].sort().map(e=>[e,count(active.filter(x=>x.choice.engine===e),x=>x.observed)])),
 dispatch:{records:dispatch.length,scope:count(dispatch,x=>x.observed),before:count(dispatch,x=>x.before+'/'+x.choice.confidence),routes:count(dispatch,x=>x.choice.pattern+'/'+x.choice.confidence)},
 rules:sha(['roles','dispatch','language','fragment','extract','scope','index','proofs','audit'].map(n=>read(n+'.mjs')))}
// Baseline includes the original integration file hash. The loader now has a
// second pass, so check every frozen count separately from the new code seal.
const saved=JSON.parse(read('scope.json'))
assert.deepEqual({...stats,rules:saved.rules},saved)
function pick(xs,key,n=Infinity){
 const order=x=>sha([seed,key,x.k,x.position].join('|'))
 return xs.map(x=>[order(x),x]).sort(([a],[b])=>a<b?-1:1).slice(0,n).map(([,x])=>x)
}
const review=first.filter(x=>x.observed==='core')
for(const kind of ['analogy','part']){
 const a=first.filter(x=>x.observed===kind&&gate(x)==='pass')
 review.push(...pick(a.filter(strong),kind+'-strong',15),...pick(a.filter(x=>!strong(x)),kind+'-other',15))
}
review.push(...pick(first.filter(x=>gate(x)==='confirm'),'confirm',10),...pick(active.filter(x=>x.position>0),'other-choice',12))
const verdicts=[...pick(review,'primary'),...pick(dispatch.concat(pick(all.filter(x=>x.group==='near'),'near',12)),'orders')]
const cases=verdicts.map((x,i)=>{
 const ticket='J'+String(i+1).padStart(3,'0')
 lookup.set(ticket,x)
 return {ticket,key:x.k,group:x.group,slot:x.position,engine:x.choice?.engine,pattern:x.choice?.pattern,observed:x.observed,confidence:x.choice?.confidence,gate:gate(x)}
})
emit('cases.json',cases)
if(!process.argv.includes('--read')){
 const {byEngine,...brief}=stats
 console.log('initial counts verified, samples',cases.length)
}else{
 const [start,end]=process.argv.slice(process.argv.indexOf('--read')+1).map(Number)
 for(const {ticket,key,group,engine,pattern} of cases.slice((start||1)-1,end||cases.length)){
  const r=table.get(key),pack=evidence.get(key)
  const h=group==='dispatch'?pack[2][0]:pack?.[1].find(t=>specFor(engine,pattern)===roles[t[0]])
  let text=r.summary||''
  if(h&&h[1]!=='summary'){
   const [,lang,at,n,j,k]=h,t=storeText(get(r,lang))
   text=t.slice(Math.max(at,j-32),Math.min(at+n,j+k+51))
  }else if(!text){
   const b=get(r,'schinese')||get(r,'english')
   if(b)text=b.summary.slice(0,86)
  }
  console.log(ticket,group==='old'?engine+'.'+pattern:'dispatch',r.genre,(r.play||[]).slice(0,3).join('/'),text.replace(/《[^》]+》/g,'◇').replace(/\s+/g,' ').slice(0,116))
 }
}
