import {createCipheriv,createDecipheriv,createHmac,hkdfSync,randomBytes} from 'node:crypto'
import {existsSync} from 'node:fs'
import {spawnSync,spawn} from 'node:child_process'
import {join} from 'node:path'
import {must,digest,valid,safeDir,read,write} from './paths.mjs'
export const mac=(key,payload)=>createHmac('sha256',key).update(JSON.stringify(payload)).digest('hex')
export const derive=(key,salt,usage)=>Buffer.from(hkdfSync('sha256',key,Buffer.from(salt,'hex'),Buffer.from('11i/'+usage),32))
export function localProtection(op,bytes,salt){
  must(['Protect','Unprotect'].includes(op)&&Buffer.isBuffer(bytes)&&valid(salt),'local parameters')
  const cmd="$ErrorActionPreference='Stop';$b=[IO.MemoryStream]::new();[Console]::OpenStandardInput().CopyTo($b);"+
    "$q=[Security.Cryptography.ProtectedData]::"+op+"($b.ToArray(),[Convert]::FromHexString('"+salt+"'),[Security.Cryptography.DataProtectionScope]::CurrentUser);"+
    "[Console]::OpenStandardOutput().Write($q,0,$q.Length)"
  const x=spawnSync('pwsh.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',cmd],
    {windowsHide:true,input:bytes,timeout:20000,maxBuffer:3000000})
  must(x.status===0&&x.stdout?.length,'local protection')
  return x.stdout
}
export async function exclusive(tag,fn){
  must(valid(tag),'exclusive key')
  const script="$ErrorActionPreference='Stop';$m=[Threading.Mutex]::new($false,'Local\\Created11I"+tag+"');"+
    "try{$ok=$m.WaitOne(0)}catch [Threading.AbandonedMutexException]{$ok=$true};if(!$ok){exit 7};"+
    "try{[Console]::WriteLine('open');[Console]::Out.Flush();[void][Console]::In.ReadLine()}finally{$m.ReleaseMutex();$m.Dispose()}"
  const c=spawn('pwsh.exe',['-NonInteractive','-NoLogo','-NoProfile','-Command',script],
    {windowsHide:true,stdio:['pipe','pipe','ignore']})
  c.stdin.on('error',()=>{})
  const closed=new Promise(resolve=>{c.once('exit',()=>resolve(false));c.once('error',()=>resolve(false))})
  let timer
  try{
    const ready=await Promise.race([closed,new Promise(r=>c.stdout.once('data',b=>r(b.toString().trim()==='open'))),
      new Promise(r=>{timer=setTimeout(()=>r(false),15000)})])
    must(ready,'session busy')
    const check=()=>must(c.exitCode===null&&!c.killed,'session interrupted')
    check()
    const v=await fn(check)
    check()
    return v
  }finally{clearTimeout(timer);c.stdin.end();await closed}
}

export function journal(folder,key,scope,guard=()=>{}){
  must(valid(scope)&&key.length===32,'journal scope')
  safeDir(folder)
  function path(token,phase,part){
    must(valid(token)&&['motion','paint','receipt'].includes(phase)&&['claim','result'].includes(part),'journal name')
    return join(folder,mac(key,[token,phase,part])+'.bin')
  }
  function entry(token,phase,part,put){
    const name=path(token,phase,part),aad=Buffer.from(JSON.stringify(['11i',scope,token,phase,part]))
    if(put!==undefined){
      guard()
      const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv)
      c.setAAD(aad)
      const body=Buffer.concat([c.update(JSON.stringify(put)),c.final()])
      write(name,Buffer.concat([iv,c.getAuthTag(),body]))
    }
    if(!existsSync(name))return null
    const bytes=read(name),d=createDecipheriv('aes-256-gcm',key,bytes.subarray(0,12))
    d.setAAD(aad);d.setAuthTag(bytes.subarray(12,28))
    const raw=Buffer.concat([d.update(bytes.subarray(28)),d.final()])
    try{return JSON.parse(raw)}finally{raw.fill(0)}
  }
  return {
    start(token,phase,binding){
      guard()
      const old=entry(token,phase,'claim'),stored=entry(token,phase,'result')
      if(old){
        must(old.binding===binding&&(!stored||stored.binding===binding),'changed claim')
        return stored?{state:'done',value:stored.value}:{state:'interrupted'}
      }
      must(!stored,'orphan result')
      entry(token,phase,'claim',{binding})
      return {state:'fresh'}
    },
    finish(token,phase,binding,value){
      must(entry(token,phase,'claim')?.binding===binding,'missing claim')
      const check=entry(token,phase,'result',{binding,value})
      must(check.binding===binding&&digest(check.value)===digest(value),'unverified result')
      return check.value
    }
  }
}
