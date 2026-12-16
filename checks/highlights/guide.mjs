import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const base=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const folder=resolve('.local/highlights')
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 for(const w of [390,1440]){
  const p=await browser.newPage({viewport:{width:w,height:w===390?844:960},hasTouch:w===390,isMobile:w===390})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  const shot=async n=>{await fits();await p.screenshot({path:folder+'/'+n+'-'+w+'.jpg',quality:90})}
  await p.goto(base+'/studio/#browse',{waitUntil:'domcontentloaded'})
  await p.locator('#forge-guide').scrollIntoViewIfNeeded();await shot('atlas')
  await p.click('#forge-guide');await p.waitForSelector('#choose[open]')
  await p.click('[data-filter=survive]')
  await p.waitForFunction(()=>[...document.querySelectorAll('#list img')].slice(0,4).every(img=>img.naturalWidth>0))
  await shot('guide')
  const a=await p.locator('[data-choice]').first().getAttribute('data-choice')
  await p.locator('[data-choice]').first().click()
  assert.match(await p.innerText('#choose-title'),/画面/u)
  await p.click('#prior');assert.match(await p.innerText('#choose-title'),/玩法/u)
  await p.click('[data-filter=survive]');await p.click('[data-choice="'+a+'"]')
  await p.click('[data-filter=ink]');await p.locator('[data-choice]').first().click()
  assert.match(await p.innerText('#picked'),/画面/u)
  await p.click('[data-filter=weight]');await p.locator('[data-choice]').first().click()
  await p.waitForSelector('canvas');assert.match(await p.innerText('#badge'),/俯视生存.*水墨/u)
  await shot('generated')
  const before=await p.innerText('#name')
  await p.click('#guide');await p.locator('[data-choice]').first().click()
  await p.click('#choose [data-close]');await p.reload();await p.waitForSelector('canvas')
  assert.equal(await p.innerText('#name'),before)
  await p.goto(base+'/studio/highlights/')
  const card=p.locator('.card').nth(5)
  if(w===390)await card.evaluate(c=>c.scrollIntoView({block:'center'}))
  else await card.hover()
  await p.waitForFunction(()=>document.querySelector('#grid .peek-video')?.currentTime>.1)
  assert.equal(await p.locator('#grid video').count(),1)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForFunction(()=>!document.querySelector('#grid video'))
  assert.deepEqual(errors,[])
  console.log('PASS',w,a,'guided draw, back, cancel, reload, visible card preview, reduced motion')
  await p.close()
 }
}finally{await browser.close()}
