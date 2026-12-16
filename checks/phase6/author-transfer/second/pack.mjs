import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'

export const file=f=>new URL(f,import.meta.url)
export const read=f=>readFileSync(file(f),'utf8')
export const json=f=>JSON.parse(read(f))
export const digest=f=>createHash('sha256').update(readFileSync(file(f))).digest('hex')
export const stringify=v=>JSON.stringify(v,null,2)+'\n'
export const same=isDeepStrictEqual
export const slots=['玩法','画面','手感']
export const ae=json('../observations.json')
export const marker=json('../time.json')
export const hashes=Object.fromEntries(['requests.psv','definition.md','fixed.json','observations.json','time.json','cases.mjs','observe.mjs','notes.psv','summary.json'].map(f=>[f,digest('../'+f)]))
assert.deepEqual(marker.requirements,json('../fixed.json').digests)
for(const [f,h] of Object.entries(marker.requirements))assert.equal(hashes[f],h)
assert.equal(marker.observations,hashes['observations.json'])
assert.equal(marker.observations,'eca7d64a2ea6f1e1465c87cf91539b951d01c4fec135a01db149bbce91ae0ca7')
assert.equal(hashes['requests.psv'],'26dcb16ed14102443fa07b4604e0283e000861268d5865e289481bb99b2e043f')
assert.equal(hashes['definition.md'],'1c148a7fcc2cd48cf0396a3b9703380da0db96d266c274df2af6a771759f933c')
const split=s=>s==='-'?[]:s.split(',')
export const cases=read('../requests.psv').trim().split(/\r?\n/).slice(1).map((row,i)=>{
 const [id,group,edit,level,action,world,feel,exclude,why,idea]=row.split('|')
 assert.equal(ae.scene[i].id,id)
 return {id,group,edit,level,action:split(action),world,feel,exclude:split(exclude),why,idea}
})
assert.equal(cases.length,60)
assert.equal(ae.scene.length,60)
export function snapshot(report){
 const {status,question,explanation,options,focus,locked,changed,protected:preserved,keep,avoid,
   withdrawn,parked,defaults,limits,decision,confirm,recipe,config,error}=report
 return {status,question,explanation,options,focus,locked,changed,preserved,keep,avoid,
   withdrawn,parked,defaults,limits,decision,confirm,recipe,config,error}
}
// Identical to the AE decision rule. Forbid a second answer or a hidden fallback.
export function first(raw){
 if(raw.focus?.length&&raw.options?.length)return {kind:'ambiguous',answers:null}
 const main=raw.status==='clarify'
 if(raw.focus?.length&&Number.isInteger(raw.focus[0]?.key))return {kind:main?'focus':'optional-focus',answers:{focus:raw.focus[0].key}}
 if(raw.options?.length&&raw.options[0]?.code)return {kind:main?'action':'optional-action',answers:{code:raw.options[0].code}}
 return {kind:'none',answers:null}
}
export const token=r=>r.attempt.answers?.code??(r.initial.focus??[]).find(o=>o.key===r.attempt.answers?.focus)?.text??null
for(const r of ae.scene)assert.deepEqual(first(r.initial),r.attempt)
export function compareChoice(old,now){
 const then=token(old),current=token(now)
 const sameKind=!!old.attempt.answers?.code===!!now.attempt.answers?.code
 if(then===null)return current===null?'均无':'新增'
 if(then===current&&sameKind)return old.attempt.kind===now.attempt.kind?'同首项':'入口改变'
 const remains=old.attempt.answers.code?
   now.initial.options?.some(o=>o.code===then):now.initial.focus?.some(o=>o.text===then)
 if(remains)return '原项后移'
 if(current===null)return '原项消失'
 return '重列首项'
}

