// Isolated Chrome, local modules only. The DevTools pipe never binds a port.
import {spawn} from 'node:child_process'
import {mkdtemp,rm,mkdir} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const here=path.resolve(fileURLToPath(new URL('./',import.meta.url)))
export async function launch(callback){
const work=await mkdtemp(path.join(here,'zaochang-two-shifts18-'))
const profile=path.join(work,'chrome')
await mkdir(profile)
const child=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [process.env.CHROME?'--headless=new':'--headless','--enable-automation','--disable-gpu','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync',
    '--disable-component-update','--disable-default-apps','--no-default-browser-check','--remote-debugging-pipe',
    '--user-data-dir='+profile,'about:blank'],
  {cwd:work,windowsHide:true,env:{...process.env,TEMP:profile,TMP:profile},stdio:['ignore','ignore','ignore','pipe','pipe']})
const exit=new Promise(resolve=>{child.once('error',resolve);child.once('exit',resolve)})
const pending=new Map(),errors=[],outside=[],http=[]
const orchard='http://127.0.0.1:47361/studio/orchard/'
const local=['market16/market.mjs','market16/scene.mjs','two-shifts18/play.html','two-shifts18/main.mjs',
  'two-shifts18/page.mjs','two-shifts18/shifts.mjs','two-shifts18/ui.mjs','decision17/theme.mjs'].map(name=>orchard+name)
let sessionId,serial=0,buf=''
function call(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++serial
    const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'))},method==='Browser.getVersion'?16000:45000)
    pending.set(id,m=>{clearTimeout(timer);if(m.error)reject(Error(JSON.stringify(m.error)));else resolve(m.result)})
    child.stdio[3].write(JSON.stringify({method,id,params,sessionId})+'\0')
  })
}
child.stdio[4].setEncoding('utf8').on('data',chunk=>{
  buf+=chunk
  while(buf.includes('\0')){
    const n=buf.indexOf('\0'),m=JSON.parse(buf.slice(0,n));buf=buf.slice(n+1)
    if(m.id){pending.get(m.id)?.(m);pending.delete(m.id);continue}
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)
    if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url)){
      const url=m.params.request.url
      http.push(url)
      if(!local.includes(url))outside.push(url)
    }
  }
})
async function js(expression){
  const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(result.exceptionDetails)throw Error((result.exceptionDetails.exception?.description||result.exceptionDetails.text).slice(0,320))
  return result.result.value
}

try{
  const version=(await call('Browser.getVersion')).product
  const {targetId}=(await call('Target.getTargets')).targetInfos.find(t=>t.type==='page'&&t.url==='about:blank')
  sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
  for(const name of ['Runtime','Page','Network'])await call(name+'.enable')
  const invoke=(fn,...args)=>js('('+fn.toString()+')(...'+JSON.stringify(args)+')')
  await callback({work,version,invoke,js,call,errors,outside,http})
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
}finally{
  sessionId=undefined
  const timeout=setTimeout(()=>{if(child.exitCode===null)child.kill()},4000)
  await Promise.race([call('Browser.close').catch(()=>{}),exit]);await exit;clearTimeout(timeout)
  assert.equal(path.dirname(work),path.resolve(here))
  assert.match(path.basename(work),/^zaochang-two-shifts18-[a-zA-Z0-9]+$/)
  await rm(work,{force:true,recursive:true,maxRetries:5,retryDelay:240})
}
}
