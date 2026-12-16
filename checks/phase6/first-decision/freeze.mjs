import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const here=f=>new URL(f,import.meta.url)
const sha=s=>createHash('sha256').update(s).digest('hex')
const read=f=>readFileSync(here(f))
const engines='drive jump fly traverse survive circuit story workshop tactics deck collect duel pulse stealth quest idle sport merge settle logic dispatch construct expedition deduce aim'.split(' ')
const patterns=['sweep','switch','pulse']
const target=here('group.json')
const path=here('lock.json')
if(process.argv.includes('--freeze')){
 assert.ok(!existsSync(target)&&!existsSync(path))
 const {profiles,plan,compact,readRecipe}=await import('../../../studio/forge/all.mjs')
 let s=130026
 const draw=n=>Math.floor((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296*n)
 const bag=[...profiles]
 for(let i=bag.length-1;i>0;i--){const j=draw(i+1);[bag[i],bag[j]]=[bag[j],bag[i]]}
 let at=0
 const take=(slot,excluded)=>{
   for(let k=0;k<bag.length;k++){
     const p=bag[(at++)%bag.length]
     if(!excluded.includes(p)&&p.available[slot].length)return p
   }
   throw Error('目录没有此槽')
 }
 const make=(engine)=>{
   const a=bag.find(p=>p.available[0][0]?.engine===engine)||bag.find(p=>p.available[0].some(v=>v.engine===engine))||bag[0]
   const b=take(1,[a]),c=take(2,[a,b])
   const ids=[a,b,c].map(p=>p.id)
   const options={difficulty:'normal',target:5,seed:1+draw(9999)}
   const original=a.available[0][0]?.key
   const plans=patterns.map(pattern=>{
     const offer=a.available[0].find(v=>v.engine===engine&&v.pattern===pattern)
     const pick=offer?.key||'~'+engine+'.'+pattern
     const p=plan(ids,{...options,...(pick===original?{}:{picks:[pick,null,null]})})
     assert.equal(p.status,'ready')
     assert.equal(p.config.engine,engine)
     assert.equal(p.config.pattern,pattern)
     const recipe=compact(p)
     assert.deepEqual(readRecipe(recipe).config,p.config)
     return {kind:pick===original?'原序默认':offer?'同款可选':'自定',config:p.config,recipe}
   })
   return {engine,original,ids,titles:[a.title,b.title,c.title],plans}
 }
 const group={catalogue:profiles.length,order:sha(JSON.stringify(profiles.map(p=>p.id))),groups:engines.map(make)}
 writeFileSync(target,JSON.stringify(group,null,2)+'\n',{flag:'wx'})
 writeFileSync(path,JSON.stringify({time:new Date().toISOString(),sha256:Object.fromEntries(['PRIOR.md','freeze.mjs','group.json'].map(f=>[f,sha(read(f))]))},null,2)+'\n',{flag:'wx'})
}
export const locked=JSON.parse(read('lock.json'))
for(const [f,h] of Object.entries(locked.sha256))assert.equal(sha(read(f)),h,'开发组已变化')
export const {groups}=JSON.parse(read('group.json'))
export const plans=groups.flatMap(g=>g.plans.map(p=>({...p,key:g.engine+'.'+p.config.pattern})))
assert.equal(new Set(plans.map(p=>p.key)).size,75)

