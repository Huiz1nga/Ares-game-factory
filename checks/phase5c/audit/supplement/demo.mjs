// Deterministic engineering controls only. No input parser, title triples, planning, catalogue or sealed frame.
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {loadOne,must,sha,root} from '../bridge/plan.mjs'
import {assess,shell} from './run.mjs'
import {kinds} from './witness.mjs'
import {preflight,deferred} from './later.mjs'
import {paintRows} from './paint.mjs'
export async function demo(visual=true){
  const api=await shell(),sources=api.files.slice(),rows=[],jobs=[]
  const start=performance.now()
  for(const [i,engine] of [...kinds,...Object.keys(deferred)].entries()){
    const {rel,api:module,hash,error}=await loadOne('production/forge/'+engine+'/index.mjs')
    sources.push({rel,hash,error})
    for(const [j,pattern] of ['sweep','switch','pulse'].entries()){
      const c={engine,pattern,seed:42,target:5,difficulty:'normal',feel:['flow','snap','weight'][j],
        world:['alpine','ink','neon','dusk'][(i+j)%4],look:['paper','tech','clean'][j],
        tempo:['think','quick','strike','relaxed','watch','steady'][(i+j)%6]}
      const create=module?.createScene
      const evidence=!create?{status:'pending',issues:[{stage:'load',code:error??'missing'}]}:
        kinds.includes(engine)?assess(api,create,c):preflight(api,create,c)
      rows.push({c,evidence})
      if(evidence.artInput)jobs.push({plan:{config:c,eligible:true},issues:evidence.issues,
        runtime:hash,artInput:evidence.artInput,evidence})
    }
  }
  const ms=Math.round(performance.now()-start)
  let colourOnly
  if(visual){
    // A separate non-catalogue light probe. Do not count it as an additional action sample.
    const ref=jobs[0]
    const light=ref&&{plan:{eligible:true,config:{...ref.plan.config,look:'spectrum',
      grade:['#12263b','#98532d','#f8be98',55,45,32,25]}},artInput:ref.artInput,runtime:ref.runtime,issues:[]}
    paintRows(light?[...jobs,light]:jobs,10)
    if(light)colourOnly=light
    for(const j of jobs)j.evidence.art=j.art
  }
  const drift=sources.filter(x=>x.hash&&sha(readFileSync(new URL(x.rel,root)))!==x.hash).map(x=>x.rel)
  const count=fn=>rows.filter(({evidence:e})=>fn(e)).length
  return {mode:'synthetic-only-draft',at:new Date().toISOString(),node:process.version,sources,drift,colourOnly,
    total:rows.length,observed:count(e=>e.status==='observed'),deferred:count(e=>e.status==='deferred'),
    transaction:count(e=>e.transaction),geometry:count(e=>e.art?.screenWorld?.geometryEffect),
    look:count(e=>e.art?.lookOnly?.geometryEffect),issues:count(e=>e.issues.length),
    elapsed:{probes:ms,all:Math.round(performance.now()-start)},rows}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  must(process.argv.length===2||process.argv.length===3&&process.argv[2]==='--record','usage')
  const result=await demo()
  const {rows,sources,colourOnly,...summary}=result
  console.log(summary,'separate-light',colourOnly?.art?.rgb)
  for(const {c,evidence:e} of rows)console.log(c.engine,c.pattern,e.status,e.screen?.frames??'-',e.issues)
  if(process.argv[2]){
    must(!result.drift.length,'changed during capture')
    writeFileSync(new URL('synthetic-d.json',import.meta.url),JSON.stringify(result)+'\n',{flag:'wx'})
  }
}
