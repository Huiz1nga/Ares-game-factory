// Preserve the original *options'* citations separately from the ranker's
// independent witnesses. Never save screenshots or store text.
import {readJson,save,frozen,live} from './frame.mjs'
import {get,sha,read} from '../role-match/source.mjs'
import {storeText} from '../role-match/language.mjs'
import assert from 'node:assert/strict'
const lock=process.argv.includes('--lock')
const {plan}=readJson('plan.json')
const rows=frozen()
if(lock){
 const {profiles}=await import('../../fusion/weave/catalog.mjs')
 assert.equal(sha(await live()),readJson('freeze.json').binding)
 assert.equal(sha(read('../../fusion/weave/catalog.mjs')),readJson('freeze.json').catalog)
 const frozenCitations=plan.map(([n,key,keys])=>{
   const {r}=rows.find(x=>x.key===key)
   const source=profiles.find(p=>p.id===r.id)
   return [n,key,r.url,...keys.map(k=>{
     const {store:s,rule,archive}=source.available[0].find(v=>v.key===k)
     return [rule,s?[s.lang||s.locale||'english',s.digest,s.evidence.map(z=>[z.code,z.at,z.size])]:null,
       archive?[archive.field,archive.at,archive.size]:null]
   })]
 })
 save('trail.json',JSON.stringify(frozenCitations,null,2))
}
const trail=readJson('trail.json')
assert.equal(trail.length,plan.length)
let verified=0
for(const [n,key,url,...sides] of trail){
 const {r}=rows.find(x=>x.key===key)
 assert.equal(plan[n-1][1],key)
 assert.equal(url,r.url??null)
 const hints=[]
 for(const [rule,ref] of sides){
   if(!ref){hints.push(rule);continue}
   const [field,digest,spans]=ref
   const p=get(r,field)
   assert.equal(digest,p.digest)
   const t=storeText(p)
   for(const [,at,size] of spans)assert.ok(at>=0&&size>0&&at+size<=t.length)
   verified++
   const [,at]=spans[0]
   hints.push(t.slice(Math.max(0,at-21),at+32).replace(/\s+/g,' '))
 }
 if(process.argv.includes('--view'))console.log(n,hints.join(' | '))
}
console.log({verified})
