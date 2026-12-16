import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { serve } from './host.mjs'
import { source } from './build.mjs'
import { sha } from './verify-pack.mjs'
const raw=path=>readFileSync(join(source,path),'utf8')
const state=async frame=>JSON.parse(await frame.locator('#shop').getAttribute('data-state'))
const session=async page=>JSON.parse(await page.locator('#stage').getAttribute('data-session'))
const readCanvas=async frame=>Buffer.from(await frame.locator('canvas').evaluate(c=>{
  const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
  let binary=''
  for (let i=0;i<pixels.length;i+=16384)binary+=String.fromCharCode(...pixels.subarray(i,i+16384))
  return btoa(binary)
}),'base64')
function compareCanvas(actual,original) {
  assert.equal(actual.length,960*540*4)
  assert.equal(actual.length,original.length)
  let pixels=0,maxChannel=0,maxTotal=0,sum=0
  for(let i=0;i<actual.length;i+=4) {
    let diff=0
    for(let k=0;k<3;k++) {
      const delta=Math.abs(actual[i+k]-original[i+k])
      maxChannel=Math.max(maxChannel,delta)
      diff+=delta
    }
    assert.equal(actual[i+3],original[i+3])
    if (diff) pixels++
    maxTotal=Math.max(maxTotal,diff)
    sum+=diff
  }
  const meanChannel=sum/(960*540*3)
  const report={differentPixels:pixels,totalPixels:960*540,maxChannel,maxTotal,meanChannel,referenceRgbaSha256:sha(original),actualRgbaSha256:sha(actual)}
  assert(maxChannel<=8 && meanChannel<=.1,'画面差异超出允许的微小色差 '+JSON.stringify(report))
  return report
}
async function waitState(frame,expected) {
  await frame.waitForFunction(match=>{
    const s=JSON.parse(document.querySelector('#shop')?.dataset.state||'null')
    return s && Object.entries(match).every(([k,v])=>s[k]===v)
  },expected,{timeout:5000})
  return state(frame)
}
async function mounted(page,version,target,mode='play') {
  await page.waitForFunction(({version,mode})=>{
    const a=JSON.parse(document.getElementById('stage').dataset.session||'null')
    return a?.version===version && a.mode===mode && !document.getElementById('apply').disabled && document.querySelectorAll('iframe').length===1
  },{version,mode},{timeout:8000})
  const frame=page.frames().find(f=>f.parentFrame())
  await waitState(frame,{score:0,target,started:false,ready:true})
  await page.waitForFunction(()=>document.querySelector('iframe').style.height!=='')
  assert.equal(await page.locator('iframe').getAttribute('sandbox'),'allow-scripts')
  return frame
}
async function switchTo(page,old,version,target,mode='play',selector) {
  const before=await session(page)
  await page.locator(selector||'[data-version="'+version+'"]').click()
  const frame=await mounted(page,version,target,mode)
  const after=await session(page)
  assert(old.isDetached(),'旧局仍然存活')
  assert.equal(after.disposals,before.disposals+1)
  assert.equal(after.timeouts,0)
  assert.equal(page.frames().length,2)
  return frame
}
async function press(page,frame,key) {
  const before=await state(frame)
  await page.keyboard.press(key)
  return waitState(frame,{inputs:before.inputs+1,ready:true})
}
async function serveOrders(page,frame,count,hooks={}) {
  const events=[]
  const start=Date.now()
  for(let i=0;i<80;i++) {
    const s=await state(frame)
    if(s.score===count || s.status!=='playing')break
    const destination=s.goods?2:s.raw>=2?1:0
    const distance=(destination-s.selected+4)%4
    if(destination===0 && !distance && !s.cropReady)await waitState(frame,{cropReady:true})
    const key=!distance?'Space':distance===3?'ArrowLeft':'ArrowRight'
    const next=await press(page,frame,key)
    assert.equal(next.inputs,next.trusted,'出现非浏览器输入')
    assert.equal(next.selected,(s.selected+(key==='ArrowRight'?1:key==='ArrowLeft'?3:0))%4)
    if(key==='Space')assert.equal(next.serial,s.serial+1)
    events.push({key,station:next.station,score:next.score,coins:next.coins,raw:next.raw,goods:next.goods,status:next.status})
    if(next.score!==s.score && hooks[next.score])await hooks[next.score](next)
  }
  const end=await state(frame)
  assert.equal(end.score,count)
  assert.equal(end.status,count===end.target?'won':'playing')
  assert.equal(end.coins,5+5*count)
  if(end.status==='won'){
    assert(await frame.locator('#result').isVisible())
    assert.equal(await frame.locator('#summary').innerText(),'交付 '+count+' / '+count+' 单，收入 '+count*5+' 币，结余 '+end.coins+' 币')
  }
  return {elapsedMs:Date.now()-start,end,events}
}
async function layout(page,frame) {
  const host=await page.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,frames:document.querySelectorAll('iframe').length}))
  const game=await frame.evaluate(()=>({width:innerWidth,overflow:document.documentElement.scrollWidth-innerWidth,vertical:document.documentElement.scrollHeight-innerHeight}))
  assert.equal(host.overflow,0)
  assert.equal(host.frames,1)
  assert.equal(game.overflow,0)
  assert(game.vertical<=1,'游戏出现内层滚动条')
  return {host,game}
}
async function referenceHash(browser) {
  const page=await browser.newPage()
  try {
    const engine=raw('../forge/workshop/index.mjs').replace('export function createScene','function createScene')
    const art=raw('../../studio/forge/finish.mjs').replace('export function decorate','function decorate')
    const settings=raw('sample/config.json')
    await page.setContent('<canvas width="960" height="540"></canvas><script>'+engine+'\n'+art+'\nconst scene=decorate(createScene)('+settings+');scene.draw(document.querySelector("canvas").getContext("2d"))</script>')
    return await readCanvas(page)
  }finally{await page.close()}
}
export async function checkBrowser(root) {
  const {chromium}=await import(pathToFileURL(process.env.PW_PATH||'node_modules/playwright/index.mjs'))
  const logs=[], network=[], errors=[], screens={}
  const {server,url}=await serve(root,0,logs)
  let browser
  try {
    const launch=scale=>chromium.launch({executablePath:process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-networking','--disable-component-update','--force-device-scale-factor='+scale]})
    browser=await launch(1)
    async function open(options) {
      const context=await browser.newContext({...options,serviceWorkers:'block'})
      await context.route('**/*',route=>{
        const req=route.request()
        network.push(req.url().startsWith(url)?new URL(req.url()).pathname:'BLOCKED')
        if(req.url().startsWith(url))return route.continue()
        return route.abort()
      })
      const page=await context.newPage()
      page.setDefaultTimeout(5500)
      page.on('pageerror',error=>errors.push(error.message))
      page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().replaceAll(url,'/'))})
      await page.goto(url)
      return page
    }
    async function capture(page,name) {
      screens[name+'.png']=await page.screenshot({fullPage:true,animations:'disabled'})
    }
    const page=await open({viewport:{width:1100,height:880}})
    let frame=await mounted(page,'v1',3)
    const desktop=await layout(page,frame)
    const isolation=await frame.evaluate(()=>{
      const denied=fn=>{try{fn();return false}catch(error){return error.name==='SecurityError'}}
      return {origin:self.origin,parentDenied:denied(()=>parent.document.title),storageDenied:denied(()=>localStorage.length),allowed:frameElement===null}
    })
    assert.deepEqual(isolation,{origin:'null',parentDenied:true,storageDenied:true,allowed:true})
    const actual=await readCanvas(frame)
    const original=await referenceHash(browser)
    const initialCanvas=compareCanvas(actual,original), restoredCanvases=[]
    await page.bringToFront()
    await capture(page,'01-v1-start')
    console.log('原版画面色差在阈值内，正在用真实键盘交 3 单')
    const first=await serveOrders(page,frame,3)
    await capture(page,'02-v1-won')
    frame=await switchTo(page,frame,'v2',5)
    assert.equal((await state(frame)).seconds,89)
    let thirdOrder
    const second=await serveOrders(page,frame,5,{3:async s=>{
      thirdOrder=s
      assert.equal(s.status,'playing')
      assert.equal(s.coins,20)
      assert.equal(await frame.locator('#result').isVisible(),false)
      await capture(page,'03-v2-third')
    }})
    assert.deepEqual(second.events.slice(0,first.events.length-1),first.events.slice(0,-1))
    await capture(page,'04-v2-won')
    console.log('二创第五单结算，正在复验切回原版')
    frame=await switchTo(page,frame,'v1',3)
    restoredCanvases.push(compareCanvas(await readCanvas(frame),actual))
    const restored=await serveOrders(page,frame,3)
    assert.deepEqual(restored.events,first.events)
    await capture(page,'05-v1-restored')
    await page.locator('#target').selectOption('5')
    frame=await switchTo(page,frame,'v1',5,'preview','#apply')
    const preview=await serveOrders(page,frame,3)
    assert.deepEqual(preview.events,second.events.slice(0,preview.events.length))
    frame=await switchTo(page,frame,'v1',3,'play','#restore')
    assert.equal((await state(frame)).seconds,63)
    restoredCanvases.push(compareCanvas(await readCanvas(frame),actual))
    const lifecycle=await session(page)
    assert.deepEqual(lifecycle,{version:'v1',mode:'play',disposals:4,timeouts:0,requests:3})
    await page.context().close()
    // Match the browser's physical scale to the emulated viewport so sandboxed frames use the same CSS pixel ratio.
    await browser.close()
    browser=await launch(2)
    const phone=await open({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2})
    const mobileFrame=await mounted(phone,'v1',3)
    const mobile=await layout(phone,mobileFrame)
    assert.equal(mobile.game.width,370)
    const tap=async (key,match)=>{
      await mobileFrame.locator('[data-key="'+key+'"]').tap()
      await waitState(mobileFrame,match)
    }
    await tap('action',{raw:2})
    await tap('right',{selected:1,ready:true})
    await tap('action',{goods:1})
    await tap('right',{selected:2,ready:true})
    await tap('up',{premium:true})
    await tap('action',{event:'blocked',premium:true,score:0})
    await tap('down',{premium:false})
    await tap('action',{score:1,coins:10})
    const touch=await state(mobileFrame)
    assert.equal(touch.trusted,8)
    await capture(phone,'06-mobile-first')
    await mobileFrame.locator('#restart').tap()
    await waitState(mobileFrame,{score:0,raw:0,inputs:0})
    const box=await mobileFrame.locator('canvas').boundingBox()
    for(const [position,match] of [[.13,{raw:2}],[.38,{goods:1}],[.63,{score:1,coins:10}]]){
      await phone.touchscreen.tap(box.x+position*box.width,box.y+.72*box.height)
      await waitState(mobileFrame,match)
    }
    const direct=await state(mobileFrame)
    assert.equal(direct.trusted,3)
    await phone.context().close()
    const allowed=['/','/snow-juice/v1/play.json.gz','/snow-juice/v2/play.json.gz','/snow-juice/v1/play.json.gz','/','/snow-juice/v1/play.json.gz']
    assert.deepEqual(network,allowed)
    assert.deepEqual(logs.map(x=>x.path),allowed)
    assert(logs.every(x=>x.permitted && x.method==='GET'))
    assert.deepEqual(errors,[])
    const blocked=[]
    for(const name of ['full.json.gz','workspace.tar.gz']){
      const path='snow-juice/v1/'+name
      const response=await fetch(url+path)
      assert.equal(response.status,404)
      blocked.push({path,status:response.status})
    }
    return {screens,result:{browser:'Edge '+browser.version(),desktop,mobile,isolation,initialCanvas,restoredCanvases,matchingInitialCanvas:true,lifecycle,first,second,thirdOrder,restored,preview,touch,direct,requests:network,serverDenialsOutsideBrowser:blocked,errors}}
  }finally{
    await browser?.close()
    server.closeAllConnections()
    await new Promise(resolve=>server.close(resolve))
  }
}
