// D-local copy of the C adapter to contain temporary files and keep the protocols unchanged.
// Optional encrypted result spool. The key, run label and authorization come from the independent host.
// This module can only address its own supplement result files; it has no question-bank reader.
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,lstatSync,realpathSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {must,digest} from '../bridge/plan.mjs'
const here=dirname(fileURLToPath(import.meta.url))

export function journal({run,build,key}){
  must(/^[a-z0-9-]{1,32}$/.test(run)&&/^[a-f0-9]{64}$/.test(build)&&Buffer.isBuffer(key)&&key.length===32,'ledger credentials')
  let dir=here
  for(const part of ['.private',run]){
    dir=join(dir,part)
    if(!existsSync(dir))mkdirSync(dir)
    must(!lstatSync(dir).isSymbolicLink()&&realpathSync(dir)===resolve(dir),'journal outside supplement')
  }
  const location=(n,k)=>{
    must(Number.isInteger(n)&&n>=1&&n<=1000&&['claim','result'].includes(k),'ledger index')
    return join(dir,n+'.'+k+'.bin')
  }
  const aad=(n,k)=>Buffer.from(JSON.stringify(['supplement-11d',run,build,n,k]))
  function read(n,k){
    const p=location(n,k)
    if(!existsSync(p))return
    must(lstatSync(p).isFile(),'ledger file')
    const b=readFileSync(p)
    const d=createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
    d.setAAD(aad(n,k))
    d.setAuthTag(b.subarray(12,28))
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]))
  }
  function write(n,k,record){
    const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv)
    c.setAAD(aad(n,k))
    const ciphertext=Buffer.concat([c.update(JSON.stringify(record)),c.final()])
    writeFileSync(location(n,k),Buffer.concat([iv,c.getAuthTag(),ciphertext]),{flag:'wx',flush:true})
  }
  return {
    claim(n,ids){
      must(!existsSync(location(n,'result')),'prior output')
      write(n,'claim',{identity:digest(ids),at:new Date().toISOString()})
    },
    find(n){
      const claim=read(n,'claim'),row=read(n,'result')
      must(!row||claim&&row.identity===claim.identity&&row.result?.n===n,'unbound result')
      if(claim)return {identity:claim.identity,result:row?.result}
    },
    record(n,result){
      const claim=read(n,'claim')
      must(claim&&result.n===n,'no claim')
      write(n,'result',{identity:claim.identity,result})
    }
  }
}
