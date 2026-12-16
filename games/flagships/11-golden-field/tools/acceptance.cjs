// Real controls, cross-generation downloads and the local platform handshake.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const base=process.env.TB_BASE||'http://127.0.0.1:47924/play/'
const folder=path.resolve('review/acceptance')
fs.mkdirSync(folder,{recursive:true})
const files=[],issues=[],results=[]
const jpg=(p,k)=>p.screenshot({path:path.join(folder,k+'.jpg'),type:'jpeg',quality:93})
const url=f=>pathToFileURL(path.resolve(f)).href
const view=p=>p.getAttribute('#surface','data-view')
const onErr=p=>{
  p.setDefaultTimeout(7800)
  p.on('pageerror',e=>issues.push(e.message))
  p.on('console',e=>{if(e.type()==='error')issues.push(e.text().slice(0,220))})
}
const verifyPage=async(p,ids)=>{
 const good=await p.evaluate(ids=>ids.map(id=>{
  const o=document.querySelector(id)
  const {top,bottom,left,right,width,height}=o.getBoundingClientRect()
  return [id,top,bottom,left,right,width,height,top>=-.5&&left>=-.5&&bottom<=innerHeight+.5&&right<=innerWidth+.5&&width>0&&height>0]
 }),ids)
 for(const r of good)assert.equal(r.at(-1),true,'offscreen '+r)
}
const save=async(p,name)=>{
 const promise=p.waitForEvent('download')
 await p.click('#download')
 const d=await promise
 const f=path.join(folder,name+'.html')
 await d.saveAs(f)
 files.push({name,filename:d.suggestedFilename(),bytes:fs.statSync(f).size})
 return f
}
async function checkTablet(p,w,h){
 const cd=await p.context().newCDPSession(p)
 const finger=async(name,id,dx=0,dy=0)=>{
  const b=await p.locator(name).boundingBox()
  return {x:b.x+b.width/2+dx,y:b.y+b.height/2+dy,id,radiusX:2,radiusY:2,force:1}
 }
 const touch=(kind,...points)=>cd.send('Input.dispatchTouchEvent',{type:'touch'+kind,touchPoints:points})
 const stick=await finger('#pad',1,23,0),fire=await finger('#fire',2)
 await touch('Start',stick)
 await touch('Start',stick,fire)
 await p.waitForTimeout(934)
 await touch('End',fire)
 await p.waitForTimeout(157)
 assert.match(await p.innerText('#count'),/释放 1/)
 await jpg(p,'dual-'+w)
 await touch('End',stick)
 await p.tap('#guard')
 await p.tap('#dash')
 await p.waitForTimeout(110)
 assert.match(await p.innerText('#guard'),/s/)
 assert.match(await p.innerText('#dash'),/s/)
}
;(async()=>{
 const bin=await chromium.launch({executablePath:require('./browser.cjs').options().executablePath,headless:true,args:['--mute-audio']})
 try{
 const make=async(w,h,offline=false)=>{
   const ctx=await bin.newContext({viewport:{width:w,height:h},isMobile:w<1000,hasTouch:w<1000,deviceScaleFactor:1,offline,acceptDownloads:true})
   const p=await ctx.newPage()
   onErr(p)
   if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('external request')})
   return p
 }
 for(const [w,h] of [[1280,720],[390,844],[320,568],[844,390],[667,375]]){
   const p=await make(w,h,true)
   await p.goto(url('release/Tidebreak.html'))
   await p.waitForSelector('#duel')
   await verifyPage(p,['#start','#duel','#remix'])
   await jpg(p,'home-'+w)
   await p.click('#remix')
   await verifyPage(p,['#hull','#chargeMs','#continue','#download','[data-mode="duel"]'])
   await jpg(p,'edit-'+w)
   await p.click('#cancel');await p.click('#start')
   await p.waitForSelector('#sector')
   await verifyPage(p,['#pause','#hp','#sector'])
   if(w<1000){
     await verifyPage(p,['#fire','#guard','#dash','#pad'])
     await checkTablet(p,w,h)
   }else{
     await p.keyboard.down('KeyJ');await p.waitForTimeout(923);await p.keyboard.up('KeyJ')
     await p.waitForTimeout(167);assert.match(await p.innerText('#count'),/释放 1/)
   }
   await p.click('#pause');assert.equal(await view(p),'paused')
   const before=await p.textContent('#hud')
   await p.waitForTimeout(351)
   assert.equal(await p.textContent('#hud'),before)
   await p.click('#continue');assert.equal(await view(p),'play')
   await p.click('#pause');await p.click('#cancel')
   await p.click('#duel');await p.waitForSelector('#boss')
   assert.match(await p.innerText('#boss'),/绯鸢/)
   await p.waitForTimeout(710);await jpg(p,'duel-'+w)
   results.push({w,h,duel:true,pause:true,release:true,offline:true,touch:w<1000})
   await p.context().close()
 }
 let p=await make(1380,850)
 await p.goto(base+'?make=1')
 await p.click('[data-sky="dusk"]')
 await p.click('[data-mode="duel"]')
 await p.locator('#hull').press('End');await p.locator('#chargeMs').press('Home')
 const v1=await save(p,'duel-D1')
 await p.context().close()
 p=await make(390,844,true);await p.goto(url(v1));await p.waitForSelector('#start')
 assert.equal(await p.innerText('#start-text'),'开始对决')
 assert.match(await p.innerText('#intro-rules'),/140.*550.*暮霞/)
 await p.click('#start');await p.waitForSelector('#hp-label');assert.match(await p.innerText('#hp-label'),/140 \/ 140/)
 await p.click('#pause');await p.click('#cancel');await p.click('#remix')
 await p.click('[data-sky="sunrise"]');await p.click('[data-mode="valley"]')
 await p.locator('#hull').press('Home')
 const v2=await save(p,'valley-D2')
 await p.context().close()
 p=await make(844,390,true);await p.goto(url(v2));await p.waitForSelector('#start')
 assert.equal(await p.innerText('#start-text'),'开始行动')
 assert.match(await p.innerText('#intro-rules'),/80.*550.*晴昼/)
 await p.click('#start');await p.waitForSelector('#hp-label')
 assert.match(await p.innerText('#hp-label'),/80 \/ 80/);await jpg(p,'D2-rules')
 await p.context().close()
 results.push({twoOfflineGenerations:true})
 p=await make(1280,840)
 await p.goto(new URL('../play/host.html',base).href)
 const send=(type,extra={})=>p.evaluate(m=>transmit(m),{type:'ZAOCHANG_'+type,...extra})
 const message=async(type,seq)=>{
   const o=await p.waitForFunction(([t,n])=>window.journal.find(m=>m.type==='ZAOCHANG_'+t&&(n===null||m.payload?.requestSeq===n)),[type,seq??null])
   return (await o.jsonValue()).payload
 }
 const ready=await message('READY')
 assert.equal(ready.slug,'tidebreak')
 const game=p.frameLocator('iframe')
 await game.locator('#start').click()
 await send('APPLY_RULES',{requestSeq:41,rules:{mode:'duel',hull:80,chargeMs:650,sky:'dusk'}})
 const changed=await message('RULES_CHANGED',41)
 assert.deepEqual(changed.pendingRestartKeys,['hull','mode'])
 assert.match(await game.locator('#hp-label').innerText(),/100 \/ 100/)
 await send('APPLY_RULES',{requestSeq:43,rules:{hull:81}})
 assert.equal((await message('RULES_REJECTED',43)).rules.hull,80)
 await send('PAUSE',{paused:true});await game.locator('#continue').waitFor()
 await send('RESUME');await game.locator('#pause').waitFor()
 await send('RESTART')
 await game.locator('#boss').waitFor()
 assert.match(await game.locator('#hp-label').innerText(),/80 \/ 80/)
 const receipt=await message('PLAY_RECEIPT').catch(async()=>{
   await p.waitForTimeout(6000)
   return await message('PLAY_RECEIPT')
 })
 assert.equal(receipt.outcome,'lost');assert.equal(receipt.rules.mode,'duel');assert.equal(receipt.rules.hull,80)
 await jpg(p,'loss');await game.locator('#continue').click();await game.locator('#pause').waitFor()
 await send('DISPOSE');await p.waitForFunction(()=>document.querySelector('iframe').contentDocument.querySelector('#surface').inert)
 results.push({ready,changed,receipt,retry:true,dispose:true})
 await p.context().close()
 assert.deepEqual(issues,[])
 console.log('PASS',results.length,'checks',files.map(x=>x.filename),receipt.outcome,receipt.seconds)
 }finally{
 fs.writeFileSync(path.join(folder,'report.json'),JSON.stringify({files,results,issues},null,2));await bin.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
