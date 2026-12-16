import {byId,profiles} from '../../studio/forge/all.mjs'
import {records} from '../../library/live-catalog.mjs'
import {suggestions} from '../../library/recovery/index.mjs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true})
const base=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const path=resolve('.local/experience5')
await mkdir(path,{recursive:true})
try{
 for(const size of [390,1360]){
  const p=await browser.newPage({viewport:{width:size,height:860},hasTouch:size===390,isMobile:size===390})
  p.setDefaultTimeout(7500)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)
  await p.goto(base+'/lab/',{waitUntil:'domcontentloaded'})
  assert.ok(await fits(),'首页横向溢出')
  await p.locator('nav a[href="/studio/forge/"]').click()
  await p.locator('canvas').waitFor()
  await p.click('#idea')
  const api=await (await p.request.get(base+'/api/forge/ideas')).json()
  if(!api.available)assert.ok(await p.locator('#ai').isHidden())
  await p.click('#brief [data-close]')
  await p.click('[data-slot="1"]')
  assert.ok([7,8].includes(await p.locator('.result').count()))
  await p.fill('#query','赛博朋克')
  // A title can now supply more than one distinct visual treatment. Only the
  // active selection should be disabled. A visible alternative must apply an
  // actual change, remain selected, and be reversible.
  const cp=p.locator('[data-choice="west-cyberpunk-2077"]')
  if(await cp.isEnabled()){
    const choice=await cp.getAttribute('data-feature')
    assert.ok(choice&&choice!=='neon.base')
    assert.match(await cp.innerText(),/改用/u)
    const before=await p.innerText('[data-slot="1"]')
    await cp.click();assert.notEqual(await p.innerText('[data-slot="1"]'),before)
    await p.click('[data-slot="1"]');await p.fill('#query','赛博朋克')
    assert.equal(await cp.getAttribute('data-feature'),choice)
    assert.ok(await cp.isDisabled())
    await p.click('#choose [data-close]');await p.click('#undo')
    assert.equal(await p.innerText('[data-slot="1"]'),before)
  }else{
    assert.match(await cp.innerText(),/当前选择/u)
    await p.click('#choose [data-close]')
  }
  await p.goto(base+'/studio/forge/?ids=console-forza-horizon-6,SKY,GTA',{waitUntil:'domcontentloaded'})
  await p.locator('canvas').waitFor()
  assert.equal(await p.locator('[data-slot="0"] img').getAttribute('data-id'),'console-forza-horizon-6')
  assert.ok(await p.locator('#html').isEnabled())
  await p.goto(base+'/studio/forge/?ids=console-forza-motorsport-2,SKY,GTA',{waitUntil:'domcontentloaded'})
  await p.locator('canvas').waitFor()
  assert.match(await p.locator('#badge').innerText(),/弯道驾驶/)
  assert.equal(await p.locator('[data-slot="0"] img').getAttribute('data-id'),'console-forza-motorsport-2')
  const anchors=profiles.filter(r=>r.engine)
  const gap=records.find(r=>!byId.get(r.id).engine&&suggestions(r,0,anchors,['SKY','GTA']).length)
  assert.ok(gap)
  await p.goto(base+'/studio/forge/?ids='+gap.id+',SKY,GTA',{waitUntil:'domcontentloaded'})
  const offer=p.locator('[data-offer]').first()
  await offer.waitFor()
  await p.reload({waitUntil:'domcontentloaded'});await offer.waitFor()
  assert.ok(await p.locator('#html').isDisabled())
  assert.ok((await p.locator('.missing').innerText()).includes(gap.title))
  const replacement=await offer.getAttribute('data-offer')
  assert.ok(await fits(),'建议列表横向溢出')
  await p.screenshot({path:path+'/recovery-'+size+'.jpg',type:'jpeg',quality:89,fullPage:true})
  await p.click('[data-assign="0"]');await p.click('[data-trait="@circuit"]')
  await p.locator('canvas').waitFor()
  assert.equal(await p.locator('#active').textContent(),'自定试作')
  assert.equal(await p.locator('[data-slot="0"] b').innerText(),gap.title)
  await p.click('#undo');await offer.waitFor()
  await offer.click()
  await p.locator('canvas').waitFor()
  assert.equal(await p.locator('[data-slot="1"] b').innerText(),'光遇')
  await p.click('#undo');await offer.waitFor()
  assert.ok(await p.locator('#html').isDisabled())
  await p.click('#redo');await p.locator('canvas').waitFor()
  assert.equal(await p.locator('[data-slot="0"] img').getAttribute('data-id'),replacement)
  await p.click('[data-preset=fly]');await p.locator('canvas').waitFor()
  await p.click('[data-start]')
  if(size===390)assert.ok(await p.locator('[data-guide]').count()>0)
  assert.deepEqual(errors,[])
  console.log(size,'精选、百科缺口、改用、撤销和方向提示通过',replacement)
  await p.close()
 }
}finally{await browser.close()}
