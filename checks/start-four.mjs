import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const origin=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const browser=await chromium.launch({channel:'msedge',headless:true})
await mkdir('.local/phase4',{recursive:true})
try{
 for(const width of [390,1440]){
  for(const game of ['deck','grid','route','garden']){
   const p=await browser.newPage({viewport:{width,height:890},hasTouch:width<500,isMobile:width<500})
   p.setDefaultTimeout(5500)
   const click=id=>p.locator('[data-do="'+id+'"]:visible').first().click()
   await p.goto(origin+'/studio/intake/')
   await p.click('[data-field="genre"][data-id="'+game+'"]')
   if(game==='deck')await p.screenshot({path:'.local/phase4/start-'+width+'.jpg',quality:90,fullPage:true})
   assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth))
   await click('next')
   await click('next')
   await click('send')
   await p.waitForSelector('.preview')
   if(game==='deck'){
    await click('check-deck')
    await p.waitForSelector('#download-html:visible')
    assert.match(await p.innerText('#original'),/组牌送货/)
    assert.match(await p.innerText('.zd-hud'),/投递 0\/5/)
   }else{
    await click('play')
    await p.waitForSelector('.zcp-score')
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('zaochang.studio.v1.draft')).engine),game)
   }
   console.log(width,game,'OK')
   await p.context().close()
  }
 }
}finally{await browser.close()}
