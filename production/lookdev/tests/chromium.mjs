// 改编自 production/tests/chromium.mjs。原版请求原目录，候选只拦截 /scenery.mjs。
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
const files=['index.mjs','renderer.mjs','scenery.mjs','route.mjs','garden.mjs','grid.mjs','ui.mjs','rules.mjs','preview.css']
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>合成演练</title><body style="margin:0;background:#182039"><div id="area"></div><div id="area2"></div><script type="module" src="/fixture.mjs"></script>'
const fixture=`
import {mount} from './index.mjs'
import * as scenery from './scenery.mjs'
import {renderer} from './renderer.mjs'
import {createGame} from './rules.mjs'
window.lib={scenery,renderer,createGame}
let events=[]
window.events=events
area.addEventListener('zc:state',e=>events.push(e.detail))
window.start=(plan,w,h)=>{
  area.style.width=w+'px'
  area.style.height=h?h+'px':'auto'
  window.preview=mount(area,plan)
}
window.secondary=()=>{window.other=mount(area2,{engine:'grid'})}
`
const executable=[process.env.ZC_CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].find(p=>p && existsSync(p))

export async function browser(mode,fn) {
  const replacement=await readFile(join(here,'..','scenery.mjs'))
  let hits=0
  if(!executable) throw Error('请用 ZC_CHROME 指定已安装的 Chromium 浏览器路径')
  const profile=await mkdtemp(join(here,'.test-profile-'))
  const server=createServer(async(req,res)=>{
    const key=req.url.slice(1)
    if(key && !files.includes(key) && key!=='fixture.mjs') {
      res.writeHead(404)
      return res.end()
    }
    const mime=!key?'text/html':key.endsWith('.css')?'text/css':'text/javascript'
    res.writeHead(200,{'Content-Type':mime+'; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'"})
    res.end(!key?html:key==='fixture.mjs'?fixture:await readFile(join(here,'..','..',key)))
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
      if(item.method==='Fetch.requestPaused') {
        hits++
        send('Fetch.fulfillRequest',{requestId:item.params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript; charset=utf-8'}],body:replacement.toString('base64')}).catch(err=>errors.push(err.message))
        return
      }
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
      const timer=setTimeout(()=>{pending.delete(n);reject(Error('浏览器没有响应 '+method))},8000)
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
    const tap=async(x,y)=>{
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }
    const center=async(selector,dx=.5,dy=.5)=>read(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return [r.left+r.width*${dx},r.top+r.height*${dy}]})()`)
    const touch=async(selector,dx,dy)=>tap(...await center(selector,dx,dy))
    const key=async key=>{
      const code=({' ':'Space',r:'KeyR',z:'KeyZ','1':'Digit1','2':'Digit2','3':'Digit3'})[key]||key
      const vk=({ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39,Tab:9,' ':32})[key]||key.toUpperCase().charCodeAt(0)
      for(const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key,code,windowsVirtualKeyCode:vk})
    }
    await send('Runtime.enable')
    await send('Network.enable')
    await send('Page.enable')
    await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
    if(mode==='candidate')await send('Fetch.enable',{patterns:[{urlPattern:origin+'/scenery.mjs',requestStage:'Request'}]})
    const gallery=mode==='gallery'
    const local=new URL('../',import.meta.url).href
    await send('Page.navigate',{url:gallery?local+'index.html':origin+'/'})
    await wait(gallery?'!!document.querySelector("#views") && document.readyState==="complete"':'!!window.start')
    console.log('合成演练 · '+(await send('Browser.getVersion')).product)
    if(hits!==(mode==='candidate'?1:0))throw Error('替换次数异常')
    await fn({read,wait,send,size,touch,key,delay,tap,hits})
    if(errors.length) throw Error(errors.join('\n'))
    if(requests.some(url=>!url.startsWith(gallery?local:origin+'/'))) throw Error('出现非本地请求')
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
