import http from 'node:http'
import {stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
const port=Number(process.env.PORT||47922)
const files=new Map([['/','dist/index.html'],['/index.html','dist/index.html'],['/host.html','tools/host.html'],['/play.json.gz','dist/play.json.gz'],['/review.html','tools/review.html'],['/media/run.mp4','qa/release/Echo-Crash.mp4']])
for(const [key,name] of Object.entries({cover:'cover',draft:'draft',clay:'clay',reverse:'reverse',front:'front',aerial:'aerial',direct:'desktop-end',variant:'variant-end',late:'recheck/late2',off:'recheck/fail',mobile:'touch-multi'}))
 files.set('/media/'+key+'.png','qa/v2/'+name+'.png')
for(const [key,name] of Object.entries({concept:'valley',car:'car',yard:'yard'}))files.set('/media/'+key+'.png','art-direction/'+name+'-v1.png')
http.createServer(async(req,res)=>{
 const f=files.get(req.url.split('?')[0])
 if(f&&['GET','HEAD'].includes(req.method))try{
   const {size}=await stat(f)
   const type={'gz':'application/gzip','html':'text/html; charset=utf-8','png':'image/png','mp4':'video/mp4'}[f.split('.').pop()]
   const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
   const start=Number(range?.[1]||0),end=Math.min(size-1,Number(range?.[2]||size-1))
   if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
   res.writeHead(range?206:200,{'Content-Type':type,'Cache-Control':'no-store','Accept-Ranges':'bytes','Content-Length':end-start+1,...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})})
   if(req.method==='HEAD')return res.end()
   const stream=createReadStream(f,{start,end});stream.on('error',()=>res.destroy())
   res.on('close',()=>stream.destroy());return stream.pipe(res)
 }catch{}
 res.writeHead(404);res.end()
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
