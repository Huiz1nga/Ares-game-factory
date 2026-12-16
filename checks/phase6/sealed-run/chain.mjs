import {createHmac,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {sha,canon} from './common.mjs'
import assert from 'node:assert/strict'
export const powershell=join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe')
function dpapi(input,fn){
  const script="Add-Type -AssemblyName System.Security;[Convert]::ToBase64String([Security.Cryptography.ProtectedData]::"+
    fn+"([Convert]::FromBase64String([Console]::In.ReadToEnd()),$null,'CurrentUser'))"
  const r=spawnSync(powershell,['-NoProfile','-NoLogo','-NonInteractive','-Command',script],{
    input:input.toString('base64'),timeout:20000,encoding:'utf8',windowsHide:true,maxBuffer:4096})
  assert.ok(r.status===0&&!r.stderr&&r.stdout.trim())
  return Buffer.from(r.stdout.trim(),'base64')
}
export function initializeKey(){
  const key=randomBytes(32)
  const protectedKey=dpapi(key,'Protect').toString('base64')
  assert.ok(unlock(protectedKey).equals(key))
  return {protectedKey,key}
}
export function unlock(protectedKey){
  const key=dpapi(Buffer.from(protectedKey,'base64'),'Unprotect')
  assert.equal(key.length,32)
  return key
}
export function seal(data,key,tag){
  const nonce=randomBytes(12)
  const cipher=createCipheriv('aes-256-gcm',key,nonce)
  cipher.setAAD(Buffer.from(tag))
  return Buffer.concat([nonce,cipher.update(JSON.stringify(data)),cipher.final(),cipher.getAuthTag()])
}
export function unseal(buf,key,tag){
  const decipher=createDecipheriv('aes-256-gcm',key,buf.subarray(0,12))
  decipher.setAAD(Buffer.from(tag))
  decipher.setAuthTag(buf.subarray(-16))
  return JSON.parse(Buffer.concat([decipher.update(buf.subarray(12,-16)),decipher.final()]))
}
const hmac=(key,s)=>createHmac('sha256',Buffer.from(key,'hex')).update(s).digest()
export function advance(tail,pool,chain){
  assert.ok(/^[a-f0-9]{64}$/.test(tail)&&pool.length>=3&&pool.length<=65535)
  const active=pool.slice(),trio=[]
  let index=0
  for(let i=0;i<3;i++){
    const n=active.length,ceiling=Math.floor(2**32/n)*n
    let u
    do{u=hmac(tail,'J/selection/'+index++).readUInt32BE()}while(u>=ceiling)
    const j=u%n
    trio.push(active[j]);active[j]=active.at(-1);active.pop()
  }
  return {trio,tail:hmac(tail,'J/next').toString('hex'),chain:sha(chain+'\n'+canon(trio))}
}
export function commitment(seed,pool,count,tag){
  assert.equal(new Set(pool).size,pool.length)
  const prefix=sha('J/sequence/v1/'+tag)
  let tail=seed,chain=prefix
  for(let i=0;i<count;i++)({tail,chain}=advance(tail,pool,chain))
  return {prefix,sequence:chain,source:sha('J/seed/'+tag+'/'+seed)}
}
