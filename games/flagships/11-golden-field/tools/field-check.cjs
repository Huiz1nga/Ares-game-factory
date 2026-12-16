const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),crypto=require('node:crypto')
const base='release/GoldenField.html',folder='review/'+(process.argv[2]||'checks'),errors=[],checks=[]
const hash=crypto.createHash('sha256').update(fs.readFileSync(base)).digest('hex')
fs.mkdirSync(folder,{recursive:true})
;(async()=>{
 const b=await require('./browser.cjs').launch()
 try{
 const open=async(w,h,file=base)=>{
  const p=await b.newPage({offline:true,acceptDownloads:true,viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000,deviceScaleFactor:1,reducedMotion:w===390?'reduce':'no-preference'})
  p.setDefaultTimeout(4500)
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(pathToFileURL(path.resolve(file)).href)
  await p.waitForSelector('#start')
  return p
 }
 const shot=(p,name)=>p.screenshot({path:folder+'/'+name+'.jpg',type:'jpeg',quality:94})
 const verify=async(p,ids)=>{
  for(let id of ids){
   const v=await p.locator('#'+id).boundingBox(),{width,height}=p.viewportSize()
   assert(v&&v.width>0&&v.height>0&&v.x>=-1&&v.y>=-1&&v.x+v.width<=width+1&&v.y+v.height<=height+1,id+' '+JSON.stringify(v))
  }
 }
 let p=await open(1280,720)
 await p.click('#route')
 for(const hp of [140,80]){
  await p.click('#edit');await p.selectOption('#armor',''+hp)
  const dl=p.waitForEvent('download');await p.click('#export')
  const f=folder+'/generation-'+hp+'.html';await (await dl).saveAs(f)
  await p.context().close();p=await open(1280,720,f)
  assert.match(await p.innerText('#route'),/北线/);assert.equal(await p.innerText('#hull'),hp+' / '+hp)
  checks.push({offlineReopen:hp})
 }
 await p.context().close();p=await open(1280,720)
 await p.click('#flash');assert.match(await p.innerText('#flash'),/开/)
 await p.click('#audio');assert.match(await p.innerText('#audio'),/开/);await p.click('#audio')
 assert.match(await p.innerText('#audio'),/关/)
 await p.click('#route');await p.click('#start');await p.waitForTimeout(1550)
 await p.mouse.click(512,358,{button:'right'});await p.waitForTimeout(1040);await shot(p,'reduced')
 assert.match(await p.innerText('#count'),/反制 1/)
 await p.mouse.move(755,373);await p.mouse.down();await p.waitForTimeout(410);await p.mouse.up()
 await shot(p,'mouse');await p.keyboard.press('Escape')
 await p.waitForSelector('#modal');let a=await p.innerText('header')
 await p.waitForTimeout(580);assert.equal(a,await p.innerText('header'));await p.click('#go')
 await p.keyboard.press('p');await p.click('#retry');await p.waitForTimeout(190)
 assert.match(await p.innerText('#count'),/反制 0/)
 await p.waitForFunction(()=>document.getElementById('title').textContent==='机体离线',null,{timeout:27000})
 await shot(p,'loss');const result=await p.innerText('#detail')
 await p.keyboard.press('r');await p.waitForTimeout(250);assert.equal(await p.innerText('#hull'),'100 / 100')
 await p.keyboard.press('p');await p.keyboard.press('r');await p.waitForTimeout(210)
 assert.equal(await p.innerText('#hull'),'100 / 100');await shot(p,'restarted')
 checks.push({audioToggle:true,reduceCounter:true,pauseResume:true,restarts:3,loss:result})
 await p.context().close()
 for(let [w,h] of [[844,390],[390,844],[320,568]]){
  p=await open(w,h);await p.waitForTimeout(260);await verify(p,['start','edit','route','flash','inspect']);await shot(p,w+'-menu')
  await p.tap('#inspect');await verify(p,['rigPrev','rigNext','exitBay','sortie'])
  await p.waitForTimeout(170);await shot(p,w+'-bay')
  await p.tap('#rigNext');await p.waitForTimeout(450);await shot(p,w+'-shoulder')
  await p.tap('#exitBay')
  await p.tap('#start');await verify(p,['guard','dash','fire','pad','pause','count','beam','salvo'])
  await p.tap('#beam');await p.waitForTimeout(405)
  assert.match(await p.innerText('#beam'),/4\./)
  await p.tap('#salvo');await p.waitForTimeout(318)
  assert.match(await p.innerText('#salvo'),/7\./)
  await shot(p,w+'-heavy')
  const client=await p.context().newCDPSession(p)
  const finger=async(id,n,x=0)=>{
   let b=await p.locator(id).boundingBox()
   return {id:n,x:b.x+b.width/2+x,y:b.y+b.height/2,radiusX:3,radiusY:3,force:1}
  }
  const fire=await finger('#fire',1),move=await finger('#pad',2,31)
  const touch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
  await touch('Start',[fire]);await touch('Start',[fire,move])
  await p.waitForTimeout(1660);await shot(p,w+'-move')
  await touch('End',[]);await p.tap('#guard');await p.tap('#dash');await p.waitForTimeout(88)
  assert.match(await p.innerText('#dash'),/s/);assert.match(await p.innerText('#guard'),/s/)
  await touch('Start',[fire]);await p.waitForTimeout(2380);await touch('End',[])
  const hud=await p.innerText('#count')
  assert.match(hud,/击破 [1-9]/)
  await shot(p,w+'-attack')
  await p.tap('#pause');await verify(p,['go','retry','back'])
  await p.tap('#go');checks.push({touchEmulation:[w,h],hud})
  await p.context().close()
 }
 assert.deepEqual(errors,[]);console.log('PASS',checks)
 }finally{
  fs.writeFileSync(folder+'/checks.json',JSON.stringify({hash,errors,checks},null,2))
  await b.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
