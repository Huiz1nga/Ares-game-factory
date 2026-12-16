import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PW || 'playwright')
const {mkdir}=await import('node:fs/promises');await mkdir('.local',{recursive:true})
const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'msedge'})
const home='http://127.0.0.1:47361'
const page=await browser.newPage({viewport:{width:1440,height:900}})
page.setDefaultTimeout(3700)
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
page.on('console',m=>{if(m.type()==='error') console.log(m.text().slice(0,226))})
page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url())})
const go=async p=>{await page.goto(home+p,{waitUntil:'networkidle'});await page.waitForTimeout(150)}
const shot=async(name,full=false)=>{await page.screenshot({path:'.local/'+name+'.jpg',quality:88,fullPage:full})}
const click=async(s)=>page.locator(s).first().click()
const see=async()=>console.log((await page.locator('body').innerText()).slice(0,550))
const phone=async()=>await page.setViewportSize({width:390,height:844})
const desktop=async()=>await page.setViewportSize({width:1440,height:900})

try{
switch(process.argv[2]||'screens'){
case 'screens': {
const assert=(await import('node:assert/strict')).default
await go('/');await shot('landing')
await click('#research');await click('a[href="/lab/results.html"]');await page.waitForSelector('#jobs a')
assert.equal(await page.locator('#jobs a').count(),7);await shot('report')
await click('summary');assert.equal(await page.locator('.pair').count(),12)
await phone();await shot('report-m')
await go('/');await shot('landing-m')
await click('.mixnav');await page.waitForSelector('[data-do=play]');await shot('mix-page-m',true)
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
await click('[data-do=play]');await page.waitForSelector('.zcp-play');await page.waitForTimeout(350)
await page.locator('.zcp-play').focus()
for(const k of ['1','2','Space','2','3','3','Space']){await page.keyboard.press(k);await page.waitForTimeout(90)}
assert.match(await page.locator('.zcp-play').innerText(),/护盾 1/)
await shot('demo-phone')
await desktop();await page.waitForTimeout(440);await shot('demo')
await page.keyboard.press('Space')
assert.match(await page.locator('.zcp-play').innerText(),/护盾抵消/)
await go('/studio/?view=library');await page.waitForTimeout(490);await shot('book-final')
await page.fill('#query','星露谷');await click('.row[data-id=E2]');await click('[data-do=feel][data-mid=E2-garden]')
await page.waitForSelector('.sample-player .zcp-play');await page.waitForTimeout(300)
await shot('detail-live')
assert.deepEqual(errors,[])
console.log('Landing, report, mobile trio, ablation and live comparison passed')
break
}
case 'guided': {
const assert=(await import('node:assert/strict')).default
await go('/studio/')
await page.fill('#idea','我没想好，就是想自己玩一下。')
await click('[data-do=preview]')
await page.waitForSelector('[data-do=clarify]')
await shot('guide')
await click('[data-do=clarify][data-key=grid]')
await page.waitForTimeout(220)
assert.ok((await page.locator('.quote').innerText()).includes('没想好'))
await click('[data-do=play]')
await page.waitForSelector('.zcp-play')
await page.locator('.zcp-play').focus()
await page.keyboard.press('ArrowUp')
assert.ok((await page.locator('.zcp-play').innerText()).includes('晶石'))
await go('/lab/rules.html?v=5')
await click('#reset')
for(const k of 'ABB')await click('#'+k)
assert.equal(await page.locator('#score').innerText(),'8 / 9')
await click('#list button:nth-child(8)')
await click('#reset')
for(const k of 'ABB')await click('#'+k)
assert.equal(await page.locator('#score').innerText(),'7 / 9')
await click('#list button:nth-child(6)')
assert.equal(await page.locator('#score').innerText(),'8 / 9')
await go('/lab/rules.html?v=5&s=ABBA&rev=1a9eb772')
assert.equal(await page.locator('#score').innerText(),'9 / 9')
await go('/research/?demo')
await shot('study-demo')
console.log('研究', (await page.locator('body').innerText()).slice(0,94))
await go('/research/')
assert.ok((await page.locator('body').innerText()).includes('0'))
for(const p of ['/research/private/holdout.json','/research/%70rivate/holdout.json','/research/PRIVATE/holdout.json','/checks/private/coding.json','/checks/private/synthetic-holdout.json','/.git/config','/brief/plan.txt','/studio/tests/probe.mjs','/factory/kit/SKILL.md','/audit/%2e%2e/brief/plan.txt']){
 assert.equal((await page.request.get(home+p)).status(),404,p)
}
assert.deepEqual(errors,[])
console.log('guide, restore, cross-copy, privacy passed')
break
}
case 'studio': {
const assert=(await import("node:assert/strict")).default
const key=async k=>{await page.keyboard.press(k);await page.waitForTimeout(80)}
const cmd=s=>click('[data-do="'+s+'"]:visible')
await go('/studio/?seed=grid')
await cmd('preview');await shot('preview')
await cmd('play');await page.waitForSelector('.zcp-play')
await page.locator('.zcp-play').focus()
for(const k of ['Up','Up','Right','Right','Right','Right','Left','Left','Up','Up'])await key('Arrow'+k)
await shot('victory');console.log('game',await page.locator('.zcp-play').innerText())
await click('[data-field=palette][data-i="2"]')
await cmd('apply')
await page.waitForTimeout(280);await shot('tuned')
await cmd('versions');await shot('history')
await click('[data-do=version][data-i="0"]')
await page.waitForTimeout(300)
assert.equal(await page.locator("[data-field=palette][aria-pressed=true]").innerText(),'暮色')
await cmd('save')
const dl=page.waitForEvent('download',{timeout:5000});await cmd('download')
const file=await dl;console.log(file.suggestedFilename());await file.saveAs('.local/exported.html')
await page.reload({waitUntil:'networkidle'})
await cmd('shelf');console.log('shelf',await page.locator('#sheet').innerText())
await cmd('restore');await page.waitForTimeout(350);await see()
await cmd('theme');await shot('paper')
await go('/studio/?view=library')
await page.fill('#query','极品飞车');await click('.row[data-id="F1"]');await shot('f1');await see()
await click('[data-mid="F1-neon"][data-key=must]')
await cmd('close');await cmd('preview')
await see();await shot('fused')
assert.deepEqual(errors,[])
break
}
case 'chain': {
const assert=(await import('node:assert/strict')).default
const cmd=s=>click('[data-do="'+s+'"]:visible')
await go('/studio/?view=library');await shot('lib-art')
await page.fill('#query','小丑牌');await click('.row[data-id=BAL]');await shot('card')
await click('[data-do=feel][data-mid=BAL-guard]')
await page.waitForSelector('.sample-player .zcp-play');await page.waitForTimeout(330)
await shot('slice');await click('.switcher button:nth-child(2)');await page.waitForTimeout(200)
await click('.slice-head button');await cmd('close')
await click('.zc-mix');await page.waitForTimeout(450);await see();await shot('mix')
await cmd('play');await page.waitForSelector('.zcp-play')
const game=page.locator('.zcp-play')
await game.focus()
for(const k of ['1','2','Space','2','3','3','Space']){await page.keyboard.press(k);await page.waitForTimeout(110)}
console.log('shield',await game.innerText());await shot('protection');await page.keyboard.press('Space');await page.waitForTimeout(240)
console.log('after',await game.innerText());await shot('after')
const dl=page.waitForEvent('download',{timeout:4000});await cmd('download');const file=await dl;await file.saveAs('.local/three.html')
await phone();await shot('mix-m');console.log('width',await page.evaluate(()=>document.documentElement.scrollWidth))
await page.context().setOffline(true)
const {pathToFileURL}=await import('node:url');const {resolve}=await import('node:path')
await page.goto(pathToFileURL(resolve('.local/three.html')).href)
await page.waitForSelector('.zcp-play')
await page.locator('.zcp-play').focus()
for(const k of ['1','2','Space','2','3','3','Space','Space','1','1','3','Space']){await page.keyboard.press(k);await page.waitForTimeout(75)}
console.log('offline',await page.locator('.zcp-play').innerText());await shot('mix-off-m')
assert.equal(errors.length,0)
break
}
case 'ab': {
const assert=(await import('node:assert/strict')).default
await go('/audit/')
await click('#practice')
if(await page.locator('#begin').count())await click('#begin')
const results=[]
for(let i=0;i<12;i++){
 for(const arm of ['a','b']){
  await page.waitForSelector('.zcp-play')
  const root=page.locator('.zcp-play')
  const t=await root.innerText()
  const type=t.includes('发货')?'garden':t.includes('晶石')?'grid':'route'
  const keys={garden:'1',grid:'ArrowUp',route:'ArrowLeft'}
  await root.focus();await page.keyboard.press(keys[type])
  await page.waitForTimeout(120)
  if(i<2)await shot('blind'+i+arm)
  if(!await page.locator('#next').isEnabled()){await see();throw Error('unregistered '+type)}
  results.push([i+1,arm,type])
  await click('#next')
 }
 await click('#choice-'+['neither','tie','B','A'][i%4])
 await click('#submit')
 if(i<11)await click('#continue')
}
await page.waitForTimeout(350);await shot('review');await see();console.log('trial-count',results.length,JSON.stringify(results));assert.equal(errors.length,0)
break
}
case 'air': {
const assert=(await import('node:assert/strict')).default
const wait=ms=>page.waitForTimeout(ms)
await go('/studio/?view=library')
await wait(300);await shot('lib-final')
for(const letter of 'ABCDEFGH'){
 await click('[data-do=genre][data-key="'+letter+'"]')
 const n=await page.locator('#total').innerText();console.log(letter,n);assert(parseInt(n.match(/\d+/)[0])>=7)
}
await click('[data-do=genre][data-key=""]')
await page.fill('#query','Origin');await wait(200);console.log('Origin',await page.locator('#results').innerText().then(s=>s.slice(0,104)))
await page.fill('#query','极品飞车');await click('.row[data-id=F1]')
await phone();await wait(250);await shot('lib-detail-m')
await click('[data-do=feel][data-mid=F1-neon]');await page.waitForSelector('.sample-player .zcp-play');await wait(400)
await shot('live-m');await click('.switcher button:last-child');await wait(230);await shot('liveb-m')
await click('.slice-head button');await click('#sheet [data-do=close]')
await desktop();await go('/studio/?seed=route')
await page.fill('#idea','在海上选航道，目标 3 个，加快节奏。')
await click('[data-do=preview]');await click('[data-do=play]');await page.waitForSelector('.zcp-play')
const root=page.locator('.zcp-play')
await root.focus()
await page.keyboard.press('ArrowLeft');await wait(1300);await shot('flight')
await page.waitForFunction(()=>document.querySelector('.zcp-score')?.textContent.includes('1 /'),null,{timeout:8500})
await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp')
await page.waitForFunction(()=>document.querySelector('.zcp-score')?.textContent.includes('2 /'),null,{timeout:7300})
await page.keyboard.press('ArrowLeft')
await page.waitForFunction(()=>document.querySelector('.zcp-play')?.dataset.status==='won',null,{timeout:7800})
await shot('airwin');console.log('flight',await root.innerText())
await click('button[data-do="theme"]');await wait(500);await shot('paper-last');await go('/studio/?view=library');await wait(330);await shot('paper-lib')
await click('[data-do="create"]');await page.fill('#idea','我想经营果园，但不要倒计时，也别自动交货。')
await click('[data-do=preview]');await wait(300);console.log('rejection',await page.locator('main').innerText().then(s=>s.slice(0,210)));assert.equal(await page.locator('[data-do=play]').count(),0)
assert.deepEqual(errors,[])
break
}
default: throw Error('unknown check')
}
}finally{await browser.close()}
