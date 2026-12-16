// Custodian only. The default and 'prepare' are public diagnostics, never a release.
// 'assess' is an operator action after explicit instruction, with the independently retained digest.
import {fileURLToPath} from 'node:url'
import {record,snapshot,match,savedExpectation,directory} from './expect.mjs'
import {valid} from './packet.mjs'
import {must} from '../bridge/plan.mjs'

export function command(args){
  if(args.length===0||args.length===1&&args[0]==='prepare')return {mode:'prepare'}
  must(args.length===2&&args[0]==='assess'&&valid(args[1]),'invalid custody command')
  return {mode:'assess',expected:args[1]}
}

let stage='command'
async function main(){
  const request=command(process.argv.slice(2))
  if(request.mode==='prepare'){
    stage='public-inventory'
    console.log(JSON.stringify(record(await snapshot()),null,2))
    return
  }
  stage='external-expectation'
  const expected=request.expected
  const saved=savedExpectation(expected)
  const current=await snapshot()
  match(saved,current,expected)
  const {collect,exclusive,loadMaterial}=await import('./session.mjs')
  const {regular}=await import('./metadata.mjs')
  const {meta}=current.metadata
  stage='session'
  await exclusive(meta.registration,async check=>{
    const path=directory('.private')
    directory('.scratch')
    const verifyEnvironment=async()=>{
      stage='environment'
      match(saved,await snapshot(),expected)
      check()
      stage='reservation'
    }
    const load=()=>{
      stage='registered-material'
      // The only live reader. No filename or file content comes from a request, the CLI or the candidate.
      const material=loadMaterial(meta,name=>{
        check()
        if(name==='historical.json')return regular(new URL('../historical.json',import.meta.url))
        if(name==='pool.json')return regular(new URL('../pool.json',import.meta.url))
        if(name==='cipher')return regular(new URL('../.vault/first.dpapi',import.meta.url))
        throw Error('unknown material')
      })
      stage='integrity-and-capture'
      return material
    }
    const {result}=await collect({current,approval:expected,path,check,mode:'authorized',verifyEnvironment,load,
      progress:(action,n)=>{stage=action==='archive'?'archive':'capture'
        if(n%250===0)console.log(JSON.stringify({stage,processed:n}))}})
    // Keep even aggregate diagnostic counts in the custodian's private store pending separate review.
    console.log(JSON.stringify({mode:'unscored',expected,inventoryKey:current.doc.inventory.key,
      received:result.received,archive:result.archive,sourceReceipts:result.sourceReceipts,humanEvidence:false}))
  })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const fail=()=>{
    console.error(JSON.stringify({stopped:true,stage,action:'保持隔离，核对原版本与承诺。禁止重抽或改号。'}))
    process.exitCode=1
  }
  const stop=()=>{fail();process.exit(1)}
  process.on('unhandledRejection',stop)
  process.setUncaughtExceptionCaptureCallback(stop)
  main().catch(fail)
}
