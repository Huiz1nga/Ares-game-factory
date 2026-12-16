import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

export const url=f=>new URL('./'+f,import.meta.url)
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
export const fixed=JSON.parse(readFileSync(url('fixed.json'),'utf8'))
for(const [f,h] of Object.entries(fixed.digests))assert.equal(sha(readFileSync(url(f))),h,'需求或判据发生变化')
const split=s=>s==='-'?[]:s.split(',')
export const cases=readFileSync(url('requests.psv'),'utf8').trim().split(/\r?\n/).slice(1).map((s,i)=>{
 const row=s.split('|')
 assert.equal(row.length,10)
 const [id,group,edit,level,action,world,feel,exclude,why,idea]=row
 assert.equal(Number(id),i+1)
 return {id,group,edit,level,action:split(action),world,feel,exclude:split(exclude),why,idea}
})
assert.equal(cases.length,fixed.count)
assert.equal(new Set(cases.map(c=>c.idea)).size,60)
assert.ok(cases.filter(c=>c.edit!=='无').length>=12)
assert.ok(cases.filter(c=>['借物','借景'].includes(c.group)).length>=12)
const {inspectIdea}=await import('../../../production/authoring/plan.mjs')
const {profiles,offer}=await import('../../../studio/forge/all.mjs')
const refs=[]
for(let slot=0;slot<3;slot++){
 const row=profiles.find(p=>!refs.includes(p.id)&&offer(p,slot)?.proof?.decision==='pass')
 refs.push(row.id)
}
// Predeclared synthetic state only. No follow-up answers or generated artifacts.
export const fixture={version:1,references:refs,manual:{action:'jump.sweep',world:'dusk',feel:'weight'},
 settings:{seed:2837,target:7,difficulty:'hard'}}
export const start=inspectIdea(fixture).report
assert.equal(start.status,'review')
assert.deepEqual(start.recipe.ids,refs)
assert.deepEqual(start.recipe.options.picks,['~jump.sweep','~dusk.base','~weight.standard'])
export function inputOf(c){
 const out={version:1,idea:c.idea}
 if(c.edit!=='无'){
   out.base=structuredClone(start.recipe)
   out.locked=['玩法','画面','手感'].map(name=>name!==c.edit)
 }
 return out
}
export function inspect(c,answers){
 const req=inputOf(c)
 if(answers)req.answers=answers
 const original=JSON.stringify(req)
 let report
 try {report=inspectIdea(req).report}
 catch(error){report={status:'error',error:error.message}}
 assert.equal(JSON.stringify(req),original)
 return report
}
