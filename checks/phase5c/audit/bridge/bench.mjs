import {Worker} from 'node:worker_threads'
import {writeFileSync} from 'node:fs'
import {dispatch,scratchLedger} from './batch.mjs'
import {fakeIds} from './synthetic.mjs'
import {loadPublic,must,digest} from './plan.mjs'
import {manifest} from './freeze.mjs'

function open(){
  const w=new Worker(new URL('synthetic.mjs',import.meta.url))
  let failed=null,resolve,reject
  w.on('error',e=>{failed=e;reject?.(e)})
  w.on('message',m=>resolve(m))
  return {
    runOnce(ids){return new Promise((yes,no)=>{
      resolve=yes;reject=no
      if(failed)no(failed)
      else w.postMessage(ids)
    })},
    close:()=>w.terminate()
  }
}
const mode=process.argv[2]??'check'
must(['capture','check','short'].includes(mode),'mode')
const api=await loadPublic()
must(api.mountPlayer&&api.decorate&&api.tempoRate,'runtime not ready')
const before=manifest(),workers=4,size=mode==='short'?12:1000
const start=performance.now(),startedUTC=new Date().toISOString()
const rows=await dispatch({size,concurrency:workers,read:fakeIds,ledger:scratchLedger(),open})
const seconds=(performance.now()-start)/1000
const after=manifest(),count=fn=>rows.filter(fn).length
const sources=Object.keys(before).filter(p=>before[p]!==after[p])
const stats={synthetic:true,questions:'generated mock offers; no application plan or real IDs',
  stages:'actual runtime keyboard, decoration wrapper, A/B simulation; no pixels, receipts or offline export',
  size,workers,seconds,startedUTC,totalUniqueInputs:new Set(rows.map(r=>digest(fakeIds(r.n)))).size,
  measured:count(r=>r.result),aborted:count(r=>r.issues.some(v=>v.stage==='worker')),perStage:{},
  before:digest(before),after:digest(after),changed:sources}
for(const r of rows)for(const v of r.issues)stats.perStage[v.stage]=(stats.perStage[v.stage]??0)+1
console.log(JSON.stringify(stats))
if(mode==='capture')writeFileSync(new URL('bench-1000.json',import.meta.url),JSON.stringify({stats,before,rows})+'\n',{flag:'wx'})
must(rows.length===size&&!stats.aborted,'inspect batch errors')

