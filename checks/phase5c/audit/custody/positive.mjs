// Only invented mechanical inputs. No real combinations and no credentials.
import {engine} from './adapter.mjs'
import {graph,openRestricted,supported} from '../commons/isolate.mjs'
import {writeFileSync} from 'node:fs'
import {must} from '../bridge/plan.mjs'
const h=await engine()
const {fixture,count}=await import('../commons/rehearse.mjs')
const files=graph(),before=h.inventory().key
const kinds=['merge','settle','logic','story','idle','pulse','drive','jump','fly','quest']
const client=openRestricted(files)
const start=performance.now(),elapsed=()=>Math.round(performance.now()-start)
const rows=[]
let bootMs
try{
  must(await client.ready(),'cannot run synthetic worker')
  bootMs=elapsed()
  for(const [index,k] of kinds.entries()){
    const row=await client.exercise(fixture(supported.indexOf(k),index%3))
    rows.push({...row,n:index+1})
  }
}finally{await client.close()}
const actionMs=elapsed()-bootMs
h.draw(rows)
const renderMs=elapsed()-bootMs-actionMs
const result={mode:'synthetic-config-only',at:new Date().toISOString(),expected:before,drift:h.inventory().key!==before,
  bootMs,actionMs,renderMs,kinds,stats:count(rows),rowsPainted:rows.filter(r=>!!r.E?.art?.screenWorld&&!r.E.art.screenWorld.error).length,
  humanEvidence:false,sourceCredit:false}
console.log(result)
if(process.argv[2]==='--record')writeFileSync(new URL('positive.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
must(!result.drift&&result.rowsPainted===kinds.length,'synthetic paint unconfirmed')
