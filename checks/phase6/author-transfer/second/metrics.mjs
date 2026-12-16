import assert from 'node:assert/strict'
import {ae,cases,json,same,slots,first,compareChoice,hashes,digest} from './pack.mjs'

// The stage projection below is carried over from AE's report.mjs.
// Verify the whole AE projection against the original summary before comparing.
const {start,fixture}=ae
const actions=r=>r.options.map(o=>o.code)
const akey=c=>c.engine+'.'+c.pattern
const flag=(e,code)=>e.exclude.some(x=>x===code||x===code.split('.')[0])
const checkSlot=(e,r)=>{
 if(e.edit==='无'||!r.config||!r.recipe)return null
 const {ids,options}=r.recipe, base=start.recipe
 const other=slots.filter(k=>k!==e.edit)
 const keys=[['engine','pattern'],['world','look','grade'],['feel','tempo']]
 const changed=slots.filter((k,i)=>options.picks?.[i]!==base.options.picks[i]||
   keys[i].some(x=>r.config[x]!==start.config[x]))
 return {refs:same(ids,base.ids),locked:same(r.locked,other),
   settings:Object.entries(fixture.settings).every(([k,v])=>r.config[k]===v&&options[k]===v),
   otherKept:other.every(k=>!changed.includes(k)),changed}
}
// Compare only declared observable fields. A matching code cannot establish the user's whole idea.
function readStage(e,r){
 const c=r.config
 const out={id:e.id,status:r.status,kind:e.attempt.kind,configured:!!c,
   flaggedOptions:actions(r).filter(a=>flag(e,a)),limits:r.limits.map(l=>l.id),
   slot:checkSlot(e,r),avoid:r.avoid.length>0,items:r.options.length+r.focus.length,
   offered:actions(r),confirm:r.confirm}
 if(!c)return out
 const a=akey(c),restore=start.config
 const action=e.action[0]==='?'?'待定却已指定':e.action[0]==='='?(a===akey(restore)?'沿用':'被改动'):
   e.action.length>1?'仅一项':e.level==='类别'?'仅大类':e.action.includes(a)?'对应':'偏离'
 const field=(key,expect)=>{
   if(expect==='-')return '未指定'
   if(expect==='?')return '待定却已指定'
   if(expect==='=')return c[key]===restore[key]?'沿用':'被改动'
   const match=expect==='mono'?c.world===restore.world&&c.look==='mono':c[key]===expect
   return match?'对应':'偏离'
 }
 return {...out,action,world:field('world',e.world),feel:field('feel',e.feel),
   flagged:[a,c.world,c.feel].filter(code=>flag(e,code))}
}
const ids=rows=>rows.map(r=>r.id)
const list=(rows,predicate)=>ids(rows.filter(predicate))
function groupBy(rows,field){
 const out={}
 for(const row of rows)if(row[field]!==undefined)(out[row[field]]??=[]).push(row.id)
 return out
}
function summarize(rows){
 const edits=rows.filter(r=>r.slot)
 return {total:rows.length,status:groupBy(rows,'status'),
  configs:list(rows,r=>r.configured),action:groupBy(rows,'action'),world:groupBy(rows,'world'),feel:groupBy(rows,'feel'),
  withAvoid:list(rows,r=>r.avoid),
  emptyClarify:list(rows,r=>r.status==='clarify'&&!r.items),
  configFlags:rows.filter(r=>r.flagged?.length).map(({id,flagged})=>[id,...flagged]),
  optionFlags:rows.filter(r=>r.flaggedOptions.length).map(({id,flaggedOptions})=>[id,...flaggedOptions]),
  limits:rows.filter(r=>r.limits.length).map(({id,limits})=>[id,...limits]),
  edits:edits.map(({id,slot})=>({id,...slot})),
  noChange:list(edits,r=>!r.slot.changed.length),
  notKept:list(edits,r=>!r.slot.refs||!r.slot.otherKept||!r.slot.settings||!r.slot.locked)}
}

export const saved=json('observation.json')
export const clock=json('time.json')
assert.equal(clock.recording,digest('observation.json'))
assert.deepEqual(clock.hashes,hashes)

const expected=x=>['沿用','对应','未指定'].includes(x)
const fieldsOK=x=>!!x?.configured&&expected(x.action)&&expected(x.world)&&expected(x.feel)
const lockedChange=r=>(r?.locked??[]).find(k=>r.question?.includes('怎么改'+k))
function reviewRow(c,row){
 const {initial:a,attempt,consequence:b}=row
 assert.deepEqual(first(a),attempt)
 assert.equal(!!b,!!attempt.answers)
 assert.equal(c.id,row.id)
 const e={...c,...row}
 const raw=readStage(e,a),after=b&&readStage(e,b),last=after||raw
 const stages=[raw,after].filter(Boolean)
 const slot=last.slot
 const retain=slot?slot.refs&&slot.settings&&slot.locked&&slot.otherKept:null
 const target=slot&&c.feel!=='?'?fieldsOK(last)&&same(slot.changed,[c.edit]):null
 const flaggedCodes=stages.flatMap(t=>t.flagged??[])
 const flaggedOptions=stages.flatMap(t=>t.flaggedOptions)
 const noChoice=raw.status==='clarify'&&!raw.items
 const open=[a,b].filter(Boolean)
 const lostLimits=b?raw.limits.filter(l=>!after.limits.includes(l)):[]
 const parked=b?.parked||[]
 const unchanged=!!b&&same(a,b)
 const delta=b?.config&&attempt.answers?.code?akey(b.config)===attempt.answers.code:null
 const lockedQuestion=lockedChange(a)||lockedChange(b)||null
 const asked=a.status==='clarify'&&!!a.question&&!a.config
 const keepContext=c.edit==='无'?null:open.every(v=>same(v.locked,slots.filter(k=>k!==c.edit)))
 const lostAvoid=b?a.avoid.filter(t=>!b.avoid.includes(t)):[]
 const uncertain=['冲突','未定','二选','歧义','类别'].includes(c.level)
 return {...e,raw,after,last,retain,target,flaggedCodes,flaggedOptions,noChoice,unchanged,delta,lockedQuestion,
   asked,uncertain,keepContext,lostAvoid,lostLimits,parked,fieldsOK:fieldsOK(last)}
}
export function measure(pack){
 assert.equal(pack.scene.length,cases.length)
 assert.deepEqual(pack.start,start)
 assert.deepEqual(pack.fixture,fixture)
 const rows=pack.scene.map((r,i)=>reviewRow(cases[i],r))
 const stages={initial:rows.map(r=>r.raw)}
 for(const kind of new Set(['action','focus','optional-action',...rows.filter(r=>r.after).map(r=>r.attempt.kind)])){
   stages[kind]=rows.filter(r=>r.attempt.kind===kind).map(r=>r.after)
 }
 const counts=Object.fromEntries(Object.entries(stages).map(([k,v])=>[k,summarize(v)]))
 const report={
   stages:counts,
   finalConfig:list(rows,r=>r.last.configured),
   withRecipe:list(rows,r=>!!r.last.slot),retainFail:list(rows,r=>r.retain===false||r.keepContext===false),
   editTarget:list(rows,r=>r.target===true),editMiss:list(rows,r=>r.target===false),
   editUnobserved:list(rows,r=>r.edit!=='无'&&!r.last.slot),
   missesAtConfirmation:list(rows,r=>r.last.configured&&!r.fieldsOK),
   breaches:list(rows,r=>r.flaggedCodes.length),suggestionBreaches:list(rows,r=>r.flaggedOptions.length),
   lockedQuestion:list(rows,r=>r.lockedQuestion),identicalAfterChoice:list(rows,r=>r.unchanged),
   failedSelection:list(rows,r=>r.delta===false),lostAvoid:list(rows,r=>r.lostAvoid.length),
   lostLimits:list(rows,r=>r.lostLimits.length),skippedQuestion:list(rows,r=>r.uncertain&&!r.asked),
   pendingNoChoice:list(rows,r=>r.noChoice),
   followupNoChoice:list(rows,r=>r.after?.status==='clarify'&&!r.after.items),
   configWithoutConfirm:list(rows,r=>[r.raw,r.after].some(t=>t?.configured&&!t.confirm.length)),
   changesByKind:groupBy(rows.map((r,i)=>({id:r.id,change:compareChoice(ae.scene[i],r)})),'change')
 }
 return {rows,report}
}
export const baseline=measure(ae)
assert.deepEqual(baseline.report.stages,json('../summary.json').stages)
export const observed=measure(saved.ag)
assert.equal(saved.calls,observed.rows.length+observed.rows.filter(r=>r.after).length)
assert.deepEqual(saved.choice,observed.rows.map((r,i)=>[r.id,compareChoice(ae.scene[i],r)]))
export function compareSaved(record=saved){
 const current=measure(record.ag)
 const comparisons=current.rows.map((r,i)=>{
   const old=baseline.rows[i]
   const x=old.consequence||old.initial,y=r.consequence||r.initial
   const both=x.recipe&&y.recipe
   const idsChanged=both&&!same(x.recipe.ids,y.recipe.ids)
   const matched=compareChoice(old,r)
   return {id:r.id,matched,sceneSame:same(ae.scene[i],record.ag.scene[i]),
     differentReferences:!!idsChanged,edit:r.edit,configSame:!!both&&same(x.config,y.config)}
 })
 const ids=record.originalIds
 return {before:baseline.report,after:current.report,
   noChange:list(comparisons,r=>r.sceneSame),changed:list(comparisons,r=>!r.sceneSame),
   differentReferences:list(comparisons,r=>r.differentReferences),
   differentEditedReferences:list(comparisons,r=>r.edit!=='无'&&r.differentReferences),
   sourceDriftWithoutConfigChange:list(comparisons,r=>r.differentReferences&&r.configSame),
   originalMissing:current.rows.filter(r=>r.edit!=='无').filter(r=>{
     const trace=ids.find(x=>x.id===r.id)
     return !same(trace?.before,start.recipe.ids)||(!!r.after&&!same(trace?.after,start.recipe.ids))
   }).map(r=>r.id),
   priorObjectMutations:record.sideEffects}
}

