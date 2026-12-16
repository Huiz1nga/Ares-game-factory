import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { resolve, join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
const here=fileURLToPath(import.meta.url)
export function serve(root=dirname(here),port=0,events=[]) {
  const permitted = new Map([
    ['/', ['host.html','text/html; charset=utf-8']],
    ...['v1','v2'].map(v=>['/snow-juice/'+v+'/play.json.gz',['versions/snow-juice/'+v+'/play.json.gz','application/gzip']])
  ])
  const server=createServer((req,res)=>{
    const entry=permitted.get(req.url)
    const valid=req.method==='GET' && req.headers.host==='127.0.0.1:'+server.address().port && entry
    events.push({path:req.url,method:req.method,permitted:!!valid})
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-src 'self'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
    if (!valid) {res.writeHead(404);res.end();return}
    let body
    try { body=readFileSync(join(root,entry[0])) }
    catch {res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':entry[1],'Content-Length':body.length})
    res.end(body)
  })
  return new Promise((accept,reject)=>{
    server.once('error',reject)
    server.listen(port,'127.0.0.1',()=>accept({server,url:'http://127.0.0.1:'+server.address().port+'/'}))
  })
}
if(process.argv[1] && resolve(process.argv[1])===here) {
  const port=Number(process.argv[2]||47816)
  const {url}=await serve(dirname(here),port)
  console.log('本机联调已开启，按 Ctrl+C 结束。打开 '+url)
}
