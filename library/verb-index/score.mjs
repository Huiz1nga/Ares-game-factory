import {rows,read,load,save,hash,frozen} from './frame.mjs'
import {operationSuggestions} from './index.mjs'
import assert from 'node:assert/strict'

const sources=['index.mjs','score.mjs','initial.json']
const binding=Object.fromEntries(sources.map(file=>[file,hash(read(file))]))
async function existing(){
 const files=['language','all','extended'].map(s=>'../../studio/forge/'+s+'.mjs')
 const digests=files.map(f=>hash(read(f)))
 const {parseIdea,byId}=await import('../../studio/forge/all.mjs')
 const {games}=await import('../../fusion/weave/components.mjs')
 const before=text=>{
  const a=parseIdea(text)
  const p=a.matched&&byId.get(a.ids?.[0])
  return p?(a.picks?.[0]?.replace(/^[@~]/,'')||p.available[0][0]?.key||null):null
 }
 const live=[...rows(),...rows(true)].map(x=>before(x.text))
 const registry=Object.entries(games).flatMap(([e,g])=>Object.entries(g.variants).map(([k,text])=>{
  const code=e+'.'+k,found=operationSuggestions(text).map(i=>i.code)
  return {code,found,before:before(text)}
 }))
 assert.deepEqual(digests,files.map(f=>hash(read(f))))
 return {digests,live,registry}
}
if(process.argv[2]==='--lock'){
 const prior=await existing()
 assert.equal(prior.digests[0],frozen.orig.digest,'语言入口已变化，不更新原基线')
 save('locked.json',{created:new Date().toISOString(),binding,prior})
 console.log('Locked',binding)
}
const snap=load('locked.json')
assert.deepEqual(binding,snap.binding)
const known=new Set(snap.prior.registry.map(v=>v.code))
assert.equal(known.size,75)
if(process.argv[2]==='--compare'){
 const now=await existing()
 console.log({changed:hash(now)!==hash(snap.prior),inputs:now.live.filter((v,i)=>snap.prior.live[i]!==v).length})
 if(hash(now)!==hash(snap.prior))process.exitCode=1
}
function judge(x,found){
 const take=new Set(found)
 const hits=x.want.filter(k=>take.has(k)).length
 const first=x.want.includes(found[0])
 const outcome=x.kind==='none'?(found.length?'over':'silent'):first?'top':hits?'later':found.length?'wrong':'miss'
 return {outcome,hits,extras:found.length-hits}
}
const modes=['before','studio','new']
function mark(x,i){
 const offers=operationSuggestions(x.text),proposed=offers.map(k=>k.code)
 assert.ok(proposed.length<=3&&new Set(proposed).size===proposed.length)
 for(const v of offers){
  assert.ok(known.has(v.code))
  assert.ok(typeof v.reason==='string'&&v.reason.length<=32)
 }
 const studio=snap.prior.live[i]
 const options={before:[x.before].filter(Boolean),studio:[studio].filter(Boolean),new:proposed}
 return {...x,options,scores:Object.fromEntries(modes.map(k=>[k,judge(x,options[k])]))}
}
const both=[...rows(),...rows(true)].map(mark)
const count=(list,test)=>list.filter(test).length
function metrics(items,k){
 const a=items.map(t=>t.scores[k])
 const total=key=>a.reduce((s,v)=>s+v[key],0)
 const c=name=>count(a,v=>v.outcome===name)
 return {n:a.length,top:c('top'),in3:c('top')+c('later'),wrong:c('wrong'),miss:c('miss'),silent:c('silent'),over:c('over'),
   found:total('hits'),extra:total('extras'),allWanted:count(items,t=>t.kind!=='none'&&t.scores[k].hits===t.want.length)}
}
function summary(list){
 const by=kind=>Object.fromEntries(modes.map(k=>[k,metrics(list.filter(x=>x.kind===kind),k)]))
 return {exact:by('exact'),part:by('part'),none:by('none'),
  titleTaken:count(list,r=>r.route==='title'),
  first:Object.fromEntries(modes.map(k=>[k,count(list,r=>['top','silent'].includes(r.scores[k].outcome))])),
  studioAdvantage:list.filter(x=>x.scores.studio.outcome==='top'&&x.scores.new.outcome!=='top').map(x=>x.ref),
  misses:list.filter(x=>!['top','silent'].includes(x.scores.new.outcome)||x.scores.new.extras).map(x=>x.ref)}
}
const output={dev:summary(both.filter(x=>x.ref[0]==='D')),reserved:summary(both.filter(x=>x.ref[0]==='R')),
 transfer:{total:known.size,first:count(snap.prior.registry,x=>x.found[0]===x.code),in3:count(snap.prior.registry,x=>x.found.includes(x.code)),
  live:count(snap.prior.registry,x=>x.before===x.code),betterInStudio:snap.prior.registry.filter(x=>x.before===x.code&&x.found[0]!==x.code).map(x=>x.code)}}
const evidence=both.map(x=>[x.ref,x.kind,x.text,x.want.join('|'),x.route,...modes.map(k=>x.options[k].join('|')),x.scores.new.outcome,x.scores.new.extras].join('\t'))
if(process.argv[2]==='--record'){
 save('results.json',{output,evidence})
}
if(process.argv[2]!=='--lock'){
 assert.deepEqual(load('results.json'),{output,evidence})
 console.log(JSON.stringify(output,null,2))
 for(const x of both.filter(t=>t.ref[0]==='R'&&output.reserved.misses.includes(t.ref)))console.log(x.ref,x.text,x.want,x.options)
}
