import {join,dirname} from 'node:path'
import {readSync,closeSync,openSync,statSync,realpathSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {release} from 'node:os'
import assert from 'node:assert/strict'
import {regular,here} from './paths.mjs'
import {chrome,switches} from './renderer.mjs'
import {powershell} from './chain.mjs'
import {sha,canon} from './common.mjs'
export const methodNames=['run','admission','pins','paths','common','ledger','chain','isolation','planner',
  'paired','score','measure','config','capture','register','inline','renderer','vision','short','feedback','strategies']
export function method(){
  const files=Object.fromEntries(methodNames.map(k=>[k+'.mjs',sha(regular(join(here,k+'.mjs')))]))
  const descriptor={kind:'J-Y-method-1',files}
  return {methodDigest:sha(canon(descriptor)),method:descriptor}
}
function version(){
  const p=spawnSync(powershell,['-NoLogo','-NoProfile','-NonInteractive','-Command',
    '(Get-Item -LiteralPath $env:Y_CHROME).VersionInfo.ProductVersion'],{
    env:{...process.env,Y_CHROME:chrome},windowsHide:true,timeout:20000,encoding:'utf8'})
  assert.ok(p.status===0&&/^\d+\.\d+\.\d+\.\d+$/.test(p.stdout.trim()))
  return p.stdout.trim()
}
function hashFile(path){
  assert.equal(realpathSync(path),path)
  const h=createHash('sha256'),fd=openSync(path,'r'),b=Buffer.alloc(1024*1024)
  try{for(let n;(n=readSync(fd,b,0,b.length,null))>0;)h.update(b.subarray(0,n))}
  finally{closeSync(fd)}
  return h.digest('hex')
}
function binaries(v){
  return {node:process.execPath,chrome,chromeDll:join(dirname(chrome),v,'chrome.dll'),powershell}
}
export function fingerprint(v){
  return canon(Object.values(binaries(v)).map(path=>{
    const st=statSync(path,{bigint:true})
    return [st.ino,st.size,st.mtimeNs].map(String)
  }))
}
export function host(){
  assert.ok(process.platform==='win32'&&Number(process.versions.node.split('.')[0])>=24)
  const v=version(),files=binaries(v),before=fingerprint(v)
  const hashes=Object.fromEntries(Object.entries(files).map(([k,path])=>[k,hashFile(path)]))
  assert.equal(before,fingerprint(v))
  const descriptor={kind:'J-Y-host-1',platform:process.platform,arch:process.arch,os:release(),
    node:process.version,v8:process.versions.v8,sqlite:process.versions.sqlite,chrome:v,hashes,
    switches,screen:[960,540],clockHz:60,shortFrames:270,longFrames:2700}
  return {hostDigest:sha(canon(descriptor)),host:descriptor}
}
export const receipt=()=>({...method(),...host()})
