// 仅用临时回环地址装载当前工作台，单浏览器顺序采集。无外网、无历史浏览器配置。
import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {mkdirSync,mkdtempSync,writeFileSync,readFileSync,existsSync,rmSync,realpathSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {join,resolve,dirname,basename,extname,sep} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {local,replay,sha} from './replay.mjs'
import {chapters,frames,fps} from './timeline.mjs'

const root=fileURLToPath(new URL('../../../',import.meta.url))
const mode=process.argv[2]||'--test'
assert.ok(['--test','--preview','--film','--verify'].includes(mode))
const jobs=[]
for(const c of chapters)jobs.push(await replay(c.id))
const chrome=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
assert.ok(existsSync(chrome),'请设置 CHROME_PATH')
mkdirSync(local,{recursive:true})
const profile=mkdtempSync(join(local,'chrome-')),token=randomBytes(24).toString('hex')
const loaded=new Map()
let video,count=0,lastHash,ready,resolveDone,rejectDone
const done=new Promise((yes,no)=>{resolveDone=yes;rejectDone=no})
const scratch=mode==='--film'?local:join(local,mode.slice(2))
mkdirSync(scratch,{recursive:true})
const record=(file,data)=>writeFileSync(join(scratch,file),data)
const mime={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.mp4':'video/mp4','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webp':'image/webp'}
const server=createServer(async(req,res)=>{
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const send=(type,body,status=200)=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body)}
    const json=value=>send('application/json',JSON.stringify(value))
    if(req.headers.host!==host)return send('text/plain','',403)
    if(req.method==='POST'){
      assert.equal(req.headers['x-cut'],token)
      const chunks=[]
      for await(const chunk of req)chunks.push(chunk)
      const body=Buffer.concat(chunks),name=path.slice(1)
      if(name==='fail')throw Error(body.toString())
      else if(name==='done'){
        const result=JSON.parse(body)
        assert.equal(result.length,chapters.length)
        for(const [i,item] of result.entries()){
          assert.equal(item.id,chapters[i].id)
          assert.deepEqual(item.links,chapters[i].links)
          for(const [k,ui] of item.ui.entries()){
            const ref=jobs[i].lanes[k]
            assert.notEqual(ui.original,ui.afterEdit)
            assert.deepEqual(ui.start,ref.entry)
            assert.deepEqual(ui.applied,ref.config)
            assert.deepEqual(ui.undo,ref.entry)
            assert.deepEqual(ui.edit,{...ref.entry,options:{...ref.entry.options,seed:ref.config.seed+1}})
            assert.deepEqual(ui.changed,{...ref.config,seed:ref.config.seed+1})
            assert.deepEqual(ui.scores,ref.scores)
            assert.equal(ui.hashes.length,jobs[i].frames)
          }
        }
        resolveDone(result)
      }else if(name==='frame'){
        assert.equal(mode,'--film')
        const index=Number(req.headers['x-frame']),h=sha(body)
        if(index===count-1&&h===lastHash)return json(true)
        assert.equal(index,count++)
        lastHash=h
        if(!video.stdin.write(body))await once(video.stdin,'drain')
      }else if(/^(?:taste-0[589]-[ab]-(?:[0-9]{1,3}\.png|luma\.bin)|proof-[0-9]{1,3}\.jpg)$/.test(name))record(name,body)
      else if(name==='log')console.log(body.toString().slice(0,180))
      else throw Error('未知请求 '+name)
      return json(true)
    }
    if(path==='/'+token)return send('text/html','<!doctype html><meta charset=utf-8><body><img hidden src="/loading"><script type=module src="/studio/highlights/behind/capture.mjs"></script>')
    if(path==='/loading'){ready=res;res.writeHead(200,{'Content-Type':'image/png'});res.write(Buffer.from('89504e470d0a1a0a','hex'));return}
    if(path==='/job')return json({jobs,mode})
    if(path==='/favicon.ico')return send('text/plain','',204)
    const rel=path.slice(1)+(path.endsWith('/')?'index.html':'')
    if(!/^(studio|library|production|fusion)\/[\w./-]+$/.test(rel)||/(^|\/)\.|audit|benchmark|first-draw/i.test(rel)||!mime[extname(rel)])return send('text/plain','',404)
    const target=resolve(root,rel)
    if(!existsSync(target)||!realpathSync(target).startsWith(realpathSync(root).replace(/[\\/]$/,'')+sep))return send('text/plain','',404)
    const body=readFileSync(target)
    if(/\.(m?js|html|json)$/.test(rel))loaded.set(rel,sha(body))
    send(mime[extname(rel)],body)
  }catch(e){res.writeHead(500).end();rejectDone(e)}
})
server.keepAliveTimeout=240000
server.listen(0,'127.0.0.1')
await once(server,'listening')
const host='127.0.0.1:'+server.address().port
let child,timer,complete=false,encoded
try{
  if(mode==='--film'){
    video=spawn('ffmpeg',['-v','error','-y','-threads','1','-filter_threads','1','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',
      '-an','-vf','scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-c:v','libx264','-threads','2','-preset','veryfast','-crf','18','-g','30','-movflags','+faststart',join(local,'behind.mp4')],
      {windowsHide:true,stdio:['pipe','ignore','inherit']})
    video.stdin.on('error',rejectDone)
    encoded=once(video,'exit')
  }
  child=spawn(chrome,['--headless=new','--dump-dom','--no-first-run','--no-default-browser-check','--disable-gpu','--disable-sync','--disable-extensions',
    '--disable-background-networking','--disable-component-update','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--user-data-dir='+profile,'http://'+host+'/'+token],{windowsHide:true,env:{...process.env,TMP:profile,TEMP:profile},stdio:['ignore','ignore','pipe']})
  child.stderr.on('data',b=>{if(b.toString().includes('CONSOLE'))console.error(b.toString().slice(0,430))})
  timer=setTimeout(()=>rejectDone(Error('采集超时')),mode==='--film'?720000:150000)
  child.on('error',rejectDone)
  child.on('exit',code=>{if(!complete)rejectDone(Error('Chrome 提前退出 '+code))})
  const ui=await done
  complete=true
  if(video){
    assert.equal(count,frames)
    video.stdin.end()
    assert.equal((await encoded)[0],0)
  }
  for(const [file,h] of loaded)assert.equal(sha(readFileSync(join(root,file))),h,'采集期间变更 '+file)
  const proof={mode,jobs,ui,modules:Object.fromEntries([...loaded].sort(([a],[b])=>a.localeCompare(b)))}
  record('run-'+mode.slice(2)+'.json',JSON.stringify(proof,null,2))
  const nativeFrames=ui.flatMap(r=>r.ui).reduce((n,lane)=>n+lane.hashes.length,0)
  console.log('通过',mode,ui.map(r=>r.id),'原画布',nativeFrames,'帧',video?'合成 '+count+' 帧':'')
}finally{
  clearTimeout(timer)
  ready?.end()
  if(child?.exitCode===null)await Promise.race([once(child,'exit'),new Promise(r=>setTimeout(r,2500).unref())])
  if(child?.exitCode===null)child.kill()
  if(video?.exitCode===null)video.kill()
  server.close()
  server.closeAllConnections()
  if(resolve(dirname(profile))===resolve(local)&&/^chrome-[A-Za-z0-9]+$/.test(basename(profile))){
    try{rmSync(profile,{recursive:true,force:true,maxRetries:6,retryDelay:100})}catch{console.warn('临时浏览器目录占用中',basename(profile))}
  }
}
