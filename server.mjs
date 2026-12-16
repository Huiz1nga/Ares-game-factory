import {serveCover} from './cover-server.mjs'
import http from 'node:http'
import {createReadStream} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {readFile,realpath,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,sep,extname} from 'node:path'
const root=await realpath(fileURLToPath(new URL('.',import.meta.url)))
const host='127.0.0.1',port=Number(process.env.ZAOCHANG_PORT||47361)
const mime={'.mjs':'application/javascript','.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2','.jpg':'image/jpeg','.mp4':'video/mp4','.wav':'audio/wav'}
const allowed=/^\/(studio|research|audit|production|library|fusion|media|lab)\//
const safeFactory=/^\/factory\/(kit\/rules|runs\/r[1-7]\/proposal)\.mjs$/
const headers={'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; connect-src 'self'"}
let advising=false
http.createServer(async(req,res)=>{
 const send=(code,data='',type='text/plain',other={})=>{res.writeHead(code,{...headers,'content-type':type+'; charset=utf-8',...other});res.end(req.method==='HEAD'?'':data)}
 if(![host+':'+port,'localhost:'+port].includes(req.headers.host))return send(403)
 if(req.url==='/api/forge/ideas'){
  const json=(code,data)=>send(code,JSON.stringify(data),'application/json')
  const {available,suggest}=await import('./production/advisor/index.mjs')
  if(req.method==='GET')return json(200,{available:available()})
  if(req.method!=='POST')return json(405,{error:'仅支持从工作台请求。'})
  if(req.headers.origin!=='http://'+req.headers.host || !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return json(403,{error:'请从本机创作页发起操作。'})
  if(!available())return json(503,{error:'模型未接入，可以使用本地建议。'})
  if(advising)return json(429,{error:'请等待当前建议返回。'})
  advising=true
  try{
   const blocks=[]
   let bytes=0
   for await(const part of req){
    bytes+=part.length
    if(bytes>12000)return json(413,{error:'请缩短描述。'})
    blocks.push(part)
   }
   const {text,authorInitiated}=JSON.parse(Buffer.concat(blocks).toString('utf8'))
   if(authorInitiated!==true||typeof text!=='string'||!text.trim()||text.length>1200)return json(400,{error:'请主动提交 1 至 1200 字的创意。'})
   const {shortlist}=await import('./studio/forge/recipe.mjs')
   return json(200,await suggest({text,profiles:shortlist(text)},{enabled:true,authorInitiated:true}))
  }catch{return json(502,{error:'未得到有效的三款建议，原方案已保留。'})}
  finally{advising=false}
 }
 if(req.method==='POST' && req.url==='/api/deck'){
  const json=(status,value)=>send(status,JSON.stringify(value),'application/json')
  if(req.headers.origin!=='http://'+req.headers.host || !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return json(403,{error:'请从本机创作页发起操作。'})
  try{
   const chunks=[]
   let bytes=0
   for await(const part of req){
    bytes+=part.length
    if(bytes>256*1024)return json(413,{error:'版本记录过大，请另存再继续。'})
    chunks.push(part)
   }
   const input=JSON.parse(Buffer.concat(chunks).toString('utf8'))
   const {dispatch}=await import('./production/deck/api.mjs')
   return json(200,await dispatch(input))
  }catch(error){
   return json(400,{error:error instanceof SyntaxError || error.code?'暂时无法处理此版本，请检查原稿后重试。':String(error.message).slice(0,200)})
  }
 }
 if(!['GET','HEAD'].includes(req.method))return send(405)
 try{
  let path=decodeURIComponent(new URL(req.url,'http://'+host).pathname)
  if(path.startsWith('/covers/'))return await serveCover(path,req,res,headers)
  if(path==='/health')return send(200,'zaochang-phase1')
  if(/^\/production\/+advisor(?:\/|$)/i.test(path))return send(404)
  if(/^\/studio\/(?:forge|highlights|orchard)$/.test(path))return send(301,'','text/plain',{Location:path+'/'+new URL(req.url,'http://'+host).search})
  if(path==='/')path='/lab/'
  if(path==='/favicon.ico')return send(204)
  if(/^\/(studio|research|audit|lab)$/.test(path))return send(301,'','text/plain',{Location:path+'/'})
  if(path.endsWith('/'))path+='index.html'
  if((!allowed.test(path)&&!safeFactory.test(path))||/[\\:\x00-\x1f]/.test(path)||/(^|\/)(\.|private\b|tests?\b|node_modules\b)|\.(test|spec)\./i.test(path))return send(404)
  const type=mime[extname(path)]
  if(!type)return send(404)
  const file=resolve(root,'.'+path)
  if(!file.startsWith(root+sep)||await realpath(file)!==file||!(await stat(file)).isFile())return send(404)
  if(type==='video/mp4'){
    const {size}=await stat(file),range=req.headers.range
    const part=range&&/^bytes=(\d*)-(\d*)$/i.exec(range.trim())
    const out={...headers,'Content-Type':type,'Accept-Ranges':'bytes'}
    let start=0,end=size-1
    if(part){
      if(part[1]){start=Number(part[1]);if(part[2])end=Math.min(end,Number(part[2]))}
      else start=Math.max(size-Number(part[2]),0)
      if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||start>=size){
        res.writeHead(416,{...out,'Content-Range':'bytes */'+size,'Content-Length':0});return res.end()
      }
      out['Content-Range']='bytes '+start+'-'+end+'/'+size
    }
    res.writeHead(part?206:200,{...out,'Content-Length':end-start+1})
    if(req.method==='HEAD'||!size)return res.end()
    try{await pipeline(createReadStream(file,{start,end}),res)}catch{res.destroy()}
    return
  }
  send(200,await readFile(file),type)
 }catch{return send(404,'页面不存在')}
}).listen(port,host,()=>console.log('造场  http://'+host+':'+port+'/'))
