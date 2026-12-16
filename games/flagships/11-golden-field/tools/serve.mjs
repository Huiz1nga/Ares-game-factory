import http from 'node:http'
import {createReadStream,existsSync,statSync} from 'node:fs'
import {extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.zip':'application/zip'}
http.createServer((req,res)=>{
 let path=new URL(req.url,'http://localhost').pathname.slice(1)||'release/GoldenField.html'
 if(['Tidebreak.html','Stacks.html','GoldenField.html'].includes(path))path='release/'+path
 if(path==='play/')path+='index.html'
 if(!/^(?:release|play|workshop|review)\/[a-zA-Z0-9_./-]+$/.test(path)||path.includes('..')||!mime[extname(path)]){res.writeHead(404);res.end();return}
 const f=resolve(root,path)
 if(!existsSync(f)){res.writeHead(404);res.end();return}
 const size=statSync(f).size,range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 const start=range?+range[1]:0,end=range&&range[2]?Math.min(+range[2],size-1):size-1
 if(start>end){res.writeHead(416);res.end();return}
 res.writeHead(range?206:200,{'Content-Type':mime[extname(path)],'Cache-Control':'no-store','Content-Length':end-start+1,'Accept-Ranges':'bytes',...(range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})})
 createReadStream(f,{start,end}).pipe(res)
}).listen(Number(process.env.PORT)||47924,'127.0.0.1')

