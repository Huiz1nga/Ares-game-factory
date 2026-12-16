import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {begin,source,tested,hash,destination,root} from './browser.mjs'
import {observe,state} from './state.mjs'
const [label,kind,bundle,sizes='320x568,390x844,667x375,480x320,844x390,568x320,1440x900',keys=tested.join(','),mode='goals']=process.argv.slice(2)
const offline=kind==='offline',edge=mode.endsWith('edge')||mode.endsWith('exit'),compact=mode.startsWith('candidate')
assert.ok(offline||kind==='forge')
const files=JSON.parse(await readFile(new URL('report.json',destination(bundle))))
const {dir,browser,data,save,open}=await begin(label)
Object.assign(data,{kind,mode,bundle})
async function prepare(io,c){
  const {engine}=c,{go,p,activate}=io,file=files.cases.find(f=>f.engine===engine)
  if(offline){
    const html=new URL(file.filename,destination(bundle))
    assert.equal(hash(await readFile(html)),file.sha256)
    c.sha256=file.sha256
    await go(html.href,'.zcplay[data-state=ready]')
  }else{
    await go(source+'/studio/forge/?mode='+engine,'.zcplay[data-state=ready]')
    if(!['old-upper','old-edge'].includes(mode)){
      await activate('#challenge')
      await p.waitForSelector('.zc-goal')
      assert.equal(await p.locator('#challenge').getAttribute('aria-pressed'),'true')
    }
  }
  c.expected=mode.startsWith('old-')?null:file.target
  c.goal={story:[713,474],deck:[480,332],idle:[132,463],workshop:[130,393]}[engine]
}
async function run(io,c){
  const {p,touch,activate,wait}=io
  const snap=()=>p.evaluate(state)
  const picture=async phase=>{
    const frame=c.engine+'-'+c.width+'x'+c.height+'-'+phase+'.png'
    const bytes=await p.locator('.zcplay').screenshot({timeout:3500})
    await writeFile(new URL(frame,dir),bytes)
    c.images.push({frame,sha256:hash(bytes),time:new Date().toISOString()})
  }
  const tap=async ([x,y])=>touch?p.touchscreen.tap(x,y):p.mouse.click(x,y)
  const hit=async b=>{await tap(b.xy);await wait()}
  await p.addInitScript(observe)
  await prepare(io,c)
  if(compact){
    const css=await readFile(new URL('goals.css',import.meta.url),'utf8')
    await p.addStyleTag({content:css})
    data.candidate=hash(css)
    await wait()
  }
  await p.locator('.zcplay').scrollIntoViewIfNeeded()
  c.opening=await snap()
  if(touch){
    await activate('.zcplay [data-full]')
    await p.waitForFunction(()=>document.fullscreenElement!==null||!!document.querySelector('.zcplay.zcmobile'))
    await wait()
  }else await p.locator('.zcplay').scrollIntoViewIfNeeded()
  c.ready=await snap()
  await picture('ready')
  if(edge||mode==='old-edge'){
    const b=(await snap()).buttons
    c.resetProbe=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.className,b.reset.xy)
    if(!mode.endsWith('exit'))await hit(b.reset)
    c.atReset=await snap()
    const f=c.atReset.buttons.full
    const position=f.xy
    c.exitPoint=position
    await tap(position)
    await wait()
    c.afterExit=await snap()

    return
  }
  const start=(await snap()).buttons.start
  assert.ok(start?.center,'start inaccessible')
  const tapAt=mode.endsWith('upper')?[start.x+start.w*.25,start.y+4]:start.xy
  c.tapAt=tapAt
  await tap(tapAt)
  await p.waitForTimeout(95)
  await tap(tapAt)
  await p.waitForTimeout(38)
  c.repeated=await snap()
  assert.equal(c.repeated.status,'playing')
  if(mode.endsWith('upper'))await picture('double')
  const ix=c.ready.history.length
  const contacts=c.repeated.history.slice(ix).filter(e=>e.type==='pointerdown')
  c.accidental=!!(c.repeated.marker||contacts.length!==2||contacts[0].role!=='start'||
      c.repeated.history.slice(ix).some(e=>e.type==='held'))
  c.delay=contacts[1]?.ms-contacts[0]?.ms
  c.shift=Math.max(...['x','y','w','h'].map(k=>Math.abs(c.ready.frame[k]-c.repeated.frame[k])))
  const {x,y,w,h}=c.repeated.frame
  const [u,v]=c.goal
  const point=[x+w*u/960,y+h*v/540]
  await tap(point);await wait()
  const direct=await snap()
  const marker=direct.marker?.xy
  c.direct={point,marker,delta:marker?Math.round(Math.hypot(point[0]-marker[0],point[1]-marker[1])*10)/10:null,
    contact:direct.history.filter(e=>e.type==='pointerdown').at(-1)}
  await p.waitForTimeout(360)
  c.play=await snap()
  await picture('play')
  if(touch&&c.engine==='story'){
    await hit(c.play.buttons.action)
    await p.waitForTimeout(320)
  }
  const key=async name=>{
    const index=(await snap()).history.length
    if(touch)await hit((await snap()).buttons[name])
    else {await p.keyboard.press(name==='action'?'Space':'ArrowRight');await wait()}
    await p.waitForTimeout(160)
    const s=await snap()
    return {key:name,history:s.history.slice(index),score:s.score,hint:s.hint}
  }
  c.keys=[await key('right'),await key('action')]
  c.beforePause=await snap()
  await hit(c.beforePause.buttons.pause)
  c.paused=await snap()
  if(c.paused.status==='paused'){
    await picture('paused')
    if(c.paused.buttons.start.center)await hit(c.paused.buttons.start)
    else c.inaccessibleContinue=true
  }
  c.resumed=await snap()
  if(c.resumed.buttons.reset?.center)await hit(c.resumed.buttons.reset)
  else c.inaccessibleReset=true
  c.reset=await snap()
  if(touch){
    if(c.reset.buttons.full?.center)await hit(c.reset.buttons.full)
    else c.inaccessibleExit=true
    await wait()
    c.exited=await snap()
    if(c.exited.full!=='inline'){
      await picture('stuck')
      // Diagnostic recovery only. This case is still reported as a failed user exit.
      await p.evaluate(()=>document.fullscreenElement?document.exitFullscreen():undefined)
      await wait()
    }
  }
}
try{
  for(const spec of sizes.split(',')){
    assert.match(spec,/^\d+x\d+$/)
    const [width,height]=spec.split('x').map(Number)
    for(const engine of keys.split(',')){
      assert.ok(tested.includes(engine))
      const row={width,height,engine,images:[],time:new Date().toISOString()}
      data.cases.push(row)
      const io=await open(width,height,offline)
      try{await run(io,row)}
      catch(e){
        row.failure=e.message.slice(0,300)
        row.detail=await io.p.evaluate(state).catch(()=>null)
        console.log('FAIL',kind,spec,engine,row.failure)
      }finally{await io.finish()}
    }
    await save()
    console.log(kind,spec,'done',data.cases.length,data.errors.slice(-2))
    if(data.cases.filter(c=>c.failure).length>=2)break
  }
}finally{await browser.close();await save()}
if(data.errors.length||data.cases.some(c=>c.failure))process.exitCode=1


