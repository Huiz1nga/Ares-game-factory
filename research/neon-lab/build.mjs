import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {hash,model} from './normalize.mjs'
import assert from 'node:assert/strict'
import {evidence} from './contrast.mjs'
const at=f=>new URL(f,import.meta.url),read=f=>readFileSync(at(f),'utf8')
const json=f=>JSON.parse(read(f))
const {refs,links,drawHash}=json('snapshot.json'),groups=json('groups.json')
const answers=json('questions.json'),checks=json('actions.json'),guide=json('proposals.json'),referenceChecks=json('reference-checks.json')
assert.equal(Object.keys(checks).length,75)
assert.equal(Object.keys(referenceChecks).length,links.length)
assert.equal(Object.keys(guide).length,15)
const ids=new Set()
assert.deepEqual(groups.flatMap(g=>g.ids).sort((a,b)=>a-b),refs.map(r=>r.n).sort((a,b)=>a-b))
assert.deepEqual(groups.flatMap(g=>g.related).sort(),links.map(g=>g.id).sort())
assert.equal(new Set(links.map(g=>g.id)).size,links.length)
for(const e of links){
  assert(/^[a-f0-9]{40}$/.test(e.commit)&&e.source.startsWith('https://github.com/'+e.repo+'/blob/'+e.commit+'/'))
  assert(referenceChecks[e.id]?.length)
}
const seen=new Set(),suggestions=new Map(),parts=[],receipts=[]
for(const group of groups){
 const r=json('reviews/'+group.id+'.json')
 assert.equal(r.id,group.id)
 assert.deepEqual(r.items.map(o=>o.n).sort((a,b)=>a-b),[...group.ids].sort((a,b)=>a-b))
 assert.equal(r.receipt.permission,'request-review')
 assert.equal(r.receipt.toolCount,0)
 assert.equal(r.receipt.model,model)
 assert.equal(r.receipt.status,'SUCCESS')
 assert.equal(r.receipt.credits,false)
 assert.equal(r.proof,'unverified')
 for(const item of r.items){
  assert(!suggestions.has(item.n)&&group.ids.includes(item.n))
  suggestions.set(item.n,item)
 }
 for(const part of r.parts){
  // Keep raw predictions, especially unverified numeric claims, out of the interactive board.
  const {key}=part
  assert(!ids.has(key)&&key.startsWith(group.id+'/'))
  ids.add(key)
  assert(guide[key]?.length===5&&guide[key].every(s=>typeof s==='string'&&s.trim()))
  const [title,input,state,win,loss]=guide[key]
  parts.push({key,title,input,state,win,loss})
 }
 receipts.push(r.receipt)
}
assert.equal(parts.length,15)
assert.equal(suggestions.size,refs.length)
assert.equal(refs.length,75)
assert.equal(Object.keys(answers).length,75)
const records=refs.map(r=>{
 const raw=suggestions.get(r.n),brief=answers[r.n]
 assert(brief&&brief.length===3&&brief.every(x=>typeof x==='string'&&x.length>0&&x.length<44))
 assert(!seen.has(r.n)&&brief[1]!==brief[2])
 seen.add(r.n)
 const tests=checks[r.n]
 assert(tests?.length===2&&tests[0]!==tests[1]&&tests.every(s=>typeof s==='string'&&s.length>=10&&s.length<=75&&!/[<>]/.test(s)))
 assert(r.ordered.length===3&&new Set(r.ordered.map(v=>v.id)).size===3&&r.ordered[0].id===r.gameplay)
 assert(groups.some(g=>g.id===r.family&&g.ids.includes(r.n)))
 assert(['partial','gap','ask'].includes(raw.fit))
 assert(raw.fit==='gap'?raw.use===null:ids.has(raw.use)&&raw.use.startsWith(r.family+'/'))
 return {...r,question:brief[0],options:brief.slice(1),fit:raw.fit,use:raw.use,tests}
})
const dist=Object.fromEntries(['partial','ask','gap'].map(k=>[k,records.filter(r=>r.fit===k).length]))
const digest=items=>hash(JSON.stringify({drawHash,answers,checks:items,ids:records.map(r=>r.ordered.map(x=>x.id))}))
const key=digest(checks),prior=json('prior.json')
assert.equal(digest({...checks,...prior.previous}),prior.key,'prior version does not match')
assert.notEqual(prior.key,key)
const annotations=links.map(e=>({id:e.id,repo:e.repo,title:e.id==='horizons/echo'?'有限条数的行动回放':e.title,source:e.source,check:referenceChecks[e.id]}))
const content={key,prior,groups,refs:records,links:annotations,parts,examples:evidence()}
const insert=JSON.stringify(content).replaceAll('<','\\u003c')
const doc=read('board.in.html').replace('/*DATA*/',()=>insert).replace('/*CSS*/',()=>read('board.css')).replace('/*JS*/',()=>read('board.js'))
assert(!/https?:\/\/127\.|[a-z]:[\\/]+Users[\\/]|<script.*?src=|<iframe|\bfetch\(/i.test(doc),'unexpected external dependency')
const result={key,source:'internal-known-100',drawHash,groups:groups.length,reviewed:records.length,proposedComponents:parts.length,distribution:dist,links:links.length,optionChecks:Object.keys(checks).length*2,comparisons:evidence().length,priorShortPass:records.filter(r=>r.priorPrimary).length,humanSamples:0,upgradedSupport:0,receipts}
writeFileSync(at('index.html'),doc)
writeFileSync(at('summary.json'),JSON.stringify(result,null,2)+'\n')
if(process.argv.includes('--deliver')){
const out=at('../../output/交付/玩法追问评审/')
mkdirSync(out,{recursive:true})
writeFileSync(new URL('造场-75组玩法追问.html',out),doc)
writeFileSync(new URL('反例与对照.json',out),JSON.stringify(evidence(),null,2))
}
console.log({reviewed:records.length,groups:groups.length,proposedComponents:parts.length,distribution:dist,links:links.length,bytes:Buffer.byteLength(doc),sha256:hash(doc)})
