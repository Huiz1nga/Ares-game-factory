// One synthetic parameter set per mechanism, no catalogue search or genuine subject input.
import {writeFileSync} from 'node:fs'
import {engine} from './adapter.mjs'
import {must} from '../bridge/plan.mjs'
import {graph,openRestricted,supported} from '../commons/isolate.mjs'
const host=await engine(),start=performance.now()
const {fixture,count}=await import('../commons/rehearse.mjs')
const expected=host.inventory().key
const client=openRestricted(graph()),rows=[]
const tick=()=>Math.round(performance.now()-start)
const bytes=r=>Buffer.byteLength(JSON.stringify(r))
let bootMs
try{
  must(await client.ready(),'unavailable')
  bootMs=tick()
  for(let i=0;i<supported.length;i++){
    const r=await client.exercise(fixture(i,i%3))
    rows.push({...r,n:i+1})
  }
}finally{await client.close()}
const actionMs=tick()-bootMs
const raw=rows.map(bytes)
const startPaint=tick()
for(let i=0;i<rows.length;i+=10)host.draw(rows.slice(i,i+10))
const renderMs=tick()-startPaint,painted=rows.map(bytes)
const total=xs=>xs.reduce((n,v)=>n+v,0)
const unconfirmed=rows.flatMap((r,i)=>r.E?.controlSupported&&r.E?.art?.screenWorld?.geometryEffect?[]:
  [{mechanism:supported[i],gates:Object.keys(r.E?.gates??{}).filter(k=>!r.E.gates[k]),geometry:r.E?.art?.screenWorld?.geometryEffect??null}])
const result={fictionalConfigurationsOnly:true,at:new Date().toISOString(),expected,drift:expected!==host.inventory().key,
  bootMs,actionMs,renderMs,stats:count(rows),unconfirmed,artMeasured:rows.filter(r=>r.E?.art?.screenWorld&&!r.E.art.screenWorld.error).length,
  maxRawBytes:Math.max(...raw),meanRawBytes:Math.round(total(raw)/rows.length),maxPaintedBytes:Math.max(...painted),
  meanPaintedBytes:Math.round(total(painted)/rows.length),sourceCredit:false,humanEvidence:false}
console.log(JSON.stringify(result))
must(!result.drift,'changed build')
if(process.argv[2]==='--record')writeFileSync(new URL('capacity.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
