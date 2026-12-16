import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {begin,source,tested,hash,destination,root} from './browser.mjs'
import {observe,state} from './state.mjs'
import {lookup} from '../../../../studio/highlights/model.mjs'
import {takeOver} from '../../../../studio/highlights/takeover.mjs'
import {plan,presets,defaults} from '../../../../studio/forge/all.mjs'
import {createGestures} from '../../../../studio/forge/gestures/index.mjs'

const [label,kind,bundle,sizes='667x375,568x320,844x390,480x320,320x568,480x280,426x240,320x240,1440x900',keys=tested.join(',')]=process.argv.slice(2)
const compact=process.argv[7]?.startsWith('compact')||false
const edge=['edge','compact'].includes(process.argv[7])
const clips={story:'clip-35',deck:'clip-37',settle:'clip-41'}
const offline=kind==='offline',feed=kind==='feed'
assert.ok(offline||feed||kind==='forge')
const files=offline?JSON.parse(await readFile(new URL('report.json',destination(bundle)))):null
const {dir,browser,data,save,open}=await begin(label)
data.kind=kind
data.probe=compact?'compact':edge?'edge':'primary'
if(files)data.bundle=files.label
async function prepare(io,c){
  const {engine}=c,{go,p,activate,wait,touch}=io
  const {createScene}=await import('../../../../production/forge/'+engine+'/index.mjs')
  let scene
  if(!feed){
    const {config}=plan(presets[engine],defaults)
    c.config=config
    scene=createScene(config)
    let url=source+'/studio/forge/?mode='+engine
    if(offline){
      const file=files.cases.find(f=>f.engine===engine)
      const html=new URL(file.filename,destination(bundle))
      assert.equal(hash(await readFile(html)),file.sha256)
      c.sha256=file.sha256
      url=html.href
    }
    await go(url,'.zcplay[data-state=ready]')
    c.url=offline?engine+'.html':url
  }else{
    const clip=clips[engine],entry=lookup.get(clip)
    assert.equal(entry.config.engine,engine)
    c.config=entry.config
    c.url=source+'/studio/highlights/?clip='+clip
    await go(c.url,'#take')
    await p.waitForFunction(()=>document.querySelector('#media').readyState>=2,null,{timeout:9000})
    if(!await p.locator('#media').evaluate(v=>v.paused))await activate('#toggle')
    const scrub=p.locator('#scrub')
    await scrub.scrollIntoViewIfNeeded()
    const bounds=await scrub.boundingBox()
    const x=bounds.width*(engine==='settle'?.42:engine==='deck'?.50:.64)
    if(touch)await scrub.tap({position:{x,y:bounds.height/2}})
    else await scrub.click({position:{x,y:bounds.height/2}})
    await p.waitForFunction(()=>{const v=document.querySelector('#media');return !v.seeking&&v.currentTime>0})
    await wait()
    await activate('#take')
    await p.waitForSelector('#playbox[open] .zcplay[data-state=ready]')
    const shot=await p.evaluate(()=>({seconds:document.querySelector('#media').currentTime,
      duration:document.querySelector('#media').duration,tick:+document.querySelector('#stage').dataset.tick,
      copy:document.querySelector('#goal').textContent}))
    c.takeover=shot
    const timeline=JSON.parse(await readFile(new URL('studio/highlights/'+entry.base+'timeline.json',root)))
    const expected=takeOver(createScene,entry,timeline,shot.seconds)
    scene=expected.scene
    shot.expectedTick=expected.tick
    shot.score=scene.snapshot().score
    assert.equal(shot.tick,shot.expectedTick)
    assert.ok(shot.tick>0&&shot.score>0)
    assert.ok(shot.copy.includes(shot.score+' / '+c.config.target))
  }
  // Public local scene only selects an ordinary visible target. Browser state is untouched.
  for(let i=0;i<28;i++)scene.step(1/60,{})
  const s=scene.snapshot(),g=createGestures(c.config)
  const points={story:[[713,474],[247,474]],deck:[[480,332],[199,332],[761,332]],
    settle:s.mode==='choose'?[[814,253],[814,335],[814,415],[859,490]]:[[338,296],[453,296],[223,296]]}
  c.goal=points[engine].find(([u,v])=>g.tap(u,v,s))
  assert.ok(c.goal,'no direct target')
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
    const css=await readFile(new URL('compact.css',import.meta.url),'utf8')
    await p.addStyleTag({content:css})
    data.candidate=hash(css)
    await wait()
  }
  c.opening=await snap()
  if(touch){
    await activate('.zcplay [data-full]')
    await p.waitForFunction(()=>document.fullscreenElement!==null||!!document.querySelector('.zcplay.zcmobile'))
    await wait()
  }else await p.locator('.zcplay').scrollIntoViewIfNeeded()
  c.ready=await snap()
  await picture('ready')
  if(edge){
    const b=(await snap()).buttons
    c.resetProbe=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.className,b.reset.xy)
    await hit(b.reset)
    c.atReset=await snap()
    const f=c.atReset.buttons.full
    const position=[f.xy[0],f.y+(Math.min(f.y+f.h,c.height)-f.y)/2]
    c.exitPoint=position
    await tap(position)
    await wait()
    c.afterExit=await snap()
    if(feed&&c.afterExit.full==='inline')await activate('#playbox [data-close]')
    return
  }
  const start=(await snap()).buttons.start
  assert.ok(start?.center,'start inaccessible')
  const tapAt=process.argv[7]?.endsWith('upper')?[start.x+start.w*.25,start.y+4]:start.xy
  c.tapAt=tapAt
  await tap(tapAt)
  await p.waitForTimeout(95)
  await tap(tapAt)
  await p.waitForTimeout(280)
  c.repeated=await snap()
  assert.equal(c.repeated.status,'playing')
  if(process.argv[7]?.endsWith('upper'))await picture('double')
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
  if(feed){
    c.beforeClose=await snap()
    await activate('#playbox [data-close]')
    await wait()
    const closed=await snap()
    c.closed={open:closed.open,unmounted:!await p.locator('#playbox .zcplay').count(),history:closed.history.slice(-4)}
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
