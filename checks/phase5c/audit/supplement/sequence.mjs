// An authorization-bound API, not a CLI. Neither the private reader, token nor any row is provided here.
import {Worker} from 'node:worker_threads'
import {readdirSync,readFileSync} from 'node:fs'
import {manifest,methods} from '../bridge/freeze.mjs'
import {dispatch,scratchLedger} from '../bridge/batch.mjs'
import {digest,sha,must,issue} from '../bridge/plan.mjs'
import {disposition} from './candidate.mjs'
import {paintRows} from './paint.mjs'
import {journal} from './ledger.mjs'

export function fingerprint(){
  const files=readdirSync(new URL('.',import.meta.url)).filter(p=>p.endsWith('.mjs')).sort()
  const supplement=Object.fromEntries(files.map(p=>[p,sha(readFileSync(new URL(p,import.meta.url)))]))
  const candidate=manifest()
  must(!Object.values(candidate).includes('missing'),'incomplete candidate')
  const doc={node:process.version,candidate,methods:methods(),supplement}
  return {key:digest(doc),doc}
}
async function openWorker(){
  // No arguments, no ordinal, no key, no host environment forwarded. Thread isolation is not an OS sandbox.
  const w=new Worker(new URL('worker.mjs',import.meta.url),{env:{},execArgv:[]})
  let pending,dead
  function terminate(e){dead=e;pending?.reject(e);pending=null}
  w.on('error',()=>terminate(Error('worker crash')))
  w.on('exit',()=>terminate(Error('worker exit')))
  w.on('message',m=>{
    const current=pending;pending=null
    if(m.error)current?.reject(Error(m.error))
    else current?.resolve(m.value)
  })
  const send=payload=>new Promise((resolve,reject)=>{
    must(!pending&&!dead,'worker not available')
    pending={resolve,reject}
    w.postMessage(payload)
  })
  return {ready:()=>send({prepare:true}),runOnce:ids=>send({ids}),close:()=>w.terminate()}
}
function render(rows){
  const tasks=[]
  for(const r of rows){
    const d=r.D
    if(r.artInput&&r.plan?.eligible)tasks.push(r)
    const artInput=d?.artInput??d?.preview?.artInput
    if(artInput&&d.bound&&r.runtime)tasks.push({plan:{config:d.config,eligible:true},issues:d.issues,runtime:r.runtime,artInput,d})
  }
  paintRows(tasks)
  for(const job of tasks)if(job.d)job.d.art=job.art
  for(const r of rows){
    const d=r.D
    if(d?.status==='observed'&&!d.art)d.issues.push(issue('paint','no_paired_geometry'))
    r.disposition=disposition(r)
  }
}
export function overview(rows){
  const counts={A:{},B:{},D:{},plan:{},reasons:{},source:{},consent:{}}
  const inc=(obj,key)=>obj[key]=(obj[key]??0)+1
  for(const r of rows){
    const v=disposition(r)
    for(const k of ['A','B','D','plan','source','consent'])inc(counts[k],v[k])
    for(const p of v.issues)inc(counts.reasons,[p.stage,p.code,p.slot??''].join('/'))
  }
  return {count:rows.length,counts,credit:'not_scored'}
}
export async function captureSequence({expected,run,frame,key,authorize,read,storeEvidence,concurrency=4,open=openWorker}={}){
  must(typeof authorize==='function'&&typeof read==='function'&&typeof storeEvidence==='function','independent host required')
  must(/^[a-f0-9]{64}$/.test(expected)&&/^[a-f0-9]{64}$/.test(frame),'external commitments required')
  const scope=Object.freeze({expected,run,frame,size:1000,method:'11d-separate'})
  must(await authorize(scope)===true,'authorization missing')
  const guard=()=>must(fingerprint().key===expected,'build or method drift')
  guard()
  const ledger=journal({run,build:digest(scope),key})
  const painted=journal({run:'art-'+digest(scope).slice(0,28),build:digest(['paint',scope]),key})
  const probe=await open()
  let timer
  try{
    const ok=await Promise.race([probe.ready(),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('preflight deadline')),30000)
    })])
    must(ok===true,'production interface unavailable')
  }finally{clearTimeout(timer);await probe.close()}
  guard()
  const rows=await dispatch({size:1000,concurrency,read,ledger,open,timeoutMs:30000})
  guard()
  await pages(rows,storeEvidence,scope,painted)
  guard()
  return overview(rows)
}
async function pages(rows,storeEvidence,scope,painted){
  // A claimed but interrupted render stays interrupted, including on a later resume.
  for(let i=0;i<rows.length;i+=12){
    const page=rows.slice(i,i+12),fresh=[]
    for(const row of page){
      const prior=await painted.find(row.n)
      if(!prior){
        await painted.claim(row.n,row)
        fresh.push(row)
      }else{
        if(prior.identity)must(prior.identity===digest(row),'raw evidence drift')
        if(prior.result){
          must(prior.result.n===row.n,'different paint ordinal')
          rows[row.n-1]=prior.result
        }else{
          row.issues.push(issue('paint','orphan_render'))
          row.disposition=disposition(row)
        }
      }
    }
    render(fresh)
    for(const row of fresh)await painted.record(row.n,row)
    for(const row of page)await storeEvidence(row.n,rows[row.n-1],scope)
  }
}

// Only ordinal counts in this dry run. No request objects, catalogue, saved rows or engine code.
export async function dryRun(){
  const ledger=scratchLedger(),stored=[],t0=performance.now()
  let calls=0
  ledger.claim(17)
  const args={size:1000,concurrency:4,ledger,read:()=>null,open:async()=>({
    async runOnce(value){
      must(value===null,'nonempty slot')
      calls++
      if(calls===100)throw Error('synthetic interruption')
      return {issues:[issue('synthetic','empty_slot')]}
    },
    async close(){}
  })}
  const rows=await dispatch(args)
  const painted=scratchLedger()
  await pages(rows,n=>{stored.push(n)},null,painted)
  const resume=await dispatch(args)
  must(stored.length===1000&&stored.every((n,i)=>n===i+1)&&calls===999&&resume.length===1000,'ordinal drift')
  return {...overview(rows),calls,stored:stored.length,resumed:resume.length,ms:Math.round(performance.now()-t0)}
}
