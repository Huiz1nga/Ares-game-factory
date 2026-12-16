import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {locked,groups,plans} from './freeze.mjs'
import {build,execute} from './measure.mjs'
import {recipe} from './recipes.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {controlScheme,playableHint} from '../../../studio/forge/runtime.mjs'
import {firstStep} from '../../../studio/forge/controls.mjs'
import {decisionFor} from '../../../studio/forge/decision.mjs'
import {makeDemo} from '../../../studio/forge/lens/index.mjs'
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'
import {decorate} from '../../../studio/forge/finish.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
import {games} from '../../../fusion/weave/components.mjs'
const begin=new Date().toISOString()
const file=f=>new URL(f,import.meta.url)
const digest=x=>createHash('sha256').update(x).digest('hex')
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const project='../../../'
const factory=new Map()
const sources={}
function stamp(f){sources[f]=digest(readFileSync(file(project+f)))}
for(const f of ['app','runtime','all','controls','finish','decision','lens/index'])stamp('studio/forge/'+f+'.mjs')
for(const f of ['production/goals/index.mjs','library/decision-contracts/index.mjs','fusion/weave/components.mjs'])stamp(f)
for(const {engine} of groups){
 const path='production/forge/'+engine+'/index.mjs'
 stamp(path)
 const {createScene}=await import(file(project+path))
 factory.set(engine,decorate(wrapGoal(createScene)))
}
const create=c=>factory.get(c.engine)(c)
const entries=[],transport=[],cross=[],controls=[]
for(const {key,config:c,kind,recipe:saved} of plans){
 const p=readRecipe(saved)
 assert.deepEqual(JSON.parse(JSON.stringify(p.config)),c) // Recipes are JSON. A negative zero in colour grading is serialized as zero.
 const {question,left,right,...timing}=recipe(c,create)
 const {x,y,result:m}=build(c,create,timing)
 const initial=create(c).snapshot()
 const stage={
   opening:initial.hint,keyboard:controlScheme(c)[1],publicStep:firstStep(c)||null,
   title:p.title,screen:p.coverage==='dossier'?null:firstStep(c)||p.boundary||null,
   decision:decisionFor(c),contract:describeMechanism(c),
   finalHints:[playableHint(x.s),playableHint(y.s)]}
 const clip={key,kind,config:c,game:games[c.engine].label,question,left,right,frames:m.frames,
   first:m.first,effect:m.effect,commands:m.commands,valid:m.valid}
 const digestTakes=[x,y].map(z=>digest(z.states.join('\n')))
 entries.push({key,kind,config:c,question,left,right,stage,...m,digestTakes})
 if(m.valid)transport.push(clip)
 // Negative control. This public clip shows controls, not necessarily a decision.
 const d=makeDemo(c)
 const keys=Array.from({length:d.frames},(_,t)=>{
  const o=d.keys(t)
  return ['left','right','up','down','action'].filter(k=>o[k]).map(k=>k[0]).join('')||'.'
 })
 const live=execute(c,create,keys,d.frames+90,true)
 const idle=execute(c,create,[],d.frames+90,true)
 const common=Math.min(live.steps.length,idle.steps.length)-1
 const observed=live.states.at(-1)!==idle.states.at(-1)&&live.steps[common]!==idle.steps[common]
 controls.push({key,guide:d.guide,observed,common,active:JSON.parse(live.steps[common]),idle:JSON.parse(idle.steps[common])})
 for(const {key:other,config:c2} of plans.filter(w=>w.config.engine===c.engine&&w.key!==key)){
   const [u,v]=[x,y].map(z=>execute(c2,create,z.keys,z.keys.length,true))
   const sameInitial=x.steps[0]===u.steps[0]
   const equalTrace=equal(u.states,x.states)&&equal(v.states,y.states)
   const endSame=[u,v].every((w,i)=>w.states.at(-1)===[x,y][i].states.at(-1))
   cross.push({key,other,sameInitial,equalTrace,endSame,final:[u,v].map(t=>JSON.parse(t.states.at(-1)))})
 }
}
const pairs=cross.filter(r=>r.key<r.other).map(a=>{
  const b=cross.find(t=>t.key===a.other&&t.other===a.key)
  return [a.key,a.other,a.sameInitial&&a.equalTrace&&b.equalTrace,a.endSame&&b.endSame]
})
const max=(a,key)=>Math.max(...a.map(v=>v[key]))
const done=entries.filter(x=>x.valid)
const stats={variants:entries.length,origin:Object.fromEntries(Object.entries(Object.groupBy(entries,x=>x.kind)).map(([k,v])=>[k,v.length])),
  verified:done.length,unverified:entries.filter(x=>!x.valid).map(x=>x.key),
  maxFirstFrame:max(done,'first'),maxStableFrame:max(done,'effect'),maxEnd:max(entries,'frames'),
  medianEnd:done.map(v=>v.frames).sort((a,b)=>a-b)[Math.floor(done.length/2)],
  unchangedScore:done.filter(x=>x.end[0].score===x.end[1].score).length,
  unchangedScoreAndHint:done.filter(x=>x.end[0].score===x.end[1].score&&x.stage.finalHints[0]===x.stage.finalHints[1]).length,
  matchingTrace:pairs.filter(a=>a[2]).map(a=>a.slice(0,2)),matchingEnd:pairs.filter(a=>a[3]).map(a=>a.slice(0,2)),
  passiveControl:controls.filter(c=>!c.observed).length,publicStep:entries.filter(x=>x.stage.publicStep).length}
for(const [path,sha] of Object.entries(sources))assert.equal(digest(readFileSync(file(project+path))),sha,'运行中组件变化，请保留旧记录')
const result={locked,sources,stats,entries,controls,cross}
const out='// Generated from recorded public inputs, 60 screen frames per second.\nexport const tapes='+JSON.stringify(transport,null,1)+'\n'
if(process.argv.includes('--new')){
 writeFileSync(file('observations.json'),JSON.stringify({begin,end:new Date().toISOString(),...result},null,2)+'\n',{flag:'wx'})
 writeFileSync(file('takes.mjs'),out,{flag:'wx'})
}else{
 const {begin:t,end:u,...old}=JSON.parse(readFileSync(file('observations.json')))
 const changed=Object.keys(sources).filter(f=>old.sources[f]!==sources[f])
 if(changed.length)console.log('源码指纹变化，原记录不写回。',changed)
 const checks=['locked','stats','entries','controls','cross'].map(k=>[k,equal(old[k],result[k])])
 console.log('逐项核对',checks)
 assert.ok(checks.every(([,same])=>same),'输入或实测变化，旧记录不覆盖')
 assert.equal(digest(readFileSync(file('takes.mjs'))),digest(out))
}
console.log(stats)

