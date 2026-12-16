// Shared by the rehearsal and the one authorized capture. All private data is passed by a caller.
import {spawn} from 'node:child_process'
import {existsSync,writeFileSync} from 'node:fs'
import {digest,must,same} from '../bridge/plan.mjs'
import {hash} from '../draw.mjs'
import {dpapi,unpack,valid} from './packet.mjs'
import {regular} from './metadata.mjs'
import {once} from './expect.mjs'
import {execute} from './flow.mjs'

// Prevent two local hosts from claiming unfinished slots at the same time. Released on pipe EOF or process exit.
export async function exclusive(label,fn){
  must(valid(label),'invalid session')
  const ps="$ErrorActionPreference='Stop';$m=[Threading.Mutex]::new($false,'Local\\ZC11F"+label+"');"+
    "try{$ok=$m.WaitOne(0)}catch [Threading.AbandonedMutexException]{$ok=$true};"+
    "if(!$ok){exit 7};try{[Console]::WriteLine('ready');[Console]::Out.Flush();[void][Console]::In.ReadLine()}finally{$m.ReleaseMutex();$m.Dispose()}"
  const c=spawn('pwsh.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',ps],
    {windowsHide:true,stdio:['pipe','pipe','ignore']})
  c.stdin.on('error',()=>{})
  let held=false
  const exited=new Promise(resolve=>{
    c.once('exit',()=>{held=false;resolve(false)})
    c.once('error',()=>{held=false;resolve(false)})
  })
  let timeout
  try{
    const ready=await Promise.race([exited,new Promise(resolve=>c.stdout.once('data',d=>resolve(d.toString().trim()==='ready'))),
      new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),15000)})])
    must(ready&&c.exitCode===null,'another session active or mutex unavailable')
    held=true
    const check=()=>must(held&&c.exitCode===null,'session lost')
    const v=await fn(check)
    check()
    return v
  }finally{
    clearTimeout(timeout)
    c.stdin.end()
    if(!held)c.kill()
    await exited
  }
}
export function loadMaterial(meta,read){
  // Only these two hashes were deferred in the public registration check. Do not use historical rows.
  const checked=name=>{
    const text=read(name).toString('utf8').replaceAll('\r\n','\n')
    must(hash(text)===meta.files[name],'deferred registration mismatch')
    return text
  }
  checked('historical.json')
  const pool=JSON.parse(checked('pool.json'))
  return {pool,blob:read('cipher')}
}

function archiveSummary(path,data,label){
  if(!existsSync(path)){
    const bytes=Buffer.from(JSON.stringify(data))
    try{writeFileSync(path,dpapi('Protect',bytes,label),{flag:'wx',flush:true})}finally{bytes.fill(0)}
  }
  const verified=dpapi('Unprotect',regular(path),label)
  try{must(same(JSON.parse(verified),data),'changed summary')}finally{verified.fill(0)}
}

// No initial authorization defaults. The files, entropy, row commitments and key stay inside the host.
// A registration can resume only with exactly the previous public expectation, including the F host.
export async function collect({approval,current,path,load,verifyEnvironment,check,progress,mode}){
  const {expectation,doc,metadata,identities}=current
  const {meta,claim,pub,protocols}=metadata
  must(valid(approval)&&approval===expectation&&digest(doc)===approval&&doc.protocols===protocols&&
    valid(doc.inventory.key)&&doc.concurrency===4&&['simulation','authorized'].includes(mode)&&
    (mode==='simulation')===(meta.protocol==='artificial-11f'),'release binding')
  const record={mode,registration:meta.registration,expectation,expected:doc.inventory.key,protocols}
  const scope={expected:doc.inventory.key,protocols:digest(record)}
  const state=new URL('release-'+meta.registration+'.json',path)
  const summary=new URL('aggregate-'+meta.registration+'.bin',path)
  const verify=()=>{
    check()
    must(same(JSON.parse(regular(state)),record),'different session')
  }
  await verifyEnvironment()
  check()
  once(state,record)
  verify()
  const material=load()
  let t
  try{
    t=unpack({meta,claim,pub,...material},scope)
    const grant=t.grant
    const permit=q=>{
      verify()
      return q.method==='11e-full-order'&&q.size===1000&&q.expected===scope.expected&&
        q.protocols===scope.protocols&&q.frame===grant.frame
    }
    const result=await execute(t,permit,{concurrency:doc.concurrency,identityGaps:identities.bad,
      progress:(stage,n)=>{verify();progress?.(stage,n)}})
    verify()
    await verifyEnvironment()
    must(result.received===1000&&result.counts.total===1000&&result.counts.roles===3000&&
      result.counts.missingSources===1000&&!result.humanEvidence,'incomplete sequence')
    archiveSummary(summary,{record,result},scope.protocols)
    return {record,result}
  }finally{t?.close();material.blob.fill(0)}
}
