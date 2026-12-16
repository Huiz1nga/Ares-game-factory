// UI exercise with real keyboard + touch. Separate from simulated 60 Hz traces.
import {createRequire} from 'node:module'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {plan} from '../../studio/forge/recipe.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const host=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const output=resolve('.local/experience5')
await mkdir(output,{recursive:true})
const result={synthetic:true,humanEvidence:false,origin:host,cases:[],issues:[]}
// Use software Canvas for exact byte comparisons. GPU anti-aliasing can differ by a channel level.
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-accelerated-2d-canvas']})
const shot=async(p,k,extra={})=>p.screenshot({path:output+'/'+k+'.jpg',type:'jpeg',quality:91,...extra})
const observe=p=>{
  p.on('pageerror',e=>result.issues.push(e.message))
  p.on('request',r=>{if(r.url().endsWith('/api/forge/ideas')&&r.method()==='POST')result.issues.push('unexpected model request')})
  p.setDefaultTimeout(9000)
}
const digest=b=>createHash('sha256').update(b).digest('hex')
const frame=p=>p.locator('canvas').evaluate(el=>el.toDataURL()).then(digest)
async function ready(p){
  await p.locator('.zcplay[data-state=ready]').waitFor()
  await p.waitForFunction(()=>Array.from(document.querySelectorAll('.ref img')).every(i=>i.complete),null,{timeout:5200}).catch(()=>{})
}
async function download(p,ext){
  const waiting=p.waitForEvent('download')
  await p.click('#'+ext)
  const file=await waiting,path=resolve(output,file.suggestedFilename())
  await file.saveAs(path)
  return path
}
async function exercise(p,type){
  await p.click('[data-start]')
  const keys=type==='fly'?['ArrowUp','ArrowRight']:type==='jump'?['ArrowRight','Space']:['ArrowLeft','Space']
  for(const k of keys)await p.keyboard.down(k)
  await p.waitForTimeout(type==='drive'?250:400)
  for(const k of keys)await p.keyboard.up(k)
  await p.keyboard.press('p')
  await p.locator('.zcplay[data-state=paused]').waitFor()
  const f=await frame(p)
  await p.waitForTimeout(100);assert.equal(await frame(p),f)
  await p.click('[data-start]');await p.waitForTimeout(90);await p.click('[data-reset]')
  await p.locator('.zcplay[data-state=playing]').waitFor()
  await p.keyboard.press('p')
  return f
}
try{
 const p=await browser.newPage({viewport:{width:1440,height:980},acceptDownloads:true})
 observe(p)
 await p.goto(host+'/studio/#browse',{waitUntil:'domcontentloaded'})
 await p.click('#forge-entry')
 await ready(p);assert.ok(p.url().includes('/studio/forge/'))
 await shot(p,'workbench',{fullPage:true})
 for(const type of ['drive','jump','fly']){
   await p.click('[data-preset='+type+']')
   await ready(p)
   const first=await frame(p)
   await shot(p,type,{fullPage:true})
   const playing=await exercise(p,type)
   assert.notEqual(playing,first)
   await p.click('#target [data-value="3"]');await ready(p)
   await p.click('#difficulty [data-value=easy]');await ready(p)
   await p.click('#route');await ready(p)
   const revised=await frame(p)
   await p.click('#undo');await ready(p)
   await p.click('#redo');await ready(p);assert.equal(await frame(p),revised)
   await p.reload({waitUntil:'domcontentloaded'});await ready(p)
   assert.equal(await frame(p),revised)
   const hp=await download(p,'html'),jp=await download(p,'json')
   const recipe=JSON.parse(await readFile(jp,'utf8'))
   assert.equal(recipe.sha256,digest(await readFile(hp)))
   assert.equal(recipe.applied.engine,type);assert.equal(recipe.applied.difficulty,'easy')
   assert.equal(recipe.applied.target,3);assert.equal(recipe.applied.seed,43)
   const ctx=await browser.newContext({offline:true}),q=await ctx.newPage(),net=[]
   observe(q);q.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
   await q.goto(pathToFileURL(hp).href);await ready(q)
   const exported=await frame(q)
   assert.equal(exported,revised);assert.notEqual(await exercise(q,type),exported)
   assert.deepEqual(net,[]);await ctx.close()
   await p.click('#random');await ready(p);await p.setInputFiles('#file',jp);await ready(p)
   await p.waitForFunction(()=>document.getElementById('notice').textContent.includes('还原'))
   assert.equal(await frame(p),revised)
   result.cases.push({type,recipe,first,playing,revised,exported,offlineRequests:net})
   console.log('verified offline',type,recipe.sha256.slice(0,12))
 }
 // Keep the first new random draw even when the controls or export fail.
 await p.click('#random');await ready(p)
 const randomBefore=JSON.parse(await readFile(await download(p,'json'),'utf8'))
 result.random={before:randomBefore}
 await shot(p,'random',{fullPage:true})
 const original=await frame(p)
 await exercise(p,randomBefore.applied.engine)
 await p.click('#target [data-value="3"]');await ready(p)
 const after=JSON.parse(await readFile(await download(p,'json'),'utf8'))
 assert.deepEqual(after.ids,randomBefore.ids);assert.equal(after.applied.target,3)
 const randomFile=await download(p,'html')
 assert.equal(digest(await readFile(randomFile)),after.sha256)
 Object.assign(result.random,{after,original})
 console.log('first random',after.ids,after.applied)
 await p.click('#idea');await p.fill('#words','雪山滑翔，转向带惯性，轻松点')
 await p.click('#local');await p.click('#apply');await ready(p)
 assert.match(await p.innerText('#badge'),/自由滑翔.*雪岭/)
 await p.click('[data-slot="0"]');await p.fill('#query','no-such-record-98701')
 await p.click('#clear');await p.fill('#query','蔚蓝');await p.click('[data-choice=A1]')
 await p.click('#confirm-swap')
 await ready(p);assert.match(await p.innerText('#badge'),/平台跳跃/)
 await p.click('[data-slot="1"]');await p.fill('#query','2077')
 await p.click('[data-choice=west-cyberpunk-2077]');await ready(p)
 await p.click('[data-slot="2"]');await p.fill('#query','极品飞车');await p.click('[data-choice=F1]')
 await ready(p)
 const chosen=JSON.parse(await readFile(await download(p,'json'),'utf8'))
 assert.deepEqual(chosen.ids,['A1','west-cyberpunk-2077','F1'])
 assert.deepEqual(chosen.applied,plan(chosen.ids,chosen.options).config)
 result.manualChoice=chosen
 await p.goto(host+'/studio/forge/?ids=unavailable,SKY,GTA',{waitUntil:'domcontentloaded'})
 await p.locator('.missing').waitFor();assert.equal(await p.locator('#html').isDisabled(),true)
 await p.click('.missing button');await p.fill('#query','地平线5');await p.click('[data-choice=F2]');await ready(p)
 assert.equal(await p.locator('[data-slot="1"] b').innerText(),'光遇')
 await p.click('#theme');await shot(p,'paper',{fullPage:true})
 const m=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 observe(m);await m.goto(host+'/studio/forge/',{waitUntil:'domcontentloaded'});await ready(m)
 await shot(m,'phone',{fullPage:true})
 const session=await m.context().newCDPSession(m)
 const touch=async(points,type)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 const phone=[]
 for(const type of ['drive','fly','jump']){
   await m.tap('[data-preset='+type+']');await ready(m)
   await m.locator('#player').scrollIntoViewIfNeeded()
   const start=await frame(m);await m.tap('[data-start]')
   const points=[]
   for(const key of ['right',type==='fly'?'up':'action']){
    const box=await m.locator('[data-key='+key+']').boundingBox()
    points.push({x:box.x+box.width/2,y:box.y+box.height/2,id:points.length+1})
   }
   await touch(points,'touchStart')
   assert.equal(await m.locator('[data-held]').count(),2)
   await m.waitForTimeout(270);await touch([],'touchEnd')
   assert.notEqual(await frame(m),start);await m.tap('[data-pause]')
   await m.locator('.zcplay[data-state=paused]').waitFor()
   assert.ok(await m.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   phone.push(type)
 }
 result.mobileTouch=phone
 assert.deepEqual(result.issues,[])
 console.log('PASS atlas, edit, restore, input, three choices, offline, touch')
}finally{
 await writeFile(output+'/experience.json',JSON.stringify(result,null,2))
 await browser.close()
}
