// 本地合成演练。仅依赖 Node 内置模块和已安装的 Chromium 浏览器。
// 临时服务器只提供显式清单及合成挂载页，不开放项目其他目录。
import {existsSync} from 'node:fs'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {createServer} from 'node:http'
import {fileURLToPath} from 'node:url'
import {dirname,join,resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'

const here=dirname(fileURLToPath(import.meta.url))
// 由 production/tests/chromium.mjs 的独立测试环境精简而来。
// 只在本目录创建临时浏览器配置，只开放下列本地模块。
const files=new Set([
  'studio/actual/index.mjs','studio/actual/tests/fixture.mjs','studio/model.mjs',
  ...['index','rules','renderer','ui','scenery','grid','route','garden','deck/index','deck/rules','deck/art','deck/replay'].map(file=>'production/'+file+'.mjs'),
  'production/preview.css','production/deck/deck.css'
])
const html=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>内部合成演练</title><style>
*{box-sizing:border-box}
body{margin:0;background:#f5f4f0;font:15px/1.55 system-ui,"Microsoft YaHei",sans-serif;color:#1f292e}
h1{font-size:22px;margin:0}
main{padding:18px}
section{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
article{min-width:0;background:white;border:1px solid #e1e3e2;border-radius:16px;padding:12px}
header{display:flex;align-items:baseline;justify-content:space-between;gap:6px;margin-bottom:12px}
header small{color:#68747a}
h2{font-size:16px;margin:0 0 9px}
figure{margin:0;border-radius:10px}
p{font-size:14px;margin:9px 0 0}
@media(max-width:840px){main{padding:10px}section{grid-template-columns:1fr}header{display:block}}
</style><body><main></main><script type="module" src="/studio/actual/tests/fixture.mjs"></script>`
const executable=[process.env.ZC_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].find(p=>p && existsSync(p))

export async function browser(fn) {
  if(!executable) throw Error('请用 ZC_CHROME 指定已安装的 Chromium 浏览器路径')
  const profile=await mkdtemp(join(here,'.test-profile-'))
  const server=createServer(async(req,res)=>{
    const key=req.url.slice(1)
    if(key && !files.has(key)) {
      res.writeHead(404)
      return res.end()
    }
    const mime=!key?'text/html':key.endsWith('.css')?'text/css':'text/javascript'
    res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'"})
    res.end(!key?html:await readFile(join(here,'..','..','..',key)))
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  const child=spawn(executable,['--headless=new','--disable-gpu','--disable-background-networking',
    '--disable-sync','--disable-component-update','--disable-default-apps','--no-first-run',
    '--no-default-browser-check','--disable-extensions','--disable-breakpad','--disable-crash-reporter',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
    '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],
    {stdio:'ignore',windowsHide:true})
  let ws,send
  try {
    let port
    for(let i=0;i<150 && !port;i++) {
      try {port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}
      catch {await delay(100)}
    }
    if(!port) throw Error('独立浏览器启动超时')
    const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
    const tab=list.find(el=>el.type==='page')
    ws=new WebSocket(tab.webSocketDebuggerUrl)
    await once(ws,'open')
    let id=0
    const pending=new Map(),errors=[],requests=[]
    ws.onmessage=({data})=>{
      const item=JSON.parse(data)
      const job=pending.get(item.id)
      if(job) {
        pending.delete(item.id)
        clearTimeout(job.timer)
        if(item.error) job.reject(Error(item.error.message))
        else job.resolve(item.result)
      } else if(item.method==='Runtime.exceptionThrown') errors.push(item.params.exceptionDetails.exception?.description || item.params.exceptionDetails.text)
      else if(item.method==='Network.requestWillBeSent') requests.push(item.params.request.url)
    }
    send=(method,params={})=>new Promise((resolve,reject)=>{
      const n=++id
      const timer=setTimeout(()=>{pending.delete(n);reject(Error('浏览器没有响应 '+method))},13000)
      pending.set(n,{resolve,reject,timer})
      ws.send(JSON.stringify({id:n,method,params}))
    })
    const read=async expression=>{
      const {result,exceptionDetails}=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
      if(exceptionDetails) throw Error(exceptionDetails.exception?.description||exceptionDetails.text)
      return result.value
    }
    const wait=async (condition,ms=4000)=>{
      const start=Date.now()
      while(!await read(condition)) {
        if(errors.length || Date.now()-start>ms) throw Error('等待失败 '+condition+' '+errors.join(' ')+' '+await read('document.body.innerText'))
        await delay(35)
      }
    }
    const size=async(w,h,touch)=>{
      await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:touch?2:1,mobile:touch})
      await send('Emulation.setTouchEmulationEnabled',{enabled:touch})
    }
    await send('Runtime.enable')
    await send('Network.enable')
    await send('Page.enable')
    await send('Page.navigate',{url:origin+'/'})
    await wait('!!window.checks')
    console.log('合成演练 · '+(await send('Browser.getVersion')).product)
    await fn({read,wait,send,size,delay,product:(await send('Browser.getVersion')).product})
    if(errors.length) throw Error(errors.join('\n'))
    if(requests.some(url=>!url.startsWith(origin+'/'))) throw Error('出现非本地请求')
  } finally {
    if(ws?.readyState===1 && send) {
      try {await send('Browser.close')} catch {}
    }
    ws?.close()
    if(child.exitCode===null && child.signalCode===null) {
      await Promise.race([once(child,'exit'),delay(1800)])
      if(child.exitCode===null && child.signalCode===null) child.kill()
    }
    server.close()
    server.closeAllConnections()
    if(dirname(resolve(profile))===here && profile.startsWith(join(here,'.test-profile-'))) {
      await rm(profile,{force:true,recursive:true,maxRetries:7,retryDelay:130})
    }
  }
}
