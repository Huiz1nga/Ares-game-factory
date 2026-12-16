// Fresh pages. No DOM scrolling or forced clicks from the point of each photograph.
import {begin,source,destination,hash} from './browser.mjs'
import {writeFile,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [label,pack,variant]=process.argv.slice(2)
const exportsData=JSON.parse(await readFile(new URL('report.json',destination(pack))))
const {dir,browser,save,open,data}=await begin(label)
async function probe(c,io){
  const {route,width,height}=c
  const {p,context,wait,activate}=io
  const session=await context.newCDPSession(p)
  const settle=async()=>{await wait();await p.waitForTimeout(320)}
  const shot=async name=>{
    const frame=route+'-'+width+'-'+name+'.png'
    const bytes=await p.screenshot()
    await writeFile(new URL(frame,dir),bytes)
    c.images.push({frame,sha256:hash(bytes),time:new Date().toISOString()})
  }
  const swipe=async (x,y,dist)=>{
    c.gestures.push({x,y,dist})
    const send=(type,dy=0)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:y-dy}]})
    await send('touchStart')
    for(let i=1;i<=10;i++){
      await p.waitForTimeout(20)
      await send('touchMove',Math.round(dist*(1-(1-i/10)**2)))
    }
    await p.waitForTimeout(140)
    await send('touchEnd')
    await settle()
  }
  const inspect=sel=>p.locator(sel).first().evaluate(el=>{
    const r=el.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2)
    const top=document.elementFromPoint(x,y)
    const box=el.closest('.sheet-body,#choose')
    return {x,y,hit:el.contains(top),coveredBy:el.contains(top)?null:top?.className||'outside',
      title:el.innerText.slice(0,42),scroll:scrollY,inner:box?.scrollTop,bounds:[r.x,r.y,r.width,r.height].map(Math.round)}
  })
  let target
  if(route==='pack'){
    const file=exportsData.cases.find(f=>f.engine==='deck')
    const url=new URL(file.filename,destination(pack))
    assert.equal(hash(await readFile(url)),file.sha256)
    await p.goto(url.href)
    target='.zcplay [data-start]'
  }else{
    await p.goto(source+'/',{waitUntil:'domcontentloaded',timeout:12000})
    await p.locator(route==='library'?'.cta a.line':'.cta a.solid').tap()
    await p.waitForURL(u=>u.pathname===(route==='library'?'/studio/':'/studio/forge/'),{waitUntil:'domcontentloaded',timeout:15000})
    if(route==='library'){
      await p.waitForSelector('#results [data-do=detail]')
      await settle()
      await activate('#results [data-do=detail]')
      await p.waitForSelector('#sheet[open] #sheet-title')
      c.title=await p.locator('#sheet-title').innerText()
      target='#sheet [data-do=use-forge][data-i="0"]'
    }else target='#list [data-choice]'
  }
  await p.waitForSelector(target)
  await settle()
  c.before=await inspect(target)
  await shot('before')
  if(!c.before.hit){
    if(route==='library'){
      const r=await p.locator('.sheet-body').boundingBox()
      c.body=r
      await swipe(Math.round(r.x+r.width*0.65),Math.floor(r.y+r.height-12),Math.floor(r.height-22))
    }else if(route==='guide') await swipe(Math.round(width*.6),height-61,156)
    else await swipe(6,height-25,Math.round(height*.6))
  }
  c.after=await inspect(target)
  await shot('after')
  if(!c.after.hit)return
  let button=c.after
  if(route==='library'&&variant==='label'){
    c.labelBefore=await inspect(target+' em')
    if(!c.labelBefore.hit){
      const r=c.body
      await swipe(Math.round(r.x+r.width*.6),Math.floor(r.y+r.height-10),Math.round(c.labelBefore.y-r.y-r.height+55))
    }
    c.labelAfter=button=await inspect(target+' em')
    await shot('label')
    if(!button.hit)return
  }
  await p.touchscreen.tap(button.x,button.y)
  await settle()
  if(route==='library'){
    c.result=await p.locator('#weave-dock').innerText()
    c.ok=c.result.includes(c.title)&&!await p.locator('#sheet').isVisible()
  }else if(route==='guide'){
    c.result=await p.locator('#choose-title').innerText()
    c.ok=c.result.includes('2 / 3')
  }else{
    c.result=await p.locator('.zcplay').getAttribute('data-state')
    c.ok=c.result==='playing'
  }
}
try{
  for(const [route,width,height] of [['library',480,320],['library',667,375],['guide',667,375],['guide',844,390],['pack',667,375],['pack',844,390]]){
    if(variant==='label'&&route!=='library')continue
    const c={route,width,height,gestures:[],images:[],time:new Date().toISOString()}
    data.cases.push(c)
    const io=await open(width,height,route==='pack')
    try{await probe(c,io)}catch(e){c.failure=e.message.slice(0,230)}
    finally{await io.finish();await save()}
    console.log(route,width,c.before?.hit,c.after?.hit,c.ok,c.failure||c.result)
  }
}finally{await browser.close();await save()}
if(data.errors.length||data.cases.some(c=>!c.ok))process.exitCode=1
