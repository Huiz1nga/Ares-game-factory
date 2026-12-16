// Standalone local smoke check. Spawn a throwaway headless Chrome with a private pipe, never an existing session.
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdtempSync,existsSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {once} from 'node:events'
import {resolve,dirname} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
const base=fileURLToPath(new URL('../../../.local/decisions-live/',import.meta.url))
mkdirSync(base,{recursive:true})
const exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
if(!exe)throw Error('需要本机 Chrome 或 Edge')
const tmp=mkdtempSync(resolve(base,'browser-'))
const proc=spawn(exe,['--headless=new','--remote-debugging-pipe','--disable-background-networking','--disable-extensions','--no-first-run','--no-default-browser-check','--disable-sync','--disable-component-update','--disable-gpu','--user-data-dir='+tmp,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
const closed=once(proc,'exit')
let id=0,buffer='',sessionId=''
const pending=new Map(),errors=[]
proc.stdio[4].setEncoding('utf8')
proc.stdio[4].on('data',part=>{
 buffer+=part
 while(buffer.includes('\0')){
  const i=buffer.indexOf('\0')
  const m=JSON.parse(buffer.slice(0,i))
  buffer=buffer.slice(i+1)
  if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description)
  if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push('页面报错')
  const task=pending.get(m.id)
  if(task){
   pending.delete(m.id)
   clearTimeout(task.timer)
   if(m.error)task.reject(Error(m.error.message))
   else task.resolve(m.result)
  }
 }
})
function send(method,params={},global=false){
 return new Promise((res,rej)=>{
  const m={id:++id,method,params}
  if(sessionId&&!global)m.sessionId=sessionId
  pending.set(m.id,{resolve:res,reject:rej,timer:setTimeout(()=>{pending.delete(m.id);rej(Error('timeout '+method))},10000)})
  proc.stdio[3].write(JSON.stringify(m)+'\0')
 })
}
async function run(expression){
 const {result,exceptionDetails}=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
 if(exceptionDetails)throw Error(exceptionDetails.exception?.description||exceptionDetails.text)
 return result.value
}
const size=(width,height)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
async function photo(name){
 const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
 writeFileSync(resolve(base,name+'.png'),Buffer.from(data,'base64'))
}
try{
 const {targetInfos}=await send('Target.getTargets')
 const {targetId}=targetInfos.find(x=>x.type==='page')
 ;({sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}))
 await send('Page.enable')
 await send('Runtime.enable')
 await size(1440,920)
 await send('Page.navigate',{url:new URL('index.html',import.meta.url).href})
 for(let i=0;i<100;i++){
  if(await run('document.querySelectorAll("canvas").length===2'))break
  await delay(45)
 }
 assert.deepEqual(errors,[])
 await run('document.querySelector("#end").click()')
 console.log(await run('[document.querySelector("#state").textContent,document.querySelector("#result").textContent]'))
 await photo('desk')
 for(const engine of ['story','tactics','drive','traverse','workshop','pulse','jump']){
  await run(`document.querySelector('[data-branch^="${engine}."]').click();document.querySelector('#end').click()`)
  await photo(engine)
 }
 const checks=await run(`(()=>{
  const one=s=>document.querySelector(s),click=s=>one(s).click(),txt=s=>one(s).textContent
  const pixels=()=>Array.from(document.querySelectorAll('canvas'),c=>{
   const {data}=c.getContext('2d').getImageData(0,0,960,540)
   let v=2166136261
   for(let i=0;i<data.length;i+=4)v=Math.imul(v^((data[i]<<16)+(data[i+1]<<8)+data[i+2]),16777619)
   return v>>>0
  })
  const act=(el,value)=>{el.value=value;el.dispatchEvent(new Event('change'))}
  const seek=value=>{one('#seek').value=value;one('#seek').dispatchEvent(new Event('input'))}
  const tests=[]
  for(const tab of document.querySelectorAll('nav button')){
   tab.click()
   seek(0)
   const before=pixels()
   click('#branch')
   const at=pixels()
   click('#tick')
   click('#end')
   const after=pixels(),result=txt('#result'),state=txt('#state')
   seek(0);click('#end')
   const repeat=pixels()
   const [a,b]=document.querySelectorAll('.menu select')
   act(b,'0');click('#end')
   const same=pixels(),control=txt('#state')
   act(a,'1');click('#end')
   const swap=pixels(),rev=txt('#state')
   tests.push({branch:tab.dataset.branch,before,at,after,result,state,repeat,same,control,swap,rev,ok:one('#fault').hidden})
  }
  return tests
 })()`)
 for(const x of checks){
  console.log(x.branch,x.after,x.result)
  assert.ok(x.ok,x.branch)
  assert.match(x.state,/差异已核对/)
  assert.equal(x.before[0],x.before[1])
  assert.equal(x.at[0],x.at[1])
  assert.notEqual(x.after[0],x.after[1])
  assert.deepEqual(x.repeat,x.after)
  assert.equal(x.same[0],x.same[1])
  assert.match(x.control,/两局一致/)
  assert.match(x.rev,/差异已核对/)
  assert.deepEqual(x.swap,x.after.slice().reverse())
 }
 assert.equal(checks.length,8)
 const playback=[]
 for(const check of checks){
   await run(`document.querySelector('[data-branch="${check.branch}"]').click();document.querySelector('#restart').click()`)
   const start=Date.now()
   const seen=new Set()
   let ended=false
   while(Date.now()-start<16000){
     await delay(180)
     const [frame,text,visible]=await run('[Number(document.querySelector("#seek").value),document.querySelector("#state").textContent,document.querySelector("#fault").hidden]')
     assert.ok(visible,check.branch)
     seen.add(frame)
     if(text.includes('差异已核对')){ended=true;break}
   }
   assert.ok(ended&&seen.size>=3,check.branch+' playback')
   playback.push({branch:check.branch,elapsedMs:Date.now()-start,updates:seen.size})
 }
 console.log(playback)
 await run(`document.querySelector('[data-branch="jump.sweep"]').click();document.querySelector('#settings').click();const f=document.querySelector('#form');Object.assign(f.elements.seed,{value:'2'}); f.elements.feel.value='weight';f.elements.difficulty.value='hard';f.requestSubmit();document.querySelector('#end').click()`)
 assert.ok(await run("document.querySelector('#state').textContent.includes('差异已核对')"))
 await size(390,844)
 await delay(70);await photo('phone')
 const sizes=[]
 for(const [w,h] of [[320,700],[390,844],[580,770],[768,900],[1000,720],[1280,720],[1440,920]]){
  await size(w,h)
  const result=await run(`[document.documentElement.scrollWidth,document.documentElement.scrollHeight,document.querySelector("#play").getBoundingClientRect().bottom]`)
  sizes.push([w,h,...result])
  assert.ok(result[0]<=w,'横向溢出 '+w)
 }
 await run('document.querySelector("#inspect").click()')
 assert.ok(await run('document.querySelector("#data").textContent.includes("weight")'))
 await run('document.querySelector("#close").click();document.querySelector("#shuffle").click()')
 await delay(280)
 assert.ok(await run('document.querySelector("#seedValue").textContent!=="2"&&+document.querySelector("#seek").value>0'))
 assert.deepEqual(errors,[])
 console.log({sizes,errors})
 writeFileSync(resolve(base,'browser.json'),JSON.stringify({checks,playback,sizes,errors},null,2))
}finally{
 try{await send('Browser.close',{},true)}catch{}
 await closed
 if(dirname(tmp)===resolve(base)&&tmp.startsWith(resolve(base,'browser-')))rmSync(tmp,{recursive:true,force:true,maxRetries:3})
}
