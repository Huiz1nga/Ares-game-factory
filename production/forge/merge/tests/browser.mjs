import {makeMissDriver} from './miss.mjs'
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
const labels=[]
const renderText=ctx.fillText.bind(ctx)
ctx.fillText=(value,...args)=>{
  if(/NaN|undefined|Infinity/.test(value))throw Error('Invalid text '+value)
  labels.push(value)
  renderText(value,...args)
}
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
  labels.length=0
  game.draw(ctx)
  if(!labels.includes(String(s.remaining)))throw Error('Displayed remaining moves incorrect')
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
  ['alpine','sweep','flow','normal',137,5],['neon','pulse','snap','hard',907,7],
  ['dusk','switch','weight','normal',222,3],['ink','sweep','weight','easy',519,3],['ink','pulse','weight','easy',519,5]
].map(([world,pattern,feel,difficulty,seed,target])=>({engine:'merge',world,pattern,target,feel,difficulty,seed}))
const results=[]
async function verify(cfg){
  const label=cfg.world+(cfg.world==='ink'&&cfg.pattern==='pulse'?'-path':'')+(mobile?'-touch':'-desktop')
  const start=await js('loadGame('+JSON.stringify(cfg)+')')
  const game=createScene(cfg)
  assert.deepEqual(start,game.snapshot())
  await shot(label+'-start')
  if(quick)return
  const idle=await js('advance(3600)')
  assert.equal(idle.score,0);assert.equal(idle.status,'playing');assert.equal(idle.moves,0)
  assert.ok(idle.suggested.length>=2)
  if(!mobile&&cfg.world==='alpine')await shot(label+'-hint')
  async function run(play,good){
    game.reset()
    assert.deepEqual(await js('resetGame()'),start)
    let s=start
    const events=[]
    while(s.status==='playing'&&s.tick<2200){
      const input=play(s,s.tick)
      const key=Object.keys(input)[0]||''
      await send(key)
      const before=s.moves
      game.step(1/60,input);s=game.snapshot()
      const actual=await js('advance(1)')
      assert.deepEqual(actual,s)
      if(before!==s.moves)events.push({tick:s.tick,score:s.score,chain:s.chain,earned:s.earned,event:s.event})
      let stage=''
      if(good){
        if(s.selection.length===(cfg.pattern==='pulse'?3:1))stage='pick'
        if(s.animating&&s.animationLeft===7&&s.moves>=1)stage='motion'
        if(s.animating&&s.chain>=2&&s.animationLeft===s.turnFrames+9)stage='chain'
        if(!s.animating&&s.status==='playing'&&s.score>0)stage='progress'
      }
      if(stage&&!shots[label+'-'+stage])await shot(label+'-'+stage)
    }
    await send()
    assert.notEqual(s.status,'playing')
    if(good){assert.equal(s.status,'won');await shot(label+'-won')}
    else if(s.status==='lost')assert.equal(s.remaining,0)
    return {status:s.status,score:s.score,moves:s.moves,limit:s.limit,ticks:s.tick,best:s.best,refills:s.refills,events}
  }
  const poor=await run(makeMissDriver(),false),win=await run(makeDriver(cfg),true)
  assert.deepEqual(await js('resetGame()'),start)
  results.push({config:cfg,input:mobile?'touch':'keyboard',module:mobile?'inline':'esm',poor,win,reset:true,
    idle:{ticks:idle.tick,score:idle.score,status:idle.status}})
  console.log(label,win.status,win.score,win.ticks,'idle',idle.score,'poor',poor.status,poor.score)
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
  if(!quick)for(const input of ['keyboard','touch'])for(const name of ['sweep','switch','pulse'])assert.ok(results.some(r=>r.input===input&&r.config.pattern===name&&r.poor.status==='lost'))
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
