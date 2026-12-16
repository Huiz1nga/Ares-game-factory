import {writeFileSync} from 'node:fs'
import {loadPublic,must,digest,issue,clean} from './plan.mjs'
import {publicExercises,engines} from './public.mjs'
import {one,summary,runProbe} from './join.mjs'
import {manifest} from './freeze.mjs'
import {diagnose} from './drift.mjs'
import {paintRows} from './paint.mjs'
import {loadOne} from './plan.mjs'
const cmd=process.argv[2]??'check'
must(['check','capture','logic'].includes(cmd),'mode')
const before=manifest(),startedUTC=new Date().toISOString(),start=performance.now()
const api=await loadPublic()
const rows=[]
const exercises=publicExercises(api)
for(const [i,q] of exercises.entries()){
  const r=await one(i+1,q.ids,api)
  r.publicRequest=q
  if(r.plan?.eligible&&r.screen){
    const engine=r.plan.config.engine
    try{
      const mod=await loadOne('production/forge/'+engine+'/index.mjs')
      // Diagnostic contrast: a one-display-frame tap, never a replacement for the recorded main answer.
      const alt=runProbe({issues:[]},api,mod.api.createScene,r.plan.config,{sampled:false,full:false})
      r.oneFrame={status:alt.screen?.status,score:alt.screen?.score,frames:alt.screen?.frames,steps:alt.screen?.steps}
    }catch(e){r.issues.push(issue('single_frame',clean(e)))}
  }
  try{r.diagnostic=await diagnose(api,r)}catch(e){r.issues.push(issue('diagnostic',clean(e)))}
  rows.push(r)
}
const logicMs=performance.now()-start
if(cmd!=='logic')paintRows(rows)
const renderMs=performance.now()-start-logicMs
const after=manifest()
const stats={...summary(rows),logicMs,renderMs,
  openFixtures:true,sourceCredit:false,missing:api.missing,
  notAvailableInDefaultOffers:engines.filter(e=>!exercises.some(q=>q.engine===e)),
  drift:[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>before[k]!==after[k]),
  before:digest(before),after:digest(after)}
console.log(JSON.stringify(stats))
for(const r of rows)console.log(r.n,r.publicRequest.engine,r.screen?.score??'-',r.oneFrame?.score??'-',r.screen?.zero??'-',r.screen?.multi??'-',
  r.art?.lockedWorld?.geometryEffect??'-',r.art?.screenWorld?.geometryEffect??'-',r.art?.lookOnly?.geometryEffect??'-',
  r.issues.map(e=>e.stage+'.'+e.code).join(','))
if(cmd==='capture')writeFileSync(new URL('open-cases.json',import.meta.url),JSON.stringify({startedUTC,before,stats,rows})+'\n',{flag:'wx'})
if(api.missing.length||stats.drift.length||!rows.length||rows.some(r=>r.issues.some(e=>e.stage==='adapter'||e.stage==='shell'||e.code==='independent_tick_mismatch')))process.exitCode=1
