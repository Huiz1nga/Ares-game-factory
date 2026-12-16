// Only local, disposable Chrome. Never touch the user's profile, host scripts or listening service.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {mkdtempDisposableSync,writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {setTimeout as sleep} from 'node:timers/promises'
import {branches,compact,load,path,read,record,replay} from './replay.mjs'
import {fixture} from './fixture.mjs'

const origin='http://127.0.0.1:47361'
const saving=process.argv.includes('--save')
const pending=new Map()
const evidence=(file,bytes)=>{if(saving)pending.set(file,bytes)}
const temp=mkdtempDisposableSync(fileURLToPath(path('chrome-')))
const child=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--user-data-dir='+temp.path,'--disable-background-networking',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--disable-component-update',
  '--disable-default-apps','--disable-extensions','--disable-sync','--disable-crash-reporter',
  '--disable-breakpad','--no-proxy-server','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','about:blank'
],{windowsHide:true,cwd:temp.path,env:{TMP:temp.path,TEMP:temp.path},stdio:['ignore','ignore','pipe']})
let socket, sid, seq=0
const wait=new Map(), masks=[]
let last
async function connect(){
  const endpoint=await new Promise((ok,no)=>{
    let log=''
    const stop=setTimeout(()=>no(Error('Chrome startup timeout')),12000)
    child.on('error',no)
    child.stderr.on('data',d=>{
      log=(log+d).slice(-4096)
      const url=log.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[\da-f-]+)/)?.[1]
      if(url){clearTimeout(stop);ok(url)}
    })
  })
  socket=new WebSocket(endpoint)
  socket.onmessage=e=>{
    const m=JSON.parse(e.data)
    if(m.id){wait.get(m.id)?.(m);wait.delete(m.id);return}
    if(m.method==='Runtime.bindingCalled'&&m.params.name==='zc16Input'){
      const entry=JSON.parse(m.params.payload)
      if(typeof entry==='number')masks.push(entry)
      else last=entry
    }
    if(m.method==='Fetch.requestPaused'){
      const {requestId,request}=m.params
      const ok=request.url.startsWith(origin+'/')&&request.method==='GET'
      call(ok?'Fetch.continueRequest':'Fetch.failRequest',ok?{requestId}:{requestId,errorReason:'BlockedByClient'},m.sessionId).catch(()=>{})
    }
  }
  await new Promise((ok,no)=>{socket.onopen=ok;socket.onerror=no})
  console.log((await call('Browser.getVersion')).product)
}
function call(method,params={},sessionId=sid){
  return new Promise((ok,no)=>{
    const id=++seq
    const t=setTimeout(()=>{wait.delete(id);no(Error('Timeout '+method))},12000)
    wait.set(id,m=>{clearTimeout(t);if(m.error)no(Error(m.error.message));else ok(m.result)})
    socket.send(JSON.stringify({id,method,params,sessionId:sessionId||undefined}))
  })
}
async function inspect(expression){
  const r=await call('Runtime.evaluate',{expression,returnByValue:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
  return r.result.value
}
async function until(expression){
  for(let n=0;n<100;n++){
    const v=await inspect(expression)
    if(v)return v
    await sleep(100)
  }
  throw Error(expression+' not ready: '+(await inspect('document.body.innerText.slice(0,250)')))
}
async function context(offline,run){
  const {browserContextId}=await call('Target.createBrowserContext',{},null)
  try{
    const {targetId}=await call('Target.createTarget',{url:'about:blank',browserContextId},null)
    sid=(await call('Target.attachToTarget',{targetId,flatten:true},null)).sessionId
    await call('Network.enable')
    await call('Network.setCacheDisabled',{cacheDisabled:true})
    if(offline){
      await call('Network.setBlockedURLs',{urls:['http://*','https://*']})
      await call('Network.emulateNetworkConditions',{offline:true,downloadThroughput:0,uploadThroughput:0,latency:0})
    }else await call('Fetch.enable',{patterns:[{urlPattern:'http*'}]})
    await call('Emulation.setDeviceMetricsOverride',{width:420,height:820,deviceScaleFactor:1,mobile:true})
    return await run()
  }finally{
    await call('Target.disposeBrowserContext',{browserContextId},null)
    sid=undefined
  }
}
async function key(code,gap=230){
  const n={Space:32,ArrowLeft:37,ArrowRight:39,KeyP:80}[code]
  for(const type of ['rawKeyDown','keyUp']){
    await call('Input.dispatchKeyEvent',{type,code,key:code==='Space'?' ':code==='KeyP'?'p':code,windowsVirtualKeyCode:n,nativeVirtualKeyCode:n})
    await sleep(type==='rawKeyDown'?55:gap)
  }
}
async function shot(name){
  if(saving)evidence(name+'.jpg',Buffer.from((await call('Page.captureScreenshot',{format:'jpeg',quality:89})).data,'base64'))
}
async function capture(){
  await call('Page.navigate',{url:origin+'/studio/highlights/?clip=clip-89'})
  const [x,y]=await until(`(()=>{const b=document.querySelector('#clutch');if(!b?.getClientRects().length||!document.body.innerText.includes('满筐苹果'))return false;const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`)
  assert(x>0&&y>0&&x<420&&y<820)
  for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1})
  await until("document.querySelector('#stage[data-tick=\"526\"] [data-start]')===document.activeElement")
  await shot('01-source')
  // Non-pausing DevTools logpoints. Read the keyboard mask entering step and
  // the normal public snapshot rendered after it. No source or input rewriting.
  await call('Runtime.enable')
  await call('Runtime.addBinding',{name:'zc16Input'})
  await call('Debugger.enable')
  const lines=read('../../../studio/forge/runtime.mjs').split('\n')
  for(const [marker,value] of [['scene.step(dt,tap||fromBits(mask))','tap ? -1 : mask'],['guide(s)','s']]){
    const lineNumber=lines.findIndex(s=>s.trim()===marker)
    assert(lineNumber>=0,'runtime 观测点已变化')
    const r=await call('Debugger.setBreakpointByUrl',{url:origin+'/studio/forge/runtime.mjs',lineNumber,
      condition:'(globalThis.zc16Input(JSON.stringify('+value+')),false)'})
    assert(r.locations.length,'网页未绑定 '+marker)
  }
  for(const k of ['Space','ArrowLeft','ArrowLeft','Space'])await key(k)
  await key('KeyP',90)
  await until("document.querySelector('#stage .zcplay')?.dataset.state==='paused'")
  await call('Debugger.disable')
  assert(last&&masks.length,'没有录到已执行动作')
  const doc=record(masks,last)
  replay(doc)
  await shot('02-paused')
  console.log('UI',doc.tick,'+',masks.length,doc.keys,compact(last))
  return doc
}
async function friend(doc,url,code){
  await call('Page.navigate',{url})
  await until("document.querySelector('button[data-start]')?.innerText==='接手游戏'")
  assert(await inspect('!navigator.onLine'))
  const state=()=>inspect('JSON.parse(document.querySelector("output").textContent)')
  const before=await state()
  assert.deepEqual(before,replay(doc).snapshot())
  await sleep(370)
  assert.deepEqual(await state(),before,'接手前已自动推进')
  const button=await inspect("document.querySelector('button[data-start]')===document.activeElement")
  assert(button,'接手焦点缺失')
  if(code==='ArrowLeft')await shot('03-ready')
  await key(code,300)
  await key('Space',230)
  const s=await state()
  assert.deepEqual(compact(s),branches[code].want)
  await shot(code==='ArrowLeft'?'04-left':'05-right')
  console.log('offline',code,compact(s))
  return compact(s)
}
try{
  await connect()
  const doc=process.argv.includes('--capture')?await context(false,capture):load()
  replay(doc)
  const html=await fixture(doc)
  const url=pathToFileURL(temp.path+'/diagnostic.html')
  writeFileSync(url,html,{flag:'wx'})
  for(const code of Object.keys(branches))await context(true,()=>friend(doc,url.href,code))
  if(process.argv.includes('--capture'))evidence('sample.json',JSON.stringify(doc,null,0)+'\n')
  for(const [file,bytes] of pending)writeFileSync(path(file),bytes,{flag:'wx'})
}finally{
  if(socket?.readyState===1)await call('Browser.close',{},null).catch(()=>{})
  if(child.exitCode===null)await Promise.race([once(child,'exit'),sleep(2500,undefined,{ref:false})])
  if(child.exitCode===null){child.kill();await once(child,'exit')}
  socket?.close()
  temp.remove()
}
