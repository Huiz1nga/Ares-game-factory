// Synthetic mechanical parameters only. No production catalogue or title identifiers.
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {digest,must} from '../bridge/plan.mjs'
import {graph,openRestricted,supported} from './isolate.mjs'
import {paintRows} from './paint.mjs'

export function draw(rows){
  const jobs=[]
  for(const r of rows){
    const c=r.E?.layered?.config??r.D?.config
    if(!r.D?.bound&&!r.E?.layered||!r.runtime||!c||!supported.includes(c.engine))continue
    const e=r.E
    // Old stages only see their own inputs. Reuse an exact rendering when the display tape is identical.
    const seen=new Map()
    for(const [owner,artInput] of [[r,r.artInput],[r.D,r.D.artInput??r.D.preview?.artInput],[e,e?.artInput]]){
      if(!artInput||owner===r&&!r.plan?.eligible)continue
      const k=digest(artInput)
      if(!seen.has(k)){
        const item={plan:{config:c,eligible:true},artInput,runtime:r.runtime,issues:[],owners:[]}
        jobs.push(item);seen.set(k,item)
      }
      seen.get(k).owners.push(owner)
    }
  }
  paintRows(jobs,10)
  for(const j of jobs)for(const owner of j.owners){owner.art=j.art;owner.issues.push(...j.issues)}
}

export function count(rows){
  const qty=fn=>rows.filter(fn).length
  return {n:rows.length,triggered:qty(r=>r.E?.triggered),observed:qty(r=>r.E?.status==='observed'),matched:qty(r=>r.E?.controlSupported),
    pairedWorld:qty(r=>r.E?.art?.screenWorld?.geometryEffect),causalAndArt:qty(r=>r.E?.controlSupported&&r.E?.art?.screenWorld?.geometryEffect),
    rawMovement:qty(r=>r.A==='mechanical_replay'),rawAction:qty(r=>r.B==='mechanical_replay'),
    Daction:qty(r=>r.D?.status==='observed'),Ddeferred:qty(r=>r.D?.status==='deferred'),overCap:qty(r=>r.E?.overOriginalCap)}
}

export function fixture(i,j){
  return {engine:supported[i],pattern:['sweep','switch','pulse'][j],feel:['flow','snap','weight'][j],
    world:['ink','alpine','dusk','neon'][(i+j)%4],tempo:['steady','watch','quick','relaxed','strike','think'][(i+j)%6]}
}
export async function rehearse(visual=true){
  const files=graph(),start=performance.now()
  const rows=[],client=openRestricted(files)
  let queue
  try{
    must(await client.ready(),'process unavailable')
    queue=await client.queue()
    for(let i=0;i<supported.length;i++)for(let j=0;j<3;j++){
      const r=await client.exercise(fixture(i,j))
      rows.push({...r,n:rows.length+1})
    }
  }finally{await client.close()}
  const actionsMs=Math.round(performance.now()-start)
  if(visual)draw(rows)
  const now=graph()
  const drift=Object.keys({...files,...now}).filter(k=>files[k]!==now[k])
  const stats=count(rows),perEngine=Object.fromEntries(supported.map((k,i)=>[k,count(rows.slice(i*3,i*3+3))]))
  return {at:new Date().toISOString(),node:process.version,fixtureOnly:true,credit:'not_scored',files,drift,actionsMs,
    totalMs:Math.round(performance.now()-start),stats,perEngine,queue,rows}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const mode=process.argv[2]??'measure'
  must(['measure','--record','--motions'].includes(mode),'demo usage')
  const result=await rehearse(mode!=='--motions')
  const {rows:queue,...q}=result.queue
  console.log({stats:result.stats,q,drift:result.drift,actions:result.actionsMs,all:result.totalMs})
  for(const r of result.rows)if(!r.E?.controlSupported)console.log(r.D.config?.engine,r.D.config?.pattern,
    r.E?.first?.status,r.E?.first?.score,[...r.issues,...r.D.issues,...r.E.issues].map(i=>i.code).join(' '))
  if(mode==='--record'){
    writeFileSync(new URL(result.drift.length?'quarantine-e.json':'rehearsal-e.json',import.meta.url),JSON.stringify(result)+'\n',{flag:'wx'})
    must(!result.drift.length,'source changed during collection')
  }
}
