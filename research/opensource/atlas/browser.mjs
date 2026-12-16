// 仅在临时配置中运行本机 Edge，读取 file 页面。无包依赖，无现有浏览器会话。
import {spawn} from 'node:child_process'
import {writeFileSync,mkdirSync,mkdtempSync,existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {strict as assert} from 'node:assert'
const root=new URL('./',import.meta.url),scratch=new URL('../../../.local/atlas-work/',root)
mkdirSync(scratch,{recursive:true})
const bin=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
assert(bin,'需要本机 Edge')
const profile=mkdtempSync(fileURLToPath(new URL('browser-',scratch)))
const proc=spawn(bin,['--headless=new','--no-first-run','--disable-sync','--disable-extensions','--disable-background-networking','--disable-default-apps','--disable-component-update','--disable-features=msEdgeSidebarV2,msEdgeFirstRunExperience','--user-data-dir='+profile,'--remote-debugging-port=0','about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']})
let sock
const timeout=setTimeout(()=>{proc.kill();process.exit(2)},60000)
try{
 const port=await new Promise((resolve,reject)=>{
  proc.stderr.on('data',data=>{const m=String(data).match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);if(m)resolve(m[1])})
  proc.on('error',reject);proc.on('exit',code=>{if(code)reject(Error('浏览器退出 '+code))})
  const timer=setInterval(()=>{
   if(!existsSync(profile+'/DevToolsActivePort'))return
   const port=readFileSync(profile+'/DevToolsActivePort','utf8').split(/\r?\n/)[0]
   if(/^\d+$/.test(port)){clearInterval(timer);resolve(port)}
  },100);timer.unref()
 })
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 sock=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
 await new Promise((resolve,reject)=>{sock.onopen=resolve;sock.onerror=reject})
 const pending=new Map(),errors=[],remote=[]
 let id=0
 sock.onmessage=event=>{
  const m=JSON.parse(event.data)
  if(m.id){const [resolve,reject]=pending.get(m.id);pending.delete(m.id);if(m.error)reject(Error(m.error.message));else resolve(m.result)}
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description)
  if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))remote.push(m.params.request.url)
 }
 const cdp=(method,params={})=>new Promise((resolve,reject)=>{pending.set(++id,[resolve,reject]);sock.send(JSON.stringify({id,method,params}))})
 const evaluate=async expression=>{
  const d=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(d.exceptionDetails)throw Error(d.exceptionDetails.exception?.description)
  return d.result.value
 }
 for(const area of ['Page','Network','Runtime'])await cdp(area+'.enable')
 const show=async(hash='',url=new URL('index.html',root))=>{
  const loaded=new Promise(resolve=>{const cb=e=>{if(JSON.parse(e.data).method==='Page.loadEventFired'){sock.removeEventListener('message',cb);resolve()}};sock.addEventListener('message',cb)})
  await cdp('Page.navigate',{url:url.href+hash});await loaded
  await evaluate('document.fonts.ready.then(()=>true)')
 }
 const size=(width,height)=>cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<700})
 const capture=async file=>{
  const shot=await cdp('Page.captureScreenshot',{format:'png',fromSurface:true})
  writeFileSync(new URL(file,root),Buffer.from(shot.data,'base64'))
 }
 await size(1366,940);await show()
 const check=async code=>{const passed=await evaluate(code);assert.equal(passed,true,code+' failed, returned '+JSON.stringify(passed))}
 await check('document.documentElement.lang==="zh-CN"&&document.querySelector("h1").textContent==="机制索引"&&document.querySelectorAll(".repo").length===15')
 await check('document.querySelector("#count").textContent.startsWith("415 /")')
 await capture('desktop.png')
 const result={widths:[],stages:{},guides:[],checkedLocalPages:0}
 for(const [w,h] of [[1366,940],[820,1024],[390,844],[360,800],[320,780]]){
  await size(w,h)
  await check('document.documentElement.scrollWidth===document.documentElement.clientWidth')
  if(w===390)await capture('mobile.png')
  for(const [key,name] of [['harvest','加工'],['third','近裁'],['survival','候选']]){
   await evaluate('document.querySelector("[data-focus='+key+']").click()')
   await check('!document.getElementById("guide").hidden&&document.querySelector(".repo")!==null')
   await check('document.querySelector(".repo .entry").textContent.includes('+JSON.stringify(({harvest:'batch',third:'corners',survival:'draft'})[key])+')')
   await evaluate('document.querySelector(".repo summary").click()')
   await check('document.documentElement.scrollWidth===document.documentElement.clientWidth&&document.querySelector(".repo").open')
   if(w===390)result.guides.push([key,await evaluate('document.getElementById("count").textContent')])
   await evaluate('document.getElementById("clear").click()')
  }
  result.widths.push(w)
 }
 await size(1280,900)
 for(const key of ['all','source','tested','playable','adopted','lead']){
  const count=await evaluate('document.getElementById("stage-'+key+'").click();Number(document.getElementById("count").textContent.split(" ")[0])')
  result.stages[key]=count;assert(count>0)
 }
 await check('document.getElementById("clear").click(); document.getElementById("next").click(); document.getElementById("page").textContent.startsWith("2 /")')
 await check('document.getElementById("prev").click(); document.getElementById("page").textContent.startsWith("1 /")')
 await check('(()=>{const set=(k,v)=>{const f=document.getElementById(k); f.value=v;f.dispatchEvent(new Event(k==="q"?"input":"change"))};set("q","nightfall");set("topic","俯视生存");set("tags","成长与波次");set("engine","Godot");set("family","MIT 系列");document.getElementById("stage-tested").click();return document.querySelectorAll(".repo").length===1&&document.querySelector(".repo .name").textContent.includes("nightfall")})()')
 await check('document.getElementById("stage-adopted").click(); !!document.querySelector(".empty")')
 await check('document.querySelector(".reset").click(); document.querySelectorAll(".repo").length===15')
 await check('document.getElementById("stage-playable").click(); document.querySelector(".repo summary").click(); !!document.querySelector(".repo .demo a")')
 const files=await evaluate('[...new Set(JSON.parse(document.getElementById("data").textContent).demos.map(d=>d.href))]')
 for(const href of files){
  await show('',new URL(href,root))
  await check('document.body.innerText.trim().length>20&&document.documentElement.scrollWidth<=innerWidth')
  result.checkedLocalPages++
 }
 await show('#focus=third')
 await check('document.getElementById("topic").value==="第三人称移动"&&!document.getElementById("guide").hidden')
 assert.deepEqual(errors,[]);assert.deepEqual(remote,[])
 const report={...result,exceptions:errors.length,externalPageRequests:remote.length,scope:'本机 Edge，file 协议，模拟 CSS 视口。只核页面打开与索引交互，未逐局通关。'}
 console.log(JSON.stringify(report))
 writeFileSync(new URL('verification.json',root),JSON.stringify(report,null,2)+'\n')
}finally{
 if(sock?.readyState===1){sock.send(JSON.stringify({id:99999,method:'Browser.close'}));sock.close()}else proc.kill()
 clearTimeout(timeout)
}

