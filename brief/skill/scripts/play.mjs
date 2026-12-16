// A single-browser queue for hosts sharing a GPU. Only lock files we create are released.
import fs from 'node:fs'
import os from 'node:os'
import {randomUUID} from 'node:crypto'
import path from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'
import {build} from './craft.mjs'
import {capture} from './probe.mjs'
import {inspect} from './gate.mjs'
import {read} from './content.mjs'
import assert from 'node:assert/strict'

export async function withBrowser(fn) {
 const lock=process.env.ZC_BROWSER_LOCK||path.join(os.homedir(),'HEAVY_TASK.lock')
 const chrome=path.join(process.env.ProgramFiles||'C:/Program Files','Google/Chrome/Application/chrome.exe')
 if(!process.env.GAME_CHROME&&process.platform==='win32'&&fs.existsSync(chrome))process.env.GAME_CHROME=chrome
 return inQueue(lock,fn)
}

// A queued author keeps their place while another author requests a new take.
// Only our own ticket and lock may be removed. Ignore orphaned tickets, never seize an existing lock.
export async function inQueue(lock,fn,timeout=3600000){
 const dir=lock+'.zc-queue',start=Date.now(),id=String(start).padStart(14,'0')+'-'+process.pid+'-'+randomUUID()
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const file=path.join(dir,id)
 fs.writeFileSync(file,id,{flag:'wx',mode:0o600})
 const earlier=x=>{
   if(x>=id||!/^\d{14}-\d+-[0-9a-f-]{36}$/.test(x))return false
   const pid=Number(x.split('-')[1])
   if(!Number.isSafeInteger(pid)||pid<1||pid>2147483647)return false
   try{process.kill(pid,0);return true}catch(e){return e.code!=='ESRCH'}
 }
 let fd,ticket
 try{
   while(fd===undefined){
     if(!fs.readdirSync(dir).some(earlier)){
       try{fd=fs.openSync(lock,'wx',0o600);break}
       catch(e){if(e.code!=='EEXIST')throw e}
     }
     assert(Date.now()-start<timeout,'browser busy, the current holder was left untouched')
     await wait(120)
   }
   ticket=JSON.stringify({owner:'zc-director',at:new Date().toISOString(),pid:process.pid,queue:id,waitMs:Date.now()-start})+'\n'
   fs.writeFileSync(fd,ticket)
   return await fn()
 }finally{
   if(fd!==undefined){
     fs.closeSync(fd)
     try{if(fs.readFileSync(lock,'utf8')===ticket)fs.unlinkSync(lock)}catch{}
   }
   try{if(fs.readFileSync(file,'utf8')===id)fs.unlinkSync(file)}catch{}
 }
}
export async function play(work,output,film=false,mix=false){
 assert(!fs.existsSync(output),'Choose an unused take')
 const plan=path.resolve(work,'plan.json')
 const p=read(plan)
 const g=path.resolve(work,'game')
 const {r}=build(work)
 assert(p.slug===r.slug && p.reference && p.reject?.length>=2,'need matching plan, reference and reject')
 for(const mode of ['desktop','phone']){
   const s=p[mode]
   assert(s?.stages?.length>=4&&s.stages.length===s.inputs.split(/\s+/).filter(t=>t==='!').length,mode+' needs explicitly staged inputs')
 }
 await withBrowser(async()=>{
   for(const mode of ['desktop','phone'])await capture(plan,g,output,mode,{film:mode==='desktop'&&film,mix:mode==='desktop'&&mix})
 })
 return inspect(plan,g,output)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [work,out,flag]=process.argv.slice(2)
 assert(work&&out,'play.mjs WORK TAKE [--film]')
 console.log(JSON.stringify(await play(work,out,flag==='--film'),null,2))
}
