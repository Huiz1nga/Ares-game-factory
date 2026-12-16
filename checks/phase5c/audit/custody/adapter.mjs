// Load the original E host. Only its two self-relative output directories move to F.
// No source transform, mock solver, question reader, network or alternate validator.
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
import {must} from '../bridge/plan.mjs'
let loaded
async function connect(){
  const e=new URL('../commons/',import.meta.url)
  const map=new Map([['host.mjs','ledger.mjs'],['rehearse.mjs','paint.mjs']].map(([from,to])=>{
    const local=new URL(to,import.meta.url)
    must(readFileSync(local).equals(readFileSync(new URL(to,e))),'different storage adapter')
    return [new URL(from,e).href,{ref:'./'+to,url:local.href}]
  }))
  const used=new Set()
  const h=registerHooks({resolve(name,context,next){
    const path=map.get(context.parentURL)
    if(path&&path.ref===name){
      used.add(name)
      return {url:path.url,shortCircuit:true}
    }
    return next(name,context)
  }})
  try{
    const host=await import('../commons/host.mjs')
    const {draw}=await import('../commons/rehearse.mjs')
    must(used.size===2,'output routing not isolated')
    return {capture:host.capture,inventory:host.inventory,draw}
  }finally{h.deregister()}
}
export const engine=()=>loaded??=connect()

