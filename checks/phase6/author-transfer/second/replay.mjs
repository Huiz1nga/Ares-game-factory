import assert from 'node:assert/strict'
import {writeFileSync,existsSync} from 'node:fs'
import {file,digest,json,stringify,ae,hashes,cases,first,snapshot,compareChoice,same} from './pack.mjs'
const plan='../../../../production/authoring/plan.mjs'
const version=digest(plan)
const original=await import('../cases.mjs')
assert.deepEqual(original.cases,cases)
assert.deepEqual(original.fixture,ae.fixture)
assert.deepEqual(original.start.recipe,ae.start.recipe)
assert.deepEqual(original.start.config,ae.start.config)
const ag={scope:ae.scope,fixture:original.fixture,start:ae.start,scene:[]}
const held=[]
function call(c,answers){
 const report=original.inspect(c,answers?structuredClone(answers):undefined)
 // Capture the same public fields as before. Additionally check the original
 // references (AE did not persist this field) and cross-call mutation.
 const out=structuredClone(snapshot(report))
 held.push({report,out,refs:structuredClone(report.original),id:c.id})
 return out
}
const originalIds=[]
for(const c of cases){
 const initial=call(c),attempt=first(initial)
 const before=held.at(-1).refs
 const consequence=attempt.answers?call(c,attempt.answers):null
 if(c.edit!=='无')originalIds.push({id:c.id,before,after:consequence?held.at(-1).refs:null})
 ag.scene.push({id:c.id,initial,attempt,consequence})
}
// The same AE first step may cease to exist or point to different words.
// Never submit a stale key. Matched steps have already been exercised above.
const choice=ag.scene.map((r,i)=>[r.id,compareChoice(ae.scene[i],r)])
const sideEffects=held.filter(x=>!same(snapshot(x.report),x.out)||!same(x.report.original,x.refs)).map(x=>x.id)
assert.deepEqual(original.start.recipe,ae.start.recipe)
assert.deepEqual(original.start.config,ae.start.config)
assert.equal(digest(plan),version,'入口在本次调用中更新，需另跑一次')
assert.equal(digest('../observations.json'),hashes['observations.json'])
export const data=JSON.parse(JSON.stringify({ag,choice,originalIds,sideEffects,calls:held.length}))
const saved='observation.json',date='time.json'
if(import.meta.main&&process.argv.includes('--record')){
 assert.ok(!existsSync(file(saved))&&!existsSync(file(date)))
 writeFileSync(file(saved),stringify(data),{flag:'wx'})
 writeFileSync(file(date),stringify({time:new Date().toISOString(),node:process.version,hashes,plan:version,
  recording:digest(saved)}),{flag:'wx'})
}
const observed=json(saved),clock=json(date)
assert.equal(clock.recording,digest(saved))
const changed=data.ag.scene.filter((r,i)=>!same(observed.ag.scene[i],r)).map(r=>r.id)
if(import.meta.main)console.log({calls:data.calls,planDigest:version,changedSinceAG:changed,oldChoice:choice.filter(([,v])=>!['均无','同首项'].includes(v)),sideEffects})
if(import.meta.main&&(!same(data,observed)||version!==clock.plan))process.exitCode=1

