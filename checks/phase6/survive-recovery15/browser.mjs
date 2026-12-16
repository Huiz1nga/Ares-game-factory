// Chromium CDP on an inherited pipe. One new local profile per recipient.
// Page reads are limited to the UI, the canvas and the published file config.
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdtemp,rm,readFile,writeFile,realpath} from 'node:fs/promises'
import {dirname,join,basename} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

export const dir=await realpath(dirname(fileURLToPath(import.meta.url)))
export const origin='http://127.0.0.1:47361'
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const executable=[process.env.FORGE_CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(x=>x&&existsSync(x))

export async function browser(temp,offline,output,run) {
  assert(executable,'需要本机 Chromium 或 FORGE_CHROME')
  const profile=await mkdtemp(join(temp,'chrome-'))
  const proc=spawn(executable,['--headless=new','--no-first-run','--no-default-browser-check','--disable-sync',
    '--disable-default-apps','--disable-extensions','--disable-background-networking','--disable-component-update',
    '--disable-breakpad','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],
    {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
  const closed=new Promise(r=>proc.once('exit',r))
  let seq=0,buf='',session
  const pending=new Map(),errors=[],blocked=[],downloads=[]
  proc.stdio[4].setEncoding('utf8')
  proc.stdio[4].on('data',chunk=>{
    buf+=chunk
    for(let k;(k=buf.indexOf('\0'))>=0;){
      const m=JSON.parse(buf.slice(0,k));buf=buf.slice(k+1)
      if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}
      if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)
      if(m.method==='Browser.downloadWillBegin')downloads.push({...m.params})
      if(m.method==='Browser.downloadProgress'){
        const d=downloads.find(d=>d.guid===m.params.guid)
        if(d)Object.assign(d,m.params)
      }
      if(m.method==='Fetch.requestPaused'){
        const {requestId,request}=m.params
        const allowed=!offline&&new URL(request.url).origin===origin
        if(!allowed)blocked.push(new URL(request.url).origin)
        send(allowed?'Fetch.continueRequest':'Fetch.failRequest',allowed?{requestId}:{requestId,errorReason:'BlockedByClient'})
          .catch(e=>errors.push(e.message))
      }
    }
  })
  function send(method,params={},root=false){
    const id=++seq
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{pending.delete(id);reject(Error('No reply '+method))},12000)
      pending.set(id,m=>{clearTimeout(timer);m.error?reject(Error(method+' '+m.error.message)):resolve(m.result)})
      proc.stdio[3].write(JSON.stringify({id,method,params,sessionId:root?undefined:session})+'\0')
    })
  }
  async function read(expression){
    const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
    return r.result.value
  }
  async function until(expression,max=7000){
    const start=performance.now()
    while(performance.now()-start<max){
      const value=await read(expression).catch(e=>{if(!/context|navigat/i.test(e.message))throw e})
      if(value)return value
      await wait(20)
    }
    throw Error('未等到 '+expression.slice(0,120))
  }
  async function point(selector,x=.5,y=.5,scroll=false) {
    const q=JSON.stringify(selector)
    if(scroll){await read('document.querySelector('+q+').scrollIntoView({block:"center",behavior:"instant"})');await wait(100)}
    const b=await read('(()=>{let e=document.querySelector('+q+'),b=e.getBoundingClientRect(),x=b.x+b.width*'+x+',y=b.y+b.height*'+y+';return {x,y,hit:e.contains(document.elementFromPoint(x,y)),w:b.width,h:b.height}})()')
    assert(b.hit&&b.w&&b.h,selector+' 无法命中 '+JSON.stringify(b))
    return {x:b.x,y:b.y}
  }
  const touch=(type,...ps)=>send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:ps.map((p,i)=>({...p,id:i+1}))})
  async function tap(selector,scroll=false) {
    const p=await point(selector,.5,.5,scroll)
    await touch('Start',p);await wait(32);await touch('End')
  }
  const key=(code,down)=>send('Input.dispatchKeyEvent',{type:down?'rawKeyDown':'keyUp',code,
    key:code==='Space'?' ':code==='KeyP'?'p':code,
    windowsVirtualKeyCode:{Space:32,KeyP:80,Tab:9,Enter:13,Home:36,ArrowRight:39,ArrowUp:38,ArrowLeft:37,ArrowDown:40}[code]})
  async function press(code){await key(code,true);await key(code,false)}
  async function shot(name){
    const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
    if(output)await writeFile(join(output,name+'.png'),Buffer.from(data,'base64'),{flag:'wx'})
  }
  async function download(selector,file){
    const index=downloads.length
    await tap(selector,true)
    for(let i=0;i<180;i++){
      const d=downloads[index]
      if(d?.state==='completed'){
        assert.equal(basename(d.suggestedFilename),d.suggestedFilename)
        assert.match(d.suggestedFilename,/\.html$/)
        const bytes=await readFile(join(profile,d.suggestedFilename))
        await writeFile(file,bytes,{flag:'wx'})
        return {name:d.suggestedFilename,sha256:sha(bytes),size:bytes.length}
      }
      if(d?.state==='canceled')break
      await wait(50)
    }
    throw Error('下载未完成 '+selector)
  }
  try{
    const version=(await send('Browser.getVersion',{},true)).product
    const {targetInfos}=await send('Target.getTargets',{},true)
    session=(await send('Target.attachToTarget',{targetId:targetInfos.find(t=>t.type==='page').targetId,flatten:true},true)).sessionId
    await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:profile,eventsEnabled:true},true)
    for(const domain of ['Page','Runtime','Network'])await send(domain+'.enable')
    await send('Fetch.enable',{patterns:['http://*','https://*'].map(urlPattern=>({urlPattern}))})
    if(offline)await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    await send('Emulation.setDeviceMetricsOverride',{width:360,height:740,deviceScaleFactor:1,mobile:true})
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
    const go=url=>send('Page.navigate',{url})
    await run({version,go,read,until,point,touch,tap,key,press,shot,download,errors,blocked})
    assert.deepEqual(errors,[]);assert.deepEqual(blocked,[])
  } catch(e){
    console.error('页面',await read('document.body.innerText.slice(0,460)').catch(()=>''),errors,blocked)
    await shot('issue-'+basename(profile)).catch(()=>{})
    throw e
  } finally {
    await send('Browser.close',{},true).catch(()=>{})
    await closed
  }
}
export async function isolated(fn) {
  const temp=await mkdtemp(join(dir,'local-run-'))
  try {await fn(temp)}
  finally{
    if(dirname(await realpath(temp))===dir&&basename(temp).startsWith('local-run-'))
      await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:150})
  }
}
