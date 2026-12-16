import {createServer} from 'node:http'
import {once} from 'node:events'
import {verify} from './archive.mjs'
import {demand} from './input.mjs'

export async function serve(name,seal,adapter) {
  const {report,files,compilerChanged}=await verify(name,seal,adapter)
  const versions=[]
  for(const row of report.items) {
    if(row.status!=='ready') continue
    for(const version of [row.base,row.edit.variant].filter(Boolean)) {
      versions.push({index:row.index,synthetic:row.synthetic,id:version.id,config:version.config})
    }
  }
  demand(versions.length,'这一批没有可试玩的版本')
  files.set('/versions.json',Buffer.from(JSON.stringify(versions)))
  const mime={html:'text/html',mjs:'text/javascript',css:'text/css',json:'application/json'}
  const server=createServer((req,res)=>{
    const path=req.url==='/'?'/viewer.html':req.url
    const local=req.headers.host==='127.0.0.1:'+server.address().port
    if(!local || !['GET','HEAD'].includes(req.method) || !files.has(path)) {
      res.writeHead(404)
      return res.end()
    }
    res.writeHead(200,{
      'Content-Type':mime[path.split('.').at(-1)]+'; charset=utf-8',
      'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer',
      'Cross-Origin-Resource-Policy':'same-origin'
    })
    res.end(req.method==='HEAD'?undefined:files.get(path))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  return {url:'http://127.0.0.1:'+server.address().port+'/',compilerChanged,close:()=>new Promise((resolve,reject)=>{
    server.close(error=>error?reject(error):resolve())
    server.closeAllConnections()
  })}
}
