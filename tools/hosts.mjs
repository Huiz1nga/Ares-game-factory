import {once} from 'node:events'
import {createServer} from 'node:net'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import {serve as alpine} from '../integration/alpine/compare.mjs'
import {serve as juice} from '../integration/juice/host.mjs'
export async function withHosts(fn) {
 const portProbe=createServer()
 portProbe.listen(0,'127.0.0.1')
 await once(portProbe,'listening')
 const port=portProbe.address().port
 await new Promise(r=>portProbe.close(r))
 const base='http://127.0.0.1:'+port
 const site=spawn(process.execPath,['server.mjs'],{cwd:fileURLToPath(new URL('../',import.meta.url)),windowsHide:true,env:{...process.env,ZAOCHANG_PORT:String(port)},stdio:['ignore','pipe','inherit']})
 let a,j
 try{
   const ready=await Promise.race([once(site.stdout,'data').then(b=>String(b).includes(base)),once(site,'exit').then(()=>false),delay(15000,false,{ref:false})])
   if(!ready)throw Error('Test server did not start')
   a=await alpine();j=await juice()
   return await fn({base,alpine:a.url,juice:j.url})
 }finally{
   site.kill()
   if(a)await a.close()
   if(j)await new Promise(r=>{j.server.close(r);j.server.closeAllConnections()})
 }
}
