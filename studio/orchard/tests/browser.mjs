import {play} from './play.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,join,resolve,basename} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const dir=dirname(fileURLToPath(import.meta.url)), root=resolve(dir,'../../..')
const csp="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; connect-src 'self'"
const allowed=['index.html','main.mjs','app.mjs','art.mjs','style.css','pack.mjs'].map(n=>'/studio/orchard/'+n)
allowed.push('/production/forge/harvest/index.mjs')
const server=createServer((req,res)=>{
  let path=req.url==='/studio/orchard/'?req.url+'index.html':req.url
  if(!allowed.includes(path))return res.writeHead(404).end()
  const type=path.endsWith('.css')?'text/css':path.endsWith('.html')?'text/html':'application/javascript'
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Content-Security-Policy':csp,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(readFileSync(join(root,path)))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const url=origin+'/studio/orchard/'
const temp=mkdtempSync(join(dir,'session-'))
const proc=spawn(process.env.GAME_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--disable-sync','--no-first-run','--no-default-browser-check','--disable-extensions',
  '--disable-default-apps','--disable-background-networking','--disable-component-update','--disable-gpu',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-port=0',
  '--user-data-dir='+temp,'about:blank'],{stdio:'ignore',windowsHide:true})
const errors=[],requests=[],proof={synthetic:true,humanEvidence:false,csp,measurements:[],plays:[],downloads:[]}
const evidence=process.argv.includes('--evidence')
const snapshots=process.argv.includes('--screens')
let ws,offline=false
try {
  for(let i=0;i<100&&!existsSync(join(temp,'DevToolsActivePort'));i++)await wait(80)
  const port=readFileSync(join(temp,'DevToolsActivePort'),'utf8').split('\n')[0].trim()
  const [tab]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
  ws=new WebSocket(tab.webSocketDebuggerUrl)
  await once(ws,'open')
  const calls=new Map()
  let id=0
  ws.onmessage=({data})=>{
    const m=JSON.parse(data)
    if(m.id) {calls.get(m.id)?.(m);calls.delete(m.id)}
    const p=m.params
    if(m.method==='Runtime.exceptionThrown')errors.push(p.exceptionDetails.exception?.description||p.exceptionDetails.text)
    if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(p.request.url)){
      if(offline||!p.request.url.startsWith(origin+'/'))errors.push(p.request.url)
      else requests.push(p.request.url.slice(origin.length))
    }
    if(m.method==='Network.responseReceived'&&p.response.status>=400)errors.push(p.response.url)
    if(m.method==='Log.entryAdded'&&p.entry.level==='error')errors.push(p.entry.text)
  }
  const send=async(method,params={})=>{
    const r=await new Promise(resolve=>{calls.set(++id,resolve);ws.send(JSON.stringify({id,method,params}))})
    if(r.error)throw Error(JSON.stringify(r.error))
    return r.result
  }
  for(const name of ['Runtime','Network','Page','Log'])await send(name+'.enable')
  await send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:temp})
  const js=async expression=>{
    const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
    return r.result.value
  }
  const q=s=>'document.querySelector('+JSON.stringify(s)+')'
  const read=s=>js(q(s)+'.innerText')
  const until=async expr=>{
    for(let i=0;i<100;i++){
      if(await js(expr).catch(()=>false))return
      await wait(55)
    }
    throw Error('超时 '+expr+' '+await js('document.body.innerText'))
  }
  let touch=false
  const screen=async(width,height)=>{
    touch=width<800
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:touch})
    await send('Emulation.setTouchEmulationEnabled',{enabled:touch})
  }
  const go=async dest=>{
    await send('Page.navigate',{url:dest})
    await wait(180)
    await until('document.querySelector("#bed0") && document.querySelector("#message").textContent.length>0')
  }
  const snap=async(name,save=true)=>{
    await wait(150)
    const size=await js(`(()=>{
      const rect=s=>{const {x,y,width,height}=document.querySelector(s).getBoundingClientRect();return [x,y,width,height].map(Math.round)}
      return {w:innerWidth,h:innerHeight,scroll:document.documentElement.scrollWidth,full:document.body.scrollHeight,
        scene:rect('#view'),pull:rect('#pull'),sell:rect('#sell'),over:[...document.querySelectorAll('button,nav,.garden,.shop,.stats,.counter,.tools')].filter(b=>b.offsetWidth&&b.scrollWidth>b.clientWidth+1).map(b=>b.id||b.className)}
    })()`)
    proof.measurements.push({name,...size})
    console.log(name,JSON.stringify(size))
    if(save&&(evidence||snapshots)){
      const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:92})
      writeFileSync(join(dir,name+'.jpg'),Buffer.from(shot.data,'base64'))
    }
    if(!snapshots){
      assert.equal(size.w,size.scroll)
      assert.deepEqual(size.over,[])
      assert.ok(size.pull[1]+size.pull[3]<=size.h)
    }
  }
  if(snapshots) {
    for (const [w,h] of [[1440,920],[390,844],[320,710],[1024,768]]) {
      await screen(w,h);await go(url);await snap('orchard-'+w)
    }
  } else {
    await play({send,js,q,read,until,go,snap,screen,temp,url,proof,disconnect:async()=>{
      offline=true
      await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    }})
  }
  assert.deepEqual(errors,[])
  if (evidence && !snapshots) {
    const sample='橘子山小铺-轻松-3瓶.html'
    const html=readFileSync(join(temp,sample))
    assert.equal(createHash('sha256').update(html).digest('hex'),proof.downloads.find(x=>x.file===sample).sha256)
    writeFileSync(join(dir,sample),html)
    writeFileSync(join(dir,'proof.json'),JSON.stringify({...proof,requests,errors},null,2)+'\n')
  }
  await send('Browser.close')
} finally {
  if(errors.length)console.error(errors)
  ws?.close()
  server.close()
  await wait(350)
  if(proc.exitCode===null)proc.kill()
  await wait(350)
  if(dirname(temp)===dir && /^session-[a-z0-9]+$/i.test(basename(temp)))rmSync(temp,{recursive:true,force:true,maxRetries:5})
}
