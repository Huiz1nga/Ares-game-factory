// Disposable Chrome/Edge. Touch events via CDP. Only this app's local static files are allowed.
import {existsSync, mkdtempDisposableSync, realpathSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {setTimeout as wait} from 'node:timers/promises'
const here=fileURLToPath(new URL('.',import.meta.url))
const url='http://127.0.0.1:47361/studio/forge/'
const origin=new URL(url).origin
export async function localPage(){
  const exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
  if(!exe)throw Error('需要 Windows 上的 Chrome 或 Edge')
  const tmp=mkdtempDisposableSync(join(here,'web-'))
  const proc=spawn(exe,['--headless=new','--user-data-dir='+tmp.path,'--no-first-run','--no-default-browser-check','--disable-background-networking','--disable-default-apps','--disable-extensions','--disable-component-update','--disable-sync','--disable-breakpad','--disable-crash-reporter','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','about:blank'],{windowsHide:true,cwd:tmp.path,stdio:['ignore','ignore','pipe'],env:{...process.env,TEMP:tmp.path,TMP:tmp.path}})
  let socket,seq=0,session,closed=false
  const queued=new Map()
  const ended=once(proc,'exit').then(()=>{closed=true})
  function send(method,params={},sid=session){
    const id=++seq
    const obj=sid?{id,method,params,sessionId:sid}:{id,method,params}
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{queued.delete(id);reject(Error('Timeout '+method))},15000)
      queued.set(id,({result,error})=>{clearTimeout(timer);if(error)reject(Error(error.message));else resolve(result)})
      socket.send(JSON.stringify(obj))
    })
  }
  const close=async()=>{
    if(socket?.readyState===1){await send('Browser.close',{},null).catch(()=>{});socket.close()}
    if(!closed)await Promise.race([ended,wait(1800)])
    if(!closed){proc.kill();await ended}
    await wait(350)
    if(dirname(realpathSync(tmp.path))!==realpathSync(here))throw Error('拒绝处理范围外的目录')
    tmp.remove()
  }
  try{
    let buf=''
    const addr=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('本机浏览器启动超时')),13000)
      proc.stderr.on('data',chunk=>{
        buf=(buf+chunk).slice(-4000)
        const found=buf.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[\da-f-]+)/)
        if(found){clearTimeout(timer);resolve(found[1])}
      })
      proc.on('error',reject)
      proc.on('exit',()=>{clearTimeout(timer);reject(Error('浏览器已退出'))})
    })
    socket=new WebSocket(addr)
    await once(socket,'open')
    socket.addEventListener('message',e=>{
      const msg=JSON.parse(e.data)
      if(msg.id){queued.get(msg.id)?.(msg);queued.delete(msg.id);return}
      if(msg.method==='Fetch.requestPaused'){
        const {requestId,request}=msg.params
        const dest=new URL(request.url)
        const inScope=dest.origin===origin && ['GET','HEAD'].includes(request.method)
        send(inScope?'Fetch.continueRequest':'Fetch.failRequest',inScope?{requestId}:{requestId,errorReason:'BlockedByClient'},msg.sessionId).catch(()=>{})
      }
    })
    const version=(await send('Browser.getVersion')).product
    const {browserContextId}=await send('Target.createBrowserContext')
    const {targetId}=await send('Target.createTarget',{browserContextId,url:'about:blank'})
    session=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId
    await send('Fetch.enable',{patterns:[{urlPattern:'http*'}]})
    await send('Network.enable')
    await send('Network.setCacheDisabled',{cacheDisabled:true})
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
    const read=async expression=>{
      const v=await send('Runtime.evaluate',{expression,returnByValue:true})
      if(v.exceptionDetails)throw Error(v.exceptionDetails.text)
      return v.result.value
    }
    const touch=async (x,y)=>{
      if(x<0||x>=390||y<0||y>=844)throw Error('点不在视口内')
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
      await wait(55)
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await wait(260)
    }
    const screen=async()=>Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64')
    const cards=()=>read(`Array.from(document.querySelectorAll('button, input,textarea, [role="button"], select, summary')).filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return [e.tagName,e.innerText||e.placeholder||e.title||e.ariaLabel,Math.round(b.x+b.width/2),Math.round(b.y+b.height/2),!!e.disabled]})`)
    const load=async(preview=false)=>{
      await send('Page.navigate',{url:preview?new URL('preview.html',import.meta.url).href:url})
      for(let i=0;i<100;i++){
        await wait(140)
        if(await read('document.readyState==="complete" && Boolean(document.body?.innerText.trim())').catch(()=>false))return
      }
      throw Error('等待真实页面超时')
    }
    return {load,read,touch,cards,screen,version,type:text=>send('Input.insertText',{text}),close}
  }catch(e){await close();throw e}
}
