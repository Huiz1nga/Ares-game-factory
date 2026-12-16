// Extract unannotated 960x540 canvases. The test document has no UI or network.
import {spawn} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
import {readFile,writeFile,mkdtemp,realpath,rm} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {dirname,basename,join} from 'node:path'
import assert from 'node:assert/strict'

const dir=fileURLToPath(new URL('.',import.meta.url))
const moduleURI=async path=>'data:text/javascript;base64,'+(await readFile(new URL('../../../'+path,import.meta.url))).toString('base64')

// Windows GUI builds may return an empty stdout for --dump-dom. Use a private
// inherited pipe without opening a port or attaching to an existing session.
async function capture(executable,temp,file){
  const child=spawn(executable,['--headless=new','--disable-background-networking','--disable-component-update',
    '--no-first-run','--disable-extensions','--disable-sync','--no-default-browser-check',
    '--user-data-dir='+join(temp,'profile'),'--remote-debugging-pipe','about:blank'],
    {windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']})
  let seq=0,buf='',sessionId
  const wait=new Map(),errors=[]
  const closed=new Promise(resolve=>child.once('exit',resolve))
  child.stdio[4].setEncoding('utf8')
  child.stdio[4].on('data',str=>{
    buf+=str
    for(let i;(i=buf.indexOf('\0'))>=0;){
      const msg=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1)
      if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.text)
      if(msg.id)wait.get(msg.id)?.(msg)
    }
  })
  function send(method,params={},session=sessionId){
    const id=++seq
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error(method+' 超时')),10000)
      wait.set(id,m=>{clearTimeout(timer);wait.delete(id);m.error?reject(Error(m.error.message)):resolve(m.result)})
      child.stdio[3].write(JSON.stringify({method,params,id,sessionId:session||undefined})+'\0')
    })
  }
  try{
    const {targetInfos}=await send('Target.getTargets')
    const targetId=targetInfos.find(t=>t.type==='page').targetId
    sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId
    await send('Runtime.enable')
    await send('Network.enable')
    await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    await send('Page.navigate',{url:pathToFileURL(file).href})
    for(let i=0;i<75;i++){
      await sleep(80)
      assert.deepEqual(errors,[])
      const {result}=await send('Runtime.evaluate',{expression:"!navigator.onLine && document.getElementById('receipt')?.textContent",returnByValue:true})
      if(result.value)return JSON.parse(result.value)
    }
    throw Error('没有收到生产画布')
  }finally{
    await send('Browser.close',{},null).catch(()=>{})
    await closed
  }
}

export async function render(config,point,branches,reference=[]){
  const executable=[process.env.FORGE_CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/chromium'].find(x=>x&&existsSync(x))
  assert.ok(executable,'需要 Chrome 或 FORGE_CHROME 指向本机 Chromium')
  const root=await realpath(dir),temp=await mkdtemp(join(root,'temp-'))
  try{
    const file=join(temp,'verify.html')
    const html=`<!doctype html><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:">
<canvas width="960" height="540"></canvas><pre id="receipt"></pre>
<script type="module">
import {createScene} from "${await moduleURI('production/forge/survive/index.mjs')}"
import {wrapGoal} from "${await moduleURI('production/goals/index.mjs')}"
import {decorate} from "${await moduleURI('studio/forge/finish.mjs')}"
import {batonKit} from "${await moduleURI('studio/highlights/portable/baton.mjs')}"
const create=decorate(wrapGoal(createScene)),kit=batonKit()
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const {config,point,branches}=${JSON.stringify({config,point,branches})}
const outputs=[[],...branches].map(runs=>{
  const {scene}=kit.open(create,config,point)
  ctx.clearRect(0,0,960,540)
  scene.draw(ctx)
  for(const [m,n] of runs){
    const keys={left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}
    for(let tick=0;tick<n;tick++)scene.step(1/60,keys)
  }
  const state=scene.snapshot()
  scene.draw(ctx)
  if(JSON.stringify(state)!==JSON.stringify(scene.snapshot()))throw Error('draw changed state')
  const {x,y,hp,score,wind,gold,hits,blocks,shield,speed,radius,event,status}=state
  return {state:{x,y,hp,score,wind,gold,hits,blocks,shield,speed,radius,event,status},png:canvas.toDataURL('image/png').split(',')[1]}
})
// Decode the recorded PNGs in Chromium. Compare raw pixels independently of
// PNG encoding, timing counters, labels and the saved file hashes.
const earlier=${JSON.stringify(reference)}
async function pixels(png){
  const bytes=Uint8Array.from(atob(png),c=>c.charCodeAt(0))
  const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
  const c=document.createElement('canvas')
  c.width=960;c.height=540
  const dest=c.getContext('2d')
  dest.drawImage(image,0,0);image.close()
  return dest.getImageData(0,0,c.width,c.height).data
}
const differences=[]
for(const [i,old] of earlier.entries()){
  const a=await pixels(old),b=await pixels(outputs[i].png)
  let changed=0,strong=0,absolute=0
  for(let j=0;j<a.length;j+=4){
    let largest=0
    for(let k=j;k<j+4;k++){
      const error=Math.abs(a[k]-b[k])
      largest=Math.max(largest,error);absolute+=error
    }
    if(largest)changed++
    if(largest>8)strong++
  }
  differences.push({changed,strong,mean:absolute/a.length})
}
document.getElementById('receipt').textContent=JSON.stringify({agent:navigator.userAgent,outputs,differences})
</script>`
    await writeFile(file,html,{flag:'wx'})
    return await capture(executable,temp,file)
  }finally{
    const resolved=await realpath(temp)
    if(dirname(resolved)===root&&basename(resolved).startsWith('temp-'))await rm(resolved,{recursive:true,force:true,maxRetries:4,retryDelay:200})
  }
}
