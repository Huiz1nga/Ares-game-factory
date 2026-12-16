// Isolated canvas probe. Runs from an in-memory document, with no HTTP listener.
import {spawn} from 'node:child_process'
import {mkdtemp,rm,readFile,mkdir,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {examples,cell,center,all as names,extra,patterns,config,worlds} from './scenes.mjs'
const here=fileURLToPath(new URL('../',import.meta.url))
const folder=process.argv.find(a=>a.startsWith('--save='))?.slice(7)
if(folder&&!/^[a-z0-9-]+$/.test(folder))throw Error('Use a new folder name')
const dest=folder&&path.join(here,'evidence',folder)
if(dest){await mkdir(path.dirname(dest),{recursive:true});await mkdir(dest)}
const source=await readFile(path.join(here,'index.mjs'),'utf8')
const sum=bytes=>createHash('sha256').update(bytes).digest('hex')
const b64=str=>Buffer.from(str).toString('base64')
const sources=await Promise.all(names.map(e=>readFile(new URL('../../../../production/forge/'+e+'/index.mjs',import.meta.url),'utf8')))
const modules=[source,...sources].map((code,i)=>({code,name:i?'createScene':'createGestures',as:i?'engine'+i:'gestures'}))
function fixture(packed){
  const declarations=modules.map(({code,name,as})=>packed?
    'const '+as+'=(()=>{'+code.replace('export function '+name,'function '+name)+';return '+name+'})()':
    'import {'+name+' as '+as+'} from "data:text/javascript;base64,'+b64(code)+'"').join('\n')
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>*{margin:0}canvas{display:block;width:100vw;touch-action:none}</style>
<canvas width="960" height="540"></canvas>
<script type="module">
${declarations}
const engines={${names.map((e,i)=>e+':engine'+(i+1)).join(',')}}
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
let game,a,manual,point
window.loadGame=cfg=>{
  game=engines[cfg.engine](cfg);a=gestures(cfg);manual=null;point=null
  return run(0).s
}
canvas.addEventListener('pointerup',e=>{
  if(!e.isPrimary||e.button!==0)return
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*960/r.width,y=(e.clientY-r.top)*540/r.height
  point={x,y,pointer:e.pointerType,accepted:a.tap(x,y,game.snapshot())}
})
window.addEventListener('keydown',e=>{
  a.clear()
  manual=e.code==='ArrowRight'?{right:true}:null
})
window.run=n=>{
  const frames=[]
  for(let i=0;i<n;i++){
    const s=game.snapshot(),v=manual||a.step(s)
    if(v)frames.push({frame:i,key:Object.keys(v)[0],manual:!!manual,cursor:s.cursor??s.selected})
    game.step(1/60,v||{})
    manual=null
  }
  game.draw(ctx)
  return {s:game.snapshot(),frames,point,pending:a.pending()}
}
</script>`
}
const profile=await mkdtemp(path.join(here,'profile-'))
const child=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  ['--headless','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync',
    '--disable-component-update','--disable-default-apps','--no-default-browser-check','--remote-debugging-pipe',
    '--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+profile,'about:blank'],
  {cwd:here,windowsHide:true,env:{...process.env,TEMP:profile,TMP:profile},stdio:['ignore','ignore','ignore','pipe','pipe']})
const exit=new Promise(resolve=>{child.once('error',resolve);child.once('exit',resolve)})
const pending=new Map(),errors=[],outside=[]
let sessionId,serial=0,buf='',mobile=false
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
const storyShots=process.argv.includes('--story-shots')
async function shot(name){
  if(storyShots&&!name.startsWith('story-'))return
  if(process.argv.includes('--extra-shots')&&!extra.includes(name.split('-')[0]))return
  await js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
  const {data}=await call('Page.captureScreenshot',{format:'png'})
  const picture=Buffer.from(data,'base64')
  assert.equal(picture.readUInt32BE(16),mobile?352:960)
  shots[name]=sum(picture)
  if(dest)await writeFile(path.join(dest,name+'.png'),picture)
}
const results=[],details=[]
async function tap(x,y){
  const p=mobile?{x:x*352/960,y:y*198/540}:{x,y}
  if(mobile){
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:0}]})
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }else{
    for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1})
  }
}
async function verify(cfg){
  const {engine,pattern}=cfg,mode=mobile?'touch':'mouse'
  const label=engine+'-'+pattern+'-'+mode
  const init='loadGame('+JSON.stringify(cfg)+')'
  let s=await js(init)
  await tap(6,5)
  const bad=await js('run(10)')
  assert.equal(bad.point.accepted,false,label)
  assert.deepEqual(bad.frames,[],label)
  await tap(...center(cfg,s,cell(cfg,s)))
  for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,code:'ArrowRight',key:'ArrowRight'})
  const interrupted=await js('run(40)')
  assert.equal(interrupted.point.accepted,true,label)
  assert.deepEqual(interrupted.frames.map(f=>[f.key,f.manual]),[['right',true]],label)
  s=await js(init)
  const store=storyShots?engine==='story':examples.indexOf(cfg)%3===names.indexOf(engine)%3
  if(store)await shot(label+'-start')
  const taps=[]
  for(const second of [false,true]){
    if(second&&engine==='idle'&&pattern!=='pulse')s=(await js('run(195)')).s
    const id=cell(cfg,s,second)
    const [x,y]=center(cfg,s,id)
    await tap(x,y)
    const {point,frames,s:after}=await js('run(42)')
    assert.equal(point.pointer,mode)
    assert.ok(Math.abs(point.x-x)<4&&Math.abs(point.y-y)<4,label)
    assert.equal(point.accepted,true,label)
    const acts=frames.filter(f=>f.key==='action')
    assert.equal(acts.length,1,label)
    assert.equal(acts[0].cursor,engine==='circuit'&&pattern==='pulse'?s.cols+id%s.cols:id,label)
    if(engine==='merge')assert.deepEqual(after.selection,second?[]:[id])
    else assert.equal(after.serial??after.turn,second?2:1,label)
    if(engine==='story')assert.equal(after.phase,second?'choice':'reply')
    taps.push({id,x,y,point,frames,event:after.event,phase:after.phase,serial:after.serial,turn:after.turn,
      cursor:after.cursor,selected:after.selected,selection:after.selection,score:after.score})
    s=after
    if(store&&!second)await shot(label+'-result')
  }
  const extra=await js('run(35)')
  assert.deepEqual(extra.frames,[])
  results.push({cfg,mode,packed:mobile,background:bad.point.accepted,interruption:interrupted.frames,taps})
}
async function verifyDiscrete(cfg){
  const {engine,pattern}=cfg,mode=mobile?'touch':'mouse',label=engine+'-'+pattern+'-'+mode
  const init='loadGame('+JSON.stringify(cfg)+')'
  const initial=await js(init)
  const start={settle:[122,189],quest:[713,468],
    logic:{sweep:[644,284],switch:[644,212],pulse:[152,212]}[pattern]}[engine]
  const bad={settle:[554,189],quest:[480,463],logic:[467,509]}[engine]
  const taps=[]
  async function probe([x,y],accepted=true){
    await tap(x,y)
    const queued=await js('run(0)')
    const {point}=queued
    assert.equal(point.pointer,mode)
    assert.ok(Math.abs(point.x-x)<4&&Math.abs(point.y-y)<4,label)
    assert.equal(point.accepted,accepted,label)
    assert.equal(queued.pending,accepted,label)
    const result=await js('run(34)')
    assert.equal(result.pending,false)
    const {s,frames}=result
    if(accepted)assert.ok(frames.length&&frames.filter(f=>f.key==='action').length<=1)
    else assert.deepEqual(frames,[])
    taps.push({x,y,point,queued:queued.pending,frames,phase:s.phase,serial:s.serial,turn:s.turn,event:s.event,
      cursor:s.cursor,tool:s.tool,player:s.player,mission:s.mission,score:s.score,placed:s.placed,
      removed:s.removed,active:s.active?.map(v=>v.id),last:s.last})
    return s
  }
  await probe(bad,false)
  await tap(...start)
  const during=await js(engine==='settle'?'run(6)':engine==='logic'?'run(1)':'run(2)')
  assert.equal(during.pending,true)
  for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,code:'ArrowRight',key:'ArrowRight'})
  const interrupted=await js('run(40)')
  assert.equal(interrupted.pending,false)
  assert.deepEqual(interrupted.frames.map(f=>[f.key,f.manual]),[['right',true]])
  if(engine==='settle')assert.equal(interrupted.s.mode,'map')
  if(engine==='quest')assert.equal(interrupted.s.phase,initial.phase)
  await js(init)
  if(mobile||pattern==='sweep')await shot(label+'-start')
  const first=await probe(start)
  if(engine==='settle'){
    assert.equal(first.mode,'choose');assert.equal(first.cursor,0)
    assert.equal(first.placed,0);assert.equal(first.money,initial.money)
    if(mobile||pattern==='sweep')await shot(label+'-menu')
    const built=await probe([814,333])
    assert.equal(built.placed,1);assert.equal(built.last.after,initial.options[1])
    assert.equal(built.last.id,0)
    await probe(start)
    const preview=await probe([815,425])
    assert.equal(preview.preview.kind,'remove');assert.equal(preview.removed,0)
    if(mobile||pattern==='sweep')await shot(label+'-preview')
    const keep=await probe([876,489])
    assert.equal(keep.event,'cancel')
    assert.equal(keep.removed,0);assert.deepEqual(keep.tiles,built.tiles)
  }else if(engine==='logic'){
    assert.equal(first.turn,1)
    assert.equal(first.player,{sweep:24,switch:15,pulse:9}[pattern])
    assert.equal(first.presses,1)
    if(mobile||pattern==='sweep')await shot(label+'-step')
    await probe([681,508],false)
    const undone=await probe([473,508])
    assert.equal(undone.turn,0);assert.equal(undone.rewinds,1)
    assert.equal(undone.player,initial.player);assert.deepEqual(undone.boxes,initial.boxes)
    if(pattern==='sweep'){
      const push=await probe([644,245])
      assert.equal(push.last.pushed,33)
      assert.equal((await probe([570,508])).turn,0)
    }
  }else{
    for(const i of [1,0]){
      if(!i)await js(init)
      const after=i?first:await probe([247,468])
      assert.equal(after.phase,'run');assert.equal(after.x,initial.x);assert.equal(after.jumps,0)
      if(pattern==='switch')assert.ok(after.active.some(t=>t.id===initial.options[i].id))
      else assert.equal(after.mission.decision,initial.options[i].kind)
      if(i&&(mobile||pattern==='sweep'))await shot(label+'-run')
      await probe(start,false)
    }
  }
  const idle=await js('run(40)')
  assert.deepEqual(idle.frames,[])
  results.push({cfg,mode,packed:mobile,interruption:{queued:during.pending,before:during.frames,
    after:interrupted.frames,pending:interrupted.pending},taps})
}
async function detailed(){
  const mode=mobile?'touch':'mouse'
  const line={engine:'merge',pattern:'pulse',world:'neon',target:7,seed:907,difficulty:'hard',feel:'flow'}
  let s=await js('loadGame('+JSON.stringify(line)+')')
  const record=[]
  // A rejected off-colour neighbour, an undo, then a separate confirmation.
  for(const [i,key,expected] of [[8,'action',[8]],[7,null,[8]],[9,'right',[8,9]],
      [8,'left',[8]],[9,'right',[8,9]],[15,'down',[8,9,15]],[15,'action',[]]]){
    await tap(...center(line,s,i))
    const result=await js('run(34)')
    s=result.s
    assert.equal(result.point.accepted,!!key)
    assert.deepEqual(s.selection,expected)
    assert.equal(s.moves,expected.length?0:1)
    assert.equal(result.frames.at(-1)?.key??null,key)
    assert.equal(result.frames.filter(f=>f.key==='action').length,key==='action'?1:0)
    record.push({i,point:result.point,frames:result.frames,selection:s.selection,moves:s.moves,score:s.score})
    if(expected.length===3)await shot('line-'+mode+'-selected')
  }
  assert.equal(s.score,1)
  await shot('line-'+mode+'-confirmed')
  const station={engine:'workshop',pattern:'switch',world:'dusk',target:5,seed:387,difficulty:'normal',feel:'weight'}
  s=await js('loadGame('+JSON.stringify(station)+')')
  await tap(130,389)
  s=(await js('run(36)')).s
  assert.equal(s.serial,1)
  await tap(362,397)
  const underway=await js('run(6)')
  assert.ok(underway.s.move>0)
  assert.equal(underway.s.pending,false)
  for(const type of ['keyDown','keyUp'])await call('Input.dispatchKeyEvent',{type,code:'ArrowRight',key:'ArrowRight'})
  const taken=await js('run(45)')
  assert.equal(taken.s.serial,1)
  assert.equal(taken.s.selected,2)
  assert.deepEqual(taken.frames.map(f=>[f.key,f.manual]),[['right',true]])
  details.push({mode,line,record,station,interrupt:{before:underway.frames,travel:underway.s.move,
    after:taken.frames,serial:taken.s.serial,selected:taken.s.selected}})
}
try{
  const version=(await call('Browser.getVersion')).product
  const {targetId}=await call('Target.createTarget',{url:'about:blank'})
  sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
  for(const name of ['Runtime','Page','Network'])await call(name+'.enable')
  for(const phone of [false,true]){
    await enter(phone)
    for(const cfg of examples)await verify(cfg)
    for(const [i,e] of extra.entries())for(const [j,p] of patterns.entries()){
      await verifyDiscrete(config(e,p,{world:worlds[(i+j)%4]}))
    }
    await detailed()
  }
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  const summary={version,sourceSha256:sum(source),scenes:Object.fromEntries(names.map((name,i)=>[name,sum(sources[i])])),humanEvidence:false,results,details,shots,errors,outside}
  if(dest)await writeFile(path.join(dest,'checks.json'),JSON.stringify(summary,null,2))
  console.log(version,results.length,'checks',Object.keys(shots).length,'screenshots',errors.length,'errors',outside.length,'external requests')
}finally{
  sessionId=undefined
  const timeout=setTimeout(()=>{if(child.exitCode===null)child.kill()},4000)
  await Promise.race([call('Browser.close').catch(()=>{}),exit]);await exit;clearTimeout(timeout)
  assert.equal(path.dirname(profile),path.resolve(here))
  assert.match(path.basename(profile),/^profile-[a-zA-Z0-9]+$/)
  await rm(profile,{force:true,recursive:true,maxRetries:5,retryDelay:240})
}
