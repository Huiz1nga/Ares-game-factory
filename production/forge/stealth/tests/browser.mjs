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
  ['alpine','sweep','normal','flow',382],['neon','pulse','hard','snap',75],
  ['dusk','switch','normal','weight',197],['ink','switch','easy','flow',3391]
].map(([world,pattern,difficulty,feel,seed])=>({engine:'stealth',world,pattern,target:world==='alpine'?5:world==='neon'?7:3,difficulty,feel,seed}))
const results=[]
const clean=x=>JSON.parse(JSON.stringify(x,(k,v)=>typeof v==='number'?Number(v.toFixed(6)):v))
function idleInLight(s){
  if(s.moving||s.stunned||s.wait)return {}
  const y=s.lamps[0].side===1?0:s.rows-1
  if(s.y!==y)return s.y>y?{up:true}:{down:true}
  if(s.x<2)return {right:true}
  return {}
}
async function verify(cfg){
  const label=cfg.world+(mobile?'-touch':'-desktop')
  const start=await js('loadGame('+JSON.stringify(cfg)+')')
  const game=createScene(cfg)
  assert.deepEqual(clean(start),clean(game.snapshot()))
  await shot(label+'-start')
  if(quick)return
  const idle=await js('advance(3600)')
  assert.equal(idle.score,0);assert.equal(idle.status,'playing');assert.equal(idle.maxLives,idle.lives)
  const driver=makeDriver(cfg)
  let checks=0
  async function run(play,want){
    game.reset()
    assert.deepEqual(await js('resetGame()'),start)
    let s=start,n=0
    const events=[]
    async function flush(){
      if(!n)return
      const actual=await js('advance('+n+')')
      assert.deepEqual(clean(actual),clean(s));n=0;checks++
    }
    while(s.status==='playing'&&s.tick<3600){
      const input=play(s,s.tick)
      const key=Object.keys(input)[0]||''
      if(key!==active){await flush();await send(key)}
      game.step(1/60,input);s=game.snapshot();n++
      if(s.eventTick===s.tick)events.push([s.tick,s.event,s.x,s.y])
      let test=''
      if(want==='won'){
        if(s.rest===7)test='stamp'
        else if(s.event==='mail'&&s.score===1&&s.tick-s.eventTick===7)test='mail'
        else if(s.pattern==='pulse'&&s.lamps.some(l=>l.state==='warning')&&s.x===4)test='warning'
        else if(s.pattern==='sweep'&&s.lamps[0].state==='away'&&s.x===1&&s.moving)test='pass'
        else if(s.steps===1&&s.next?.frame===5)test='moving'
      }else if(s.alarm>1&&s.status==='playing')test='light'
      if(test&&shots[label+'-'+test])test=''
      if(test||n>=6)await flush()
      if(test)await shot(label+'-'+test)
    }
    await flush();await send()
    assert.equal(s.status,want)
    if(want==='won'){
      assert.equal(s.exposed,0)
      await shot(label+'-won')
    }
    return {status:s.status,score:s.score,lives:s.lives,ticks:s.tick,steps:s.steps,exposed:s.exposed,events}
  }
  const fail=await run(idleInLight,'lost'),win=await run(driver,'won')
  assert.deepEqual(await js('resetGame()'),start)
  results.push({config:cfg,input:mobile?'touch':'keyboard',module:mobile?'inline':'esm',checks,fail,win,reset:true,
    idle:{ticks:idle.tick,score:idle.score,status:idle.status,lives:idle.lives}})
  console.log(label,win.status,win.score,win.ticks,'idle',idle.score,fail.status,checks)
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
