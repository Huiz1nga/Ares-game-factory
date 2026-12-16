import assert from 'node:assert/strict'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {cases,inspect,fixed,fixture,start,url,sha} from './cases.mjs'

function trace(report){
 const {status,question,explanation,options,focus,locked,changed,protected:preserved,keep,avoid,
   withdrawn,parked,defaults,limits,decision,confirm,recipe,config,error}=report
 return {status,question,explanation,options,focus,locked,changed,preserved,keep,avoid,
   withdrawn,parked,defaults,limits,decision,confirm,recipe,config,error}
}
// One returned value only. Never type an answer, pick a second option,
// accept a missing feature, remove a reference, or make a game.
function branch(raw){
 if(raw.focus?.length&&raw.options?.length)return {kind:'ambiguous',answers:null}
 const main=raw.status==='clarify'
 if(raw.focus?.length&&Number.isInteger(raw.focus[0]?.key))return {kind:main?'focus':'optional-focus',answers:{focus:raw.focus[0].key}}
 if(raw.options?.length&&raw.options[0]?.code)return {kind:main?'action':'optional-action',answers:{code:raw.options[0].code}}
 return {kind:'none',answers:null}
}
const scene=cases.map(c=>{
 const initial=trace(inspect(c)),attempt=branch(initial)
 const consequence=attempt.answers?trace(inspect(c,attempt.answers)):null
 return {id:c.id,initial,attempt,consequence}
})
const observed={scope:'public-inspection-only',fixture,start:{config:start.config,recipe:start.recipe},scene}
const out=JSON.stringify(observed,null,2)+'\n'
const stamp={observedAt:new Date().toISOString(),node:process.version,
  lockedAt:fixed.time,requirements:fixed.digests,
  planDigest:sha(readFileSync(url('../../../production/authoring/plan.mjs'))),observations:sha(out)}
const file=url('observations.json'),marker=url('time.json')
if(process.argv.includes('--record')){
 assert.ok(!existsSync(file)&&!existsSync(marker),'保留已有观察记录')
 assert.ok(new Date(stamp.observedAt)>new Date(fixed.time))
 writeFileSync(file,out,{flag:'wx'})
 writeFileSync(marker,JSON.stringify(stamp,null,2)+'\n',{flag:'wx'})
}
let changed=[]
if(existsSync(file)){
 const previous=JSON.parse(readFileSync(file,'utf8'))
 for(const [i,row] of observed.scene.entries())if(JSON.stringify(row)!==JSON.stringify(previous.scene[i]))changed.push(row.id)
 if(JSON.stringify(previous.start)!==JSON.stringify(observed.start))changed.push('base')
}
console.log(JSON.stringify({...stamp,changed,calls:60+scene.filter(r=>r.attempt.answers).length}))
if(changed.length&&!process.argv.includes('--observe'))process.exitCode=1

