// Isolated component test only. The fixture has no controls, score or distribution shell.
import {spawn} from 'node:child_process'
import {mkdtemp,rm,readFile,mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createServer} from 'node:http'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {route} from './replay.mjs'

const here=fileURLToPath(new URL('../',import.meta.url))
const quick=process.argv.includes('--quick')
const folder=process.argv.find(a=>a.startsWith('--save='))?.slice(7)
if(folder&&!/^[a-z0-9-]+$/.test(folder))throw Error('Use --save=run-01 with a new folder')
const dest=folder&&path.join(here,'evidence',folder)
if(dest){await mkdir(path.dirname(dest),{recursive:true});await mkdir(dest)}
const source=await readFile(path.join(here,'index.mjs'),'utf8')
const sum=bytes=>createHash('sha256').update(bytes).digest('hex')
const fixture=packed=>`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>*{margin:0}canvas{display:block;width:100vw;touch-action:none}</style>
<canvas width="960" height="540"></canvas>
<script type="module">
${packed?'const createScene=(()=>{'+source.replace('export function createScene','function createScene')+';return createScene})()':"import {createScene} from './index.mjs'"}
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const input={left:false,right:false,up:false,down:false,action:false}
const keys={ArrowRight:'right',ArrowLeft:'left',Space:'action',ArrowUp:'up',ArrowDown:'down'}
for(const type of ['keydown','keyup'])addEventListener(type,e=>{if(keys[e.code])input[keys[e.code]]=type==='keydown'})
for(const type of ['touchstart','touchend','touchcancel','touchmove'])canvas.addEventListener(type,e=>{
  e.preventDefault()
  input.left=input.right=input.up=input.down=input.action=false
  for(const touch of e.touches){
    input[['left','right','up','down','action'][Math.min(4,Math.floor(touch.clientX/innerWidth*5))]]=true
  }
},{passive:false})
let game
window.loadGame=cfg=>{game=createScene(cfg);return advance(0)}
window.advance=n=>{
  for(let i=0;i<n;i++)game.step(1/60,input)
  const before=JSON.stringify(game.snapshot())
  game.draw(ctx)
  if(JSON.stringify(game.snapshot())!==before)throw Error('draw mutated game')
  return game.snapshot()
}
window.resetGame=()=>{game.reset();return advance(0)}
</script>`
const server=createServer((req,res)=>{
  if(req.url==='/index.mjs')return res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'}).end(source)
  if(req.url==='/'||req.url==='/packed')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(fixture(req.url==='/packed'))
  res.writeHead(204).end()
})
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
const home='http://127.0.0.1:'+server.address().port+'/'
const profile=await mkdtemp(path.join(here,'profile-'))
const child=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync',
    '--disable-component-update','--disable-default-apps','--no-default-browser-check','--remote-debugging-pipe',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--user-data-dir='+profile,'about:blank'],
  {cwd:here,windowsHide:true,env:{...process.env,TEMP:profile,TMP:profile},stdio:['ignore','ignore','ignore','pipe','pipe']})
const exit=new Promise(resolve=>{child.once('error',resolve);child.once('exit',resolve)})
const pending=new Map(),errors=[],outside=[]
let sessionId,serial=0,buf='',mobile=false,active=[]
function call(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++serial
    const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timed out'))},12000)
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
    if(m.method==='Network.requestWillBeSent'&&!m.params.request.url.startsWith(home))outside.push(m.params.request.url)
  }
})
async function js(expression){
  const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text)
  return result.result.value
}
async function enter(phone){
  mobile=phone
  await call('Emulation.setDeviceMetricsOverride',{width:phone?390:960,height:phone?220:540,deviceScaleFactor:phone?2:1,mobile})
  await call('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:5})
  await call('Page.navigate',{url:home+(phone?'packed':'')})
  for(let i=0;i<120;i++){
    if(await js('location.href==='+JSON.stringify(home+(phone?'packed':''))+' && !!window.loadGame').catch(()=>false))return
    await new Promise(done=>setTimeout(done,50))
  }
  throw Error('Component did not load '+JSON.stringify(errors))
}
const shots={}
async function shot(name){
  const {data}=await call('Page.captureScreenshot',{format:'png'})
  const picture=Buffer.from(data,'base64')
  const hash=sum(picture)
  if(name){
    shots[name]=hash
    if(dest)await writeFile(path.join(dest,name+'.png'),picture)
  }
  return hash
}
const codes={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',action:'Space'}
async function send(input={}){
  const next=Object.keys(codes).filter(key=>input[key])
  if(active.join()===next.join())return
  if(mobile){
    if(active.length)await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    if(next.length)await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:next.map((key,id)=>({x:{left:39,right:117,up:195,down:273,action:351}[key],y:160,id}))})
  }else for(const key of Object.keys(codes)){
    if(active.includes(key)!==next.includes(key))await call('Input.dispatchKeyEvent',{type:next.includes(key)?'keyDown':'keyUp',code:codes[key],key:key==='action'?' ':codes[key]})
  }
  active=next
}
const configs=['alpine','dusk','neon','ink'].map((world,i)=>({
  engine:'traverse',world,feel:['flow','weight','snap','flow'][i],
  pattern:['sweep','pulse','switch','sweep'][i],target:3,difficulty:['normal','easy','hard','normal'][i],seed:173}))
const results=[]
async function verify(cfg){
  const label=mobile?'touch':cfg.world
  const start=await js('loadGame('+JSON.stringify(cfg)+')')
  await shot(label+'-start')
  if(quick)return
  let failed=start
  for(let j=0;j<8&&failed.status==='playing';j++){
    await send(j%2?{left:true}:{right:true})
    failed=await js('advance(510)')
  }
  assert.equal(failed.status,'lost')
  assert.equal(failed.fuel,0)
  await send()
  assert.deepEqual(await js('resetGame()'),start)
  if(label==='alpine'){
    await send({up:true,action:true})
    const collision=await js('advance(107)')
    assert.equal(collision.blocked,true)
    assert.equal(collision.score,0)
    await shot(label+'-blocked')
    await send({left:true})
    const clear=await js('advance(35)')
    assert.equal(clear.blocked,false)
    await shot(label+'-clear')
    await send()
    assert.deepEqual(await js('resetGame()'),start)
  }
  const scene=createScene(cfg)
  let s=start,draws=0
  const collected=[]
  while(s.status==='playing'&&s.tick<2400){
    const input=route(s,'spring',true),before=s.score,visits=s.visited
    const key=JSON.stringify(input)
    await send(input)
    let frames=0
    do{
      scene.step(1/60,input);frames++;s=scene.snapshot()
    }while(s.status==='playing'&&s.score===before&&s.visited===visits&&frames<16&&s.tick!==28&&JSON.stringify(route(s,'spring',true))===key)
    const observed=await js('advance('+frames+')')
    draws++
    for(const field of ['status','score','tick','visited','dashes'])assert.equal(observed[field],s[field],label+' '+field+' at '+s.tick)
    for(const field of ['x','z','fuel'])assert.ok(Math.abs(observed[field]-s[field])<1e-6,label+' '+field+' at '+s.tick+' observed '+observed[field]+' vs '+s[field])
    if(s.tick===28)await shot(label+'-dash')
    if(s.score===0&&s.charging>0&&!shots[label+'-stop'])await shot(label+'-stop')
    if(s.visited!==visits&&visits===0)await shot(label+'-spring')
    if(s.score>before){
      collected.push(s.tick)
      if(s.score===1)await shot(label+'-camp')
    }
  }
  await send()
  assert.equal(s.status,'won')
  assert.equal(s.visited,cfg.target)
  assert.deepEqual(await js('resetGame()'),start)
  results.push({input:mobile?'touch':'keyboard',module:mobile?'inline':'esm',config:cfg,failure:failed.status,
    resetStateExact:true,status:s.status,score:s.score,visited:s.visited,dashes:s.dashes,tick:s.tick,draws,collected})
  console.log(label,s.status,s.tick,s.score,s.dashes,s.visited)
}
try{
  const version=(await call('Browser.getVersion')).product
  const {targetId}=await call('Target.createTarget',{url:'about:blank'})
  sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
  for(const name of ['Runtime','Page','Network'])await call(name+'.enable')
  await enter(false)
  for(const c of configs)await verify(c)
  if(!quick){await enter(true);await verify(configs[2])}
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  if(dest)await writeFile(path.join(dest,'checks.json'),JSON.stringify({version,sourceSha256:sum(source),humanEvidence:false,results,shots,errors,outside},null,2))
  if(process.argv.includes('--record'))await writeFile(path.join(here,'evidence/final/lf-verification.json'),
    JSON.stringify({version,sourceSha256:sum(source),humanEvidence:false,results,errors,outside},null,2),{flag:'wx'})
  console.log(sum(source))
  console.log(version,'scenes',results.length,'captures',Object.keys(shots).length,'runtime errors',errors.length,'external requests',outside.length)
  console.table(results.map(({input,config,status,score,tick})=>({input,world:config.world,status,score,tick})))
}finally{
  sessionId=undefined
  const timeout=setTimeout(()=>{if(child.exitCode===null)child.kill()},4000)
  await Promise.race([call('Browser.close').catch(()=>{}),exit]);await exit;clearTimeout(timeout)
  server.close();server.closeAllConnections()
  assert.equal(path.dirname(profile),path.resolve(here))
  assert.match(path.basename(profile),/^profile-[a-zA-Z0-9]+$/)
  await rm(profile,{force:true,recursive:true,maxRetries:5,retryDelay:240})
}
