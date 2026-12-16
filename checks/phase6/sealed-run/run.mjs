import {existsSync,mkdirSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {here,state,root,owned} from './paths.mjs'
import {admit,template} from './admission.mjs'
import {receipt} from './pins.mjs'
import {conduct} from './ledger.mjs'
const print=x=>console.log(JSON.stringify(x,null,2))
async function main(){
  assert.equal(process.argv[1],fileURLToPath(import.meta.url))
  assert.ok(!process.env.NODE_OPTIONS&&!process.env.NODE_PATH&&process.execArgv.every(x=>x==='--no-warnings'))
  assert.equal(realpathSync(here),here)
  const [op,path,expected,...other]=process.argv.slice(2)
  assert.equal(other.length,0)
  if(['pins','template'].includes(op)){
    assert.equal(path,undefined)
    const pins=receipt()
    return print(op==='pins'?pins:template(pins))
  }
  assert.ok(['verify','assess','resume','report'].includes(op)&&path&&expected)
  assert.equal(root,realpathSync(join(here,'../../..')))
  process.chdir(here)
  const pkg=admit(path,expected)
  if(op==='verify')return print({verified:true,binding:pkg.binding,files:Object.keys(pkg.sources).length,dispatched:0})
  if(op==='assess')mkdirSync(state,{recursive:false})
  else assert.ok(existsSync(state))
  owned(state)
  process.chdir(state)
  const {sealDigest,reportDigest,result}=await conduct(pkg,op)
  print({phase:'closed',groups:result.groups,firstSlots:result.firstSlots,sealDigest,reportDigest})
}
// Nothing from a malformed envelope, private record or production exception is written to stderr.
try{await main()}catch(e){
  console.error(e.message==='busy'?'Y_BUSY':e.message==='transport-stop'?'Y_TRANSPORT_STOP':'Y_REFUSED_OR_INTERRUPTED')
  process.exitCode=1
}
