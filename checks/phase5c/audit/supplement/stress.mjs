// Fixed factorial controls, not a sample of catalogue requests. Single pass, no tuning loop.
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {loadOne,must,sha,root,digest} from '../bridge/plan.mjs'
import {assess,shell} from './run.mjs'
import {kinds} from './witness.mjs'
export async function stress(){
  const api=await shell(),sources=api.files.slice(),rows=[],counts={}
  const start=performance.now()
  for(const engine of kinds){
    const {api:module,rel,hash,error}=await loadOne('production/forge/'+engine+'/index.mjs')
    sources.push({rel,hash,error})
    for(const pattern of ['sweep','switch','pulse'])for(const feel of ['flow','snap','weight'])
    for(const tempo of ['steady','think','watch','strike','quick','relaxed']){
      const c={engine,pattern,feel,tempo,seed:42,difficulty:'normal',target:5,world:'alpine'}
      const a=module?.createScene?assess(api,module.createScene,c):{status:'pending',issues:[{stage:'load',code:error??'missing'}]}
      const trace=a.screen
      const row={engine,pattern,feel,tempo,status:a.status,issues:a.issues,clock:a.tempo,
        awards:trace?.awards,steps:trace?.steps,frames:trace?.frames,score:trace?.score,
        wall:trace&&digest(trace.wall),reset:a.resetReplay,repeat:a.repeat,withinOriginalCap:a.withinOriginalCap,
        controls:Object.fromEntries(Object.entries(a.controls??{}).map(([k,v])=>[k,[v.score,v.changed,v.tickChanges]]))}
      if(a.issues.length)row.detail=a
      rows.push(row)
      for(const {stage,code} of a.issues)counts[stage+'/'+code]=(counts[stage+'/'+code]??0)+1
    }
  }
  return {synthetic:true,world:'alpine',target:5,seed:42,difficulty:'normal',node:process.version,at:new Date().toISOString(),
    drift:sources.filter(x=>x.hash&&sha(readFileSync(new URL(x.rel,root)))!==x.hash).map(x=>x.rel),
    sources,counts,total:rows.length,observed:rows.filter(r=>r.status==='observed').length,withIssues:rows.filter(r=>r.issues.length).length,
    outsideOriginalCap:rows.filter(r=>r.withinOriginalCap===false).length,ms:Math.round(performance.now()-start),rows}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  must(process.argv.length===2||process.argv.length===3&&process.argv[2]==='--record','usage')
  const report=await stress()
  const {rows,sources,...summary}=report
  console.log(summary)
  if(process.argv[2]){
    must(!report.drift.length,'candidate drift')
    writeFileSync(new URL('factorial-d.json',import.meta.url),JSON.stringify(report)+'\n',{flag:'wx'})
  }
}
