// Six frozen distributions and a separately enumerated combinatorial estimate.
// Stop here if legacy exports cannot round-trip. No substitute can repair a missing row.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {matrix,spec,read,save} from './draw.mjs'
import {profiles,readRecipe} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {blind,opts,measure,distribution,digest} from '../../phase5/common.mjs'
import {factory,trace,apply} from '../../phase5c/playback.mjs'
import {rehearsal} from '../../../studio/forge/decision-lab/session.mjs'
import {plan} from '../../../studio/forge/all.mjs'
import {choicesFor} from '../../../studio/highlights/portable/choice/index.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'

const registration=JSON.parse(readFileSync(new URL('./intent.json',import.meta.url)))
const old=read('before.json'),original=blind()
assert.equal(digest(old),registration.prior)
assert.equal(digest(spec.triples),registration.draw)
assert.deepEqual(original.rows.map(x=>x.ids),old.fixed.rows.map(x=>x.ids))
assert.deepEqual(read('../round18/census.json').rows.map(x=>x.ids),old.residual.rows.map(x=>x.ids))
assert.deepEqual(spec.triples,old.rotated.rows.map(x=>x.ids))
const capacity={},ids=profiles.map(p=>p.id).sort(),kit=batonKit()
const filters={
  any:(_r,x)=>!!x,grounded:(_r,x)=>x?.proof?.decision==='pass'&&x.mode!=='custom',
  scoped:(r,x,i)=>filters.grounded(r,x)&&(i!==0||['part','core'].includes(decisionScope(r,x).kind)),
  core:(r,x,i)=>filters.grounded(r,x)&&(i!==0||decisionScope(r,x).kind==='core')
}
const part=({ids,select,scope,ready,supported,core,config,save,part})=>({ids,select,scope,ready,supported,core,config,save,part})
const sets=Object.fromEntries(Object.entries(filters).map(([key,test])=>{
  const roles=[0,1,2].map(i=>new Set(profiles.filter(r=>test(r,r.available[i][0],i)).map(r=>r.id)))
  capacity[key]=measure(ids,roles)
  return [key,roles]
}))
const aliases={ready:'any',supported:'grounded',part:'scoped',core:'core'}
const report={humanEvidence:false,internal:true,synthetic:true,registration:digest(registration),options:opts,prior:digest(old),
  cohortHashes:{fixed:spec.fixed,...spec.history,rotated:spec.order},capacity,matrices:{},
  method:'Registered rows, single default, no reordering, no retries. A run means a deterministic win, reset and replay with a losing idle control. Scope remains a source audit. Capacity is arithmetic, not a play count. No external sample or human endorsement.'}
const memo=new Map()
async function trial(c){
  const hash=digest(c)
  if(memo.has(hash))return memo.get(hash)
  const t=await trace(c),make=await factory(c)
  const end=apply(make(c),t.runs),idle=apply(make(c),t.runs,()=>0)
  const frames=end.ticksExecuted
  delete end.ticksExecuted
  const won=t.reset&&t.status==='won'&&t.score===c.target&&idle.status!=='won'&&frames===t.frame&&digest(end)===t.end
  const {fork,data,goals}=choicesFor(c)
  const turn=fork.pick(make,c,kit,data)
  if(turn){
    assert(turn.impact.changed.length)
    const original=turn.at().snapshot()
    const start=make(c)
    if(turn.point){
      const opened=kit.open(make,c,turn.point)
      assert.equal(digest(opened.scene.snapshot()),digest(original))
    }
    for(const i of [0,1]){
      const scene=fork.roll(turn.at(),turn.tape[1+i])
      assert.equal(digest(scene.snapshot()),digest(turn.pair[i]))
    }
    assert.equal(digest(original),digest(turn.at().snapshot()))
    if(!turn.point)assert.equal(digest(start.snapshot()),digest(original))
  }
  const issued=goals.list({create:make,c,kit,fork,turn,point:null,extra:data.extra}).map(g=>g.key)
  const result={won,frames,invite:issued.length>0,issued,route:digest(t.runs),idle:idle.status,preview:!!turn,
    ...(turn?{head:turn.point?.end||null,decision:digest(turn.tape),observed:turn.impact.changed}:{}),
    ...(!won?{fault:{status:t.status,frame:t.frame,reset:t.reset,repeat:digest(end)===t.end}}:{})}
  memo.set(hash,result)
  return result
}
const totals=(rows,fields)=>Object.fromEntries(fields.map(k=>[k,rows.filter(q=>q[k]).length]))
for(const kind of ['fixed','residual','r19','r20','r21','rotated']){
 const prior=old[kind],next=matrix(prior.rows.map(x=>x.ids)),rows=[],legacy=[],problems=[]
 for(const [n,r]of next.rows.entries()){
   const previous=prior.rows[n]
   if(previous.ready){
     let same=false
     try{same=digest(readRecipe(previous.save).config)===previous.config}catch{}
     legacy.push(same)
     if(!same)problems.push([n,'previous export'])
   }
   for(const [key,attr]of Object.entries(aliases))assert.equal(r[key],r.ids.every((id,i)=>sets[attr][i].has(id)))
   const project=plan(r.ids,opts),lab=rehearsal(project)?.snapshot()
   const entry={n:n+1,...part(r),editor:lab?.preview?.status==='ready'&&lab.preview.ids.every((a,i)=>a===r.ids[i]),shift:previous.config!==r.config}
   if(r.ready){
     const c=readRecipe(r.save).config
     assert.equal(digest(c),r.config)
     const proof=await trial(c)
     Object.assign(entry,proof)
     if(!proof.won)problems.push([n,'did not win'])
   }
   rows.push(entry)
 }
 const delta=Object.fromEntries(Object.keys(aliases).map(key=>[key,{
   gained:rows.filter((q,i)=>q[key]&&!prior.rows[i][key]).map(r=>r.n),
   lost:rows.filter((q,i)=>!q[key]&&prior.rows[i][key]).map(r=>r.n)
 }]))
 const group=Object.fromEntries(['ready','supported','part','core'].map(k=>{
   const xs=rows.filter(r=>r[k])
   const winning=xs.filter(r=>r.won),rule=distribution(winning.map(t=>t.select[0][0]))
   return [k,{count:xs.length,won:winning.length,preview:xs.filter(r=>r.preview).length,invite:xs.filter(r=>r.invite).length,peak:rule.top[0]||null,distinct:rule.unique,repeats:rule.repeats,pairPercent:rule.pairPercent}]
 }))
 const stats=totals(rows,['ready','won','supported','part','core','preview','invite','editor','shift'])
 const result={prior:prior.scores,stats,group,delta,previous:{total:legacy.length,kept:legacy.filter(Boolean).length},problems,rows}
 report.matrices[kind]=result
 console.log(kind,stats,group.ready.peak,'saved',result.previous,'failures',problems.length)
 if(problems.length)console.log(problems.slice(0,5))
}
report.unique=memo.size
report.integrity=Object.values(report.matrices).every(m=>m.problems.length===0)
console.log('checks',report.integrity,report.unique,digest(report))
const key='matrices.json'
if(process.argv.includes('--record'))save(key,report)
else if(!process.argv.includes('--current'))assert.equal(digest(read(key)),digest(report))
assert(report.integrity)
