// Isolated canvas probe. Runs from an in-memory document, with no HTTP listener.
import {spawn} from 'node:child_process'
import {mkdtemp,rm,readFile,mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

const here=fileURLToPath(new URL('../',import.meta.url))
const quick=process.argv.includes('--quick')
const folder=process.argv.find(a=>a.startsWith('--save='))?.slice(7)
if(folder&&!/^[a-z0-9-]+$/.test(folder))throw Error('Use a new folder name')
const dest=folder&&path.join(here,'evidence',folder)
if(dest){await mkdir(path.dirname(dest),{recursive:true});await mkdir(dest)}
const source=await readFile(path.join(here,'index.mjs'),'utf8')
const sum=bytes=>createHash('sha256').update(bytes).digest('hex')
const b64=str=>Buffer.from(str).toString('base64')
const fixture=packed=>`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>*{margin:0}canvas{display:block;width:100vw;touch-action:none}</style>
<canvas width="960" height="540"></canvas>
<script type="module">
${packed?'const createScene=(()=>{'+source.replace('export function createScene','function createScene')+';return createScene})()':'import {createScene} from "data:text/javascript;base64,'+b64(source)+'"'}
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const input={left:false,right:false,up:false,down:false,action:false}
const keys={ArrowRight:'right',ArrowLeft:'left',Space:'action',ArrowUp:'up',ArrowDown:'down'}
for(const type of ['keydown','keyup'])addEventListener(type,e=>{if(keys[e.code])input[keys[e.code]]=type==='keydown'})
for(const type of ['touchstart','touchend','touchcancel','touchmove'])canvas.addEventListener(type,e=>{
  e.preventDefault()
  for(const key of Object.keys(input))input[key]=false
  for(const t of e.touches)input[Object.keys(input)[Math.floor(t.clientX/innerWidth*5)]]=true
},{passive:false})
let game
window.loadGame=cfg=>{game=createScene(cfg);return advance(0)}
window.advance=n=>{
  for(let i=0;i<n;i++)game.step(1/60,input)
  const s=game.snapshot()
  game.draw(ctx)
  if(JSON.stringify(s)!==JSON.stringify(game.snapshot()))throw Error('draw mutated game')
  return s
}
window.resetGame=()=>{game.reset();return advance(0)}
</script>`
const profile=await mkdtemp(path.join(here,'profile-'))
const child=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync',
    '--disable-component-update','--disable-default-apps','--no-default-browser-check','--remote-debugging-pipe',
    '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+profile,'about:blank'],
  {cwd:here,windowsHide:true,env:{...process.env,TEMP:profile,TMP:profile},stdio:['ignore','ignore','ignore','pipe','pipe']})
const exit=new Promise(resolve=>{child.once('error',resolve);child.once('exit',resolve)})
const pending=new Map(),errors=[],outside=[]
let sessionId,serial=0,buf='',mobile=false,active=''
function call(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++serial
    const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'))},15000)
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
    if(m.method==='Network.requestWillBeSent'&&/^https?:/.test(m.params.request.url))outside.push(m.params.request.url)
  }
})
async function js(expression){
  const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(result.exceptionDetails)throw Error((result.exceptionDetails.exception?.description||result.exceptionDetails.text).slice(0,320))
  return result.result.value
}
async function enter(phone){
  mobile=phone
  await call('Emulation.setDeviceMetricsOverride',{width:phone?352:960,height:phone?198:540,deviceScaleFactor:1,mobile})
  await call('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:5})
  await js('window.preceding=true')
  await call('Page.navigate',{url:'data:text/html;base64,'+b64(fixture(phone))})
  for(let i=0;i<110;i++){
    if(await js('!window.preceding&&!!window.loadGame').catch(()=>false))return
    await new Promise(done=>setTimeout(done,40))
  }
  throw Error('Component did not load '+JSON.stringify(errors).slice(0,340))
}
const shots={}
async function shot(name){
  const {data}=await call('Page.captureScreenshot',{format:'png'})
  const picture=Buffer.from(data,'base64')
  assert.equal(picture.readUInt32BE(16),mobile?352:960)
  shots[name]=sum(picture)
  if(dest)await writeFile(path.join(dest,name+'.png'),picture)
}
const codes={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',action:'Space'}
async function send(key=''){
  if(active===key)return
  if(mobile){
    if(active)await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    if(key)await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:(Object.keys(codes).indexOf(key)+.5)*70,y:105,id:0}]})
  }else{
    if(active)await call('Input.dispatchKeyEvent',{type:'keyUp',code:codes[active],key:active==='action'?' ':codes[active]})
    if(key)await call('Input.dispatchKeyEvent',{type:'keyDown',code:codes[key],key:key==='action'?' ':codes[key]})
  }
  active=key
}
const configs=[
  ['alpine','sweep','flow','normal',137],['neon','pulse','snap','hard',907],
  ['dusk','switch','weight','normal',222],['ink','sweep','weight','easy',519]
].map(([world,pattern,feel,difficulty,seed])=>({engine:'aim',world,pattern,target:5,feel,difficulty,seed}))
configs.push({...configs[1],target:7,world:'ink',seed:415})
const clean=o=>JSON.parse(JSON.stringify(o,(k,v)=>typeof v==='number'?Number(v.toFixed(6)):v))
const results=[]
async function verify(cfg){
  const label=cfg.world+(cfg.target===5?'':'-'+cfg.target)+(mobile?'-touch':'-desktop')
  const start=await js('loadGame('+JSON.stringify(cfg)+')')
  assert.deepEqual(clean(start),clean(createScene(cfg).snapshot()))
  await shot(label+'-start')
  if(quick)return
  const idle=await js('advance(3600)')
  assert.equal(idle.score,0);assert.equal(idle.status,'playing');assert.equal(idle.clicks,0)
  assert.deepEqual(await js('resetGame()'),start)
  await send('left');await js('advance(180)');await send()
  await send('up');await js('advance(170)');await send()
  let fail=start
  for(let k=0;k<start.allowance&&fail.status==='playing';k++){
    await send('action');fail=await js('advance(3)')
    await send();await js('advance(2)')
  }
  assert.equal(fail.status,'lost',label+' failure')
  assert.equal(fail.remaining,0)
  assert.deepEqual(await js('resetGame()'),start)
  const scene=createScene(cfg),driver=makeDriver(cfg)
  let s=start,keys=0
  const events=[]
  while(s.status==='playing'&&s.tick<3600){
    const key=Object.keys(driver(s,s.tick))[0]||''
    await send(key)
    const before=s.score
    if(key)keys++
    scene.step(1/60,key?{[key]:true}:{})
    s=scene.snapshot()
    const observed=await js('advance(1)')
    assert.deepEqual(clean(observed),clean(s))
    if(before!==s.score)events.push([s.tick,s.score])
    if(!s.visible&&!shots[label+'-covered']&&s.stageTick>35&&s.covers.some(l=>
        ((s.subject.x-l.x)/l.rx)**2+((s.subject.y-l.y)/l.ry)**2<.09))await shot(label+'-covered')
    if(s.ready&&!shots[label+'-green'])await shot(label+'-green')
    if(s.score===2&&s.stageTick===9)await shot(label+'-combo')
  }
  await send()
  assert.equal(s.status,'won')
  await shot(label+'-won')
  assert.deepEqual(await js('resetGame()'),start)
  results.push({config:cfg,input:mobile?'touch':'keyboard',module:mobile?'inline':'esm',keys,ticks:s.tick,
    score:s.score,clicks:s.clicks,misses:s.misses,best:s.best,events,failed:fail.status,won:s.status,reset:true,
    idle:{ticks:idle.tick,score:idle.score,status:idle.status}})
  console.log(label,s.status,s.score,s.tick,'misses',s.misses,'idle',idle.score,fail.status)
}
try{
  const version=(await call('Browser.getVersion')).product
  const {targetId}=await call('Target.createTarget',{url:'about:blank'})
  sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
  for(const name of ['Runtime','Page','Network'])await call(name+'.enable')
  for(const phone of [false,true]){
    await enter(phone)
    for(const cfg of configs)await verify(cfg)
  }
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  if(dest)await writeFile(path.join(dest,'checks.json'),JSON.stringify({version,sourceSha256:sum(source),humanEvidence:false,results,shots,errors,outside},null,2))
  console.log(version,results.length,'checks',Object.keys(shots).length,'screenshots',errors.length,'errors',outside.length,'external requests')
}finally{
  sessionId=undefined
  const timeout=setTimeout(()=>{if(child.exitCode===null)child.kill()},4000)
  await Promise.race([call('Browser.close').catch(()=>{}),exit]);await exit;clearTimeout(timeout)
  assert.equal(path.dirname(profile),path.resolve(here))
  assert.match(path.basename(profile),/^profile-[a-zA-Z0-9]+$/)
  await rm(profile,{force:true,recursive:true,maxRetries:5,retryDelay:240})
}
