// Entry point for the independent, offline host after authorization. No decryption code, credentials or CLI.
import {readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {graph,openRestricted} from './isolate.mjs'
import {dispatch,scratchLedger} from '../bridge/batch.mjs'
import {must,digest,sha,root,issue} from '../bridge/plan.mjs'
import {journal} from './ledger.mjs'
import {incomplete} from './partial-host.mjs'
import {draw} from './rehearse.mjs'
import {census,describe} from './report.mjs'

const here=new URL('.',import.meta.url)
const check=hash=>typeof hash==='string'&&/^[0-9a-f]{64}$/.test(hash)
export function inventory(){
  const allowed=graph(true)
  const host={}
  const local=readdirSync(here).filter(x=>x.endsWith('.mjs')).sort()
  for(const f of [...local,'../bridge/batch.mjs','../bridge/receivers.mjs','../actions/visual.mjs',
    '../actions/reduce.mjs','../receipts.mjs','../rubric.mjs']){
    const rel=new URL(f,here)
    const path=decodeURIComponent(rel.pathname.slice(root.pathname.length))
    if(!allowed[path])host[path]=sha(readFileSync(rel))
  }
  const doc={version:1,node:process.version,allowed,host}
  return {doc,key:digest(doc)}
}
export function authorizeFrame({commitments,frame,expected,protocols}){
  must(check(expected)&&check(protocols)&&check(frame)&&Array.isArray(commitments)&&commitments.length===1000&&
    Array.from(commitments).every(check)&&new Set(commitments).size===1000&&digest(commitments)===frame,'frame commitment')
  return Object.freeze({method:'11e-full-order',size:1000,frame,expected,protocols})
}
async function run({read,raw,painted,open,render,guard,stamp,concurrency}){
  const rows=await dispatch({size:1000,concurrency,read,ledger:raw,open,timeoutMs:30000})
  guard()
  for(let i=0;i<1000;i+=10){
    const fresh=[]
    for(const row of rows.slice(i,i+10)){
      const old=await painted.find(row.n)
      if(old){
        if(old.identity)must(old.identity===digest(row),'raw capture changed')
        if(old.result){
          must(old.result.n===row.n,'different render ordinal')
          rows[row.n-1]=old.result
        }else{
          row.issues.push(issue('paint','interrupted_without_retry'))
          stamp(row)
        }
      }else{
        await painted.claim(row.n,row)
        fresh.push(row)
      }
    }
    if(fresh.length){
      render(fresh)
      for(const r of fresh){
        stamp(r)
        await painted.record(r.n,r)
      }
    }
  }
  guard()
  return rows
}

// Never retain earlier requests in a production module singleton. Each new request has a new process.
export function lane(open){
  let client
  return {
    async runOnce(ids){
      must(!client,'concurrent production lane')
      client=open()
      try{return await client.runOnce(ids)}
      finally{await client?.close();client=null}
    },
    async close(){await client?.close();client=null}
  }
}

export async function capture({expected,frame,protocols,commitments,permit,verifyRow,read,storeEvidence,
  key,concurrency=3}={}){
  // 'protocols' is the external custodian's digest of the unchanged prior registrations and release scope.
  must([permit,read,verifyRow,storeEvidence].every(fn=>typeof fn==='function'),'independent host required')
  const scope=authorizeFrame({expected,frame,protocols,commitments})
  const ordered=Object.freeze(commitments.slice())
  must(await permit(scope)===true,'no release')
  const guard=()=>{
    const m=inventory()
    must(m.key===expected,'candidate or methods changed')
    return m.doc.allowed
  }
  const files=guard()
  must(Buffer.isBuffer(key)&&key.length===32,'separate evidence key required')
  const build=digest(scope)
  const raw=journal({run:'raw-'+frame.slice(0,28),build,key})
  const painted=journal({run:'art-'+frame.slice(0,28),build,key})
  const identities=new Map()
  async function verified(n){
    const ids=structuredClone(await read(n))
    must(Array.isArray(ids)&&ids.length===3&&new Set(ids).size===3&&Array.from(ids).every(v=>typeof v==='string'&&v.length>0),
      'invalid private row')
    must(await verifyRow(n,ids.slice(),ordered[n-1],scope)===true,'row commitment mismatch')
    identities.set(n,digest(ids))
    return ids
  }
  const spawn=()=>openRestricted(files,{live:true})
  const open=()=>lane(spawn)
  const pilot=spawn()
  try{must(await pilot.ready(),'missing candidate interfaces')}finally{await pilot.close()}
  guard()
  const rows=await run({read:verified,raw,painted,open,concurrency,guard,render:rs=>{incomplete(rs);draw(rs)},stamp(r){
    r.binding={ordered:identities.get(r.n),request:ordered[r.n-1],build:expected}
    r.disposition=describe(r)
  }})
  for(const row of rows){
    must(row.binding?.build===expected&&row.binding?.request===ordered[row.n-1]&&
      row.binding?.ordered===identities.get(row.n),'evidence binding changed')
  }
  const report=census(rows)
  // Only the host gets evidence. A failed external store resumes from the encrypted output without replay.
  for(const r of rows)await storeEvidence(r.n,r,scope)
  return report
}

export async function dryRun(){
  // No question objects and no candidate. This exercises ordering, interrupted lanes and paint claims.
  const raw=scratchLedger(),painted=scratchLedger()
  raw.claim(23);painted.claim(812)
  let calls=0,paint=0
  const options={raw,painted,read:()=>null,concurrency:4,guard(){},stamp(r){r.disposition=describe(r)},
    render(rs){paint+=rs.length},
    open:async()=>({async runOnce(x){
      must(x===null,'nonempty slot')
      if(++calls===119)throw Error('interrupted synthetic slot')
      return {issues:[issue('synthetic','empty')]}
    },async close(){}})}
  const first=await run(options)
  const result=census(first)
  const next=await run(options)
  must(calls===999&&paint===999&&next.every((r,i)=>r.n===i+1)&&result.all===1000,'resume reissued work')
  return {alreadyClaimed:1,issued:calls,painted:paint,ordered:next.length,unscored:result.sourceReviewPending,flags:result.flags}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const cmd=process.argv[2]??'inventory'
  must(['inventory','--code-list','--empty'].includes(cmd),'dry commands only')
  if(cmd==='--empty')console.log(await dryRun())
  else{
    const {doc,key}=inventory()
    console.log({diagnosticOnly:true,allowed:Object.keys(doc.allowed).length,host:Object.keys(doc.host).length,key})
    if(cmd==='--code-list')writeFileSync(new URL('code-list-e.json',here),
      JSON.stringify({diagnosticOnly:true,at:new Date().toISOString(),key,doc},null,2)+'\n',{flag:'wx'})
  }
}
