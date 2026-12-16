// Local-only host for this exact pair, no directory listing or source routes.
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
const here=fileURLToPath(import.meta.url),root=dirname(here)
export const pins={
 v1:'e330bd9b3603991ac6d87fd6d0fcccfdfe876c0d694204664b875fcc4695bfce',
 'remix-b599a52bba266163':'2748324f9004e0ab717f69c65a23e3bc9232e0f06559cd5bcc647c348ae7d6ac'
}
export async function serve(rootDir=root,port=0){
 const routes=new Map([['/',await readFile(resolve(rootDir,'compare.html'))]])
 for(const [version,sha] of Object.entries(pins)){
   const file='versions/alpine-line/'+version+'/play.json.gz'
   const b=await readFile(resolve(rootDir,file))
   if(createHash('sha256').update(b).digest('hex')!==sha)throw Error(version+' 玩家包校验失败')
   routes.set('/'+file,b)
 }
 const log=[]
 const server=createServer((req,res)=>{
   const body=routes.get(req.url),ok=['GET','HEAD'].includes(req.method)
   const status=ok?(body?200:404):405
   log.push([req.method,req.url,status]);if(log.length>128)log.shift()
   res.writeHead(status,{'Content-Length':status===200?body.length:0,'Content-Type':req.url==='/'?'text/html; charset=utf-8':'application/gzip','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; connect-src 'self'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src data:; media-src blob:; frame-src 'self' about:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"})
   res.end(status===200&&req.method==='GET'?body:undefined)
 })
 await new Promise((ok,no)=>{server.on('error',no);server.listen(port,'127.0.0.1',ok)})
 return {url:'http://127.0.0.1:'+server.address().port+'/',log,close:()=>new Promise(ok=>{server.close(ok);server.closeAllConnections()})}
}
if(process.argv[1]&&resolve(process.argv[1])===here){
 const port=Number(process.argv[2]||47830)
 if(!Number.isInteger(port)||port<0||port>65535)throw Error('端口号不正确')
 console.log('燃雪山脊 · 二创复验　'+(await serve(root,port)).url+'　Ctrl+C 退出')
}
