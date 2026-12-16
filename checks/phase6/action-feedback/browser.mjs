// Local offline browser exercise. Chromium talks to this process over inherited pipes.
// Only the test observer reads snapshots. Inputs go through the physical event APIs.
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {readFile,mkdtemp,rm,writeFile,realpath} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {dirname,join,basename} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {gameSource,playerSource} from '../../../studio/forge/embed.mjs'

const dir=await realpath(dirname(fileURLToPath(import.meta.url)))
const before=process.argv.includes('--before'),record=before||process.argv.includes('--record')
const label=before?'before':'final'
const read=u=>readFile(u,'utf8')
const file=p=>read(new URL('../../../'+p,import.meta.url))
const encoded=(type,s)=>'data:'+type+';base64,'+Buffer.from(s).toString('base64')
const moduleURL=s=>encoded('text/javascript',s)
const prefix='forge/'
// This is a test page containing the production player, CSS, gestures and scenes.
async function documentFor(config){
  const runtime=await file('studio/'+prefix+'runtime.mjs')
  const engine=await file('production/'+prefix+config.engine+'/index.mjs')
  const script=await gameSource(engine,config,read,moduleURL)
  const player=await playerSource(runtime,config,read)
  const css=await file('studio/'+prefix+'player.css')
  return encoded('text/html;charset=utf-8',`<!doctype html><html lang="zh-CN">
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'; connect-src 'none'">
<style>body{margin:0;background:#0b151d;color:#eff6ec}main{width:min(1100px,96%);margin:3vh auto}${css}</style>
<main></main><script type="module">
import {createScene} from "${moduleURL(script)}"
import {mountPlayer,createGestures,openingPrompt} from "${moduleURL(player)}"
window.events=[]
for(const name of ['pointerdown','keydown'])addEventListener(name,e=>{
  if(e.isTrusted)events.push(e.pointerType||e.code)
},true)
mountPlayer(document.querySelector('main'),createScene,${JSON.stringify(config)},createGestures,null,openingPrompt,
  (s,state)=>{window.view={s,state}})
</script></html>`)
}
const chrome=[process.env.FORGE_CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(x=>x&&existsSync(x))
if(!chrome)throw Error('请用 FORGE_CHROME 指向本机已安装的 Chromium 可执行文件。')
const profile=await mkdtemp(join(dir,'isolated-'))
const proc=spawn(chrome,['--headless=new','--no-first-run','--no-default-browser-check','--disable-sync',
  '--disable-default-apps','--disable-extensions','--disable-background-networking','--disable-component-update',
  '--disable-breakpad','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],
  {stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
const closed=new Promise(resolve=>proc.on('exit',resolve))
let seq=0,buffer='',session
const pending=new Map(),errors=[]
proc.stdio[4].setEncoding('utf8')
proc.stdio[4].on('data',chunk=>{
  buffer+=chunk
  for(let at;(at=buffer.indexOf('\0'))>=0;){
    const m=JSON.parse(buffer.slice(0,at));buffer=buffer.slice(at+1)
    if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text)
    if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id)}
  }
})
function send(method,params={},root=false){
  const id=++seq
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{pending.delete(id);reject(Error('No reply '+method))},10000)
    pending.set(id,m=>{
      clearTimeout(timer)
      if(m.error)reject(Error(m.error.message))
      else resolve(m.result)
    })
    proc.stdio[3].write(JSON.stringify({id,method,params,sessionId:root?undefined:session})+'\0')
  })
}
async function inspect(expression){
  const answer=await send('Runtime.evaluate',{expression,returnByValue:true})
  if(answer.exceptionDetails)throw Error(answer.exceptionDetails.text+' '+expression.slice(0,70))
  return answer.result.value
}
async function until(condition){
  for(let i=0;i<160;i++){
    if(await inspect('Boolean(window.view&&('+condition+'))'))return
    await wait(16)
  }
  throw Error(condition+' '+JSON.stringify(await inspect('window.view?.s?.hint'))+' '+errors.join(','))
}
async function center(selector,x=.5,y=.5){
  return inspect('(()=>{const b=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return {x:b.x+b.width*'+x+',y:b.y+b.height*'+y+'}})()')
}
const touch=(point)=>send('Input.dispatchTouchEvent',{type:point?'touchStart':'touchEnd',touchPoints:point?[{...point,id:1}]:[]})
async function tap(selector,x,y){await touch(await center(selector,x,y));await wait(36);await touch()}
async function key(code,down){
  const num=code==='Space'?32:code==='ArrowLeft'?37:39
  await send('Input.dispatchKeyEvent',{type:down?'rawKeyDown':'keyUp',code,key:code==='Space'?' ':code,
    windowsVirtualKeyCode:num,nativeVirtualKeyCode:num})
}
async function press(code){await key(code,true);await wait(36);await key(code,false)}
const results={label,hashes:{},runs:{}}
async function save(name,data){
  if(record)await writeFile(join(dir,label+'-'+name),data,{flag:'wx'})
}
async function capture(name){
  const keys=['status','score','target','serial','selected','event','hint','detail','stamina','maxStamina','fruits',
    'stars','coins','raw','goods','penalty','produced','picked','shipped','error','available','canExecute']
  results.runs[name]=await inspect(`({offline:!navigator.onLine,width:innerWidth,height:innerHeight,events:[...events],
    hud:document.querySelector('[data-hint]').textContent,
    ...Object.fromEntries(${JSON.stringify(keys)}.map(k=>[k,view.s[k]]))})`)
  assert.ok(results.runs[name].offline)
  if(record){
    const {data}=await send('Page.captureScreenshot',{format:'png'})
    await save(name+'.png',Buffer.from(data,'base64'))
  }
  console.log(name,results.runs[name].event,results.runs[name].detail||results.runs[name].hud)
  return results.runs[name]
}
async function start(engine,mobile){
  const config={engine,pattern:engine==='workshop'?'pulse':'sweep',world:'ink',difficulty:'normal',
    seed:4216,target:5,feel:'snap'}
  await send('Emulation.setDeviceMetricsOverride',{width:mobile?390:1280,height:mobile?844:760,
    deviceScaleFactor:1,mobile})
  await send('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1})
  await send('Page.navigate',{url:await documentFor(config)})
  await until("view.state==='ready'&&document.querySelector('[data-start]')")
  if(mobile)await tap('[data-start]')
  else{
    const p=await center('[data-start]')
    for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1})
  }
  await until("document.querySelector('.zcplay').dataset.state==='playing'&&view.s.time>0")
  await wait(260)
}
const station=(id,selected=false)=>tap('canvas',[130,362,598,830][id]/960,(selected?389:397)/540)
async function workshop(mobile){
  await start('workshop',mobile)
  if(mobile)await station(1)
  else{
    await press('ArrowRight')
    await until('view.s.selected===1&&!view.s.move')
    await press('Space')
  }
  if(mobile&&before)await wait(410)
  else await until("view.s.event==='blocked'")
  const r=await capture('workshop-'+(mobile?'touch':'keyboard'))
  assert.deepEqual(r.available,[true,false,false,false])
  assert.equal(Object.hasOwn(r,'canExecute'),false)
  if(mobile&&before)assert.equal(r.serial,0)
  else {
    assert.equal(r.serial,1)
    assert.equal(r.event,'blocked')
    assert.match(r.hud,/还缺2份苹果/)
  }
  assert.deepEqual([r.raw,r.goods,r.coins,r.penalty,r.score,r.produced],[0,0,5,0,0,0])
  if(mobile&&!before){
    await station(1,true)
    await until('view.s.serial===2')
    assert.equal(await inspect('view.s.error'),r.error)
    for(const [id,ev] of [[0,'collected'],[1,'made'],[2,'sold']]){
      await station(id)
      await until("view.s.event==='"+ev+"'")
    }
    const sold=await capture('workshop-recovery')
    assert.deepEqual([sold.score,sold.produced,sold.shipped,sold.penalty],[1,1,1,0])
    assert.equal(sold.raw,sold.picked-2)
  }
  return r
}
async function quest(mobile){
  await start('quest',mobile)
  if(mobile)await tap('canvas',247/960,461/540)
  else await press('Space')
  await until("view.s.phase==='run'")
  if(mobile)await touch(await center('[data-key=right]'))
  else await key('ArrowRight',true)
  await until("view.s.event==='fruit'")
  if(mobile)await touch()
  else await key('ArrowRight',false)
  const r=await capture('quest-'+(mobile?'touch':'keyboard'))
  assert.equal(r.fruits,1)
  assert.equal(r.stamina,r.maxStamina)
  assert.equal(r.score,0)
  assert.equal(r.stars,0)
  if(before)assert.equal(r.detail,'体力 +0')
  else assert.match(r.detail,/果.*体力已满/)
  return r
}
try{
  results.browser=(await send('Browser.getVersion',{},true)).product
  const {targetId}=await send('Target.createTarget',{url:'about:blank'},true)
  session=(await send('Target.attachToTarget',{targetId,flatten:true},true)).sessionId
  for(const channel of ['Page','Runtime','Network'])await send(channel+'.enable')
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  for(const p of ['production/forge/workshop/index.mjs','production/forge/quest/index.mjs','studio/forge/gestures/index.mjs','studio/forge/runtime.mjs']){
    results.hashes[p]=createHash('sha256').update(await file(p)).digest('hex')
  }
  const a=await workshop(true),b=await workshop(false)
  if(!before)assert.equal(a.hud,b.hud)
  const x=await quest(true),y=await quest(false)
  assert.equal(x.detail,y.detail)
  assert.deepEqual(errors,[])
  await save('events.json',JSON.stringify(results,null,2)+'\n')
  console.log('ok',results.browser)
}finally{
  await send('Browser.close',{},true).catch(()=>{})
  await closed
  if(dirname(profile)===dir&&basename(profile).startsWith('isolated-')&&await realpath(profile)===profile)
    await rm(profile,{recursive:true,maxRetries:4,retryDelay:250})
}
