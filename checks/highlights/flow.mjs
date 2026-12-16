// Independent browser round trip. The recipient runs the actual downloaded artifact offline.
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const base=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const folder=resolve('.local/highlights')
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const shot=(p,n)=>p.screenshot({path:folder+'/'+n+'.jpg',type:'jpeg',quality:90})
const fits=async p=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'horizontal overflow at '+p.url())
async function download(p,button,path){
  const saved=p.waitForEvent('download')
  await p.click(button)
  await (await saved).saveAs(path)
}
try{
 for(const w of [1440,390]){
  const options={viewport:{width:w,height:w===390?844:960},hasTouch:w===390,isMobile:w===390,acceptDownloads:true}
  const p=await browser.newPage(options),errors=[]
  const observe=p=>{p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message))}
  observe(p)
  await p.goto(base+'/lab/',{waitUntil:'domcontentloaded'});await fits(p)
  await p.click('nav a.inspire')
  await p.waitForFunction(()=>!!document.querySelector('#media')?.src)
  if(await p.locator('#tide-feature').isVisible()){
    await p.waitForFunction(()=>document.querySelector('#tide-feature video').currentTime>.30)
    assert.ok(await p.locator('#media').evaluate(m=>m.paused),'only the spotlight should autoplay')
    await fits(p);await shot(p,'tide-'+w)
    await p.locator('#film').evaluate(m=>m.scrollIntoView({block:'start',behavior:'instant'}))
    await p.waitForFunction(()=>document.querySelector('#tide-feature video').paused)
  }
  await p.waitForFunction(()=>document.querySelector('#media')?.currentTime>.3)
  await fits(p)
  assert.match(await p.innerText('#byline'),/造场出品/u)
  await shot(p,'browse-'+w)
  await p.click('#favorite');await p.click('[data-kind=favorites]')
  await p.reload();await p.waitForSelector('#caption span')
  assert.equal(await p.getAttribute('#favorite','aria-pressed'),'true')
  await p.click('[data-kind=all]');await p.click('#next')
  await p.waitForURL(/clip-02/);await p.click('#theme')
  await p.waitForFunction(()=>document.querySelector('#media').currentTime>.24)
  await fits(p);await shot(p,'light-'+w);await p.click('#theme');await p.click('#prev')
  await p.waitForURL(/clip-01/)
  await p.click('#play');await p.waitForSelector('.zcplay[data-state=playing]')
  await p.keyboard.down('ArrowLeft');await p.waitForTimeout(165);await p.keyboard.up('ArrowLeft');await fits(p);await shot(p,'play-'+w)
  await p.click('#after');await p.waitForSelector('canvas')
  assert.ok(await p.isDisabled('#keep'))
  await p.click('[data-quick=world]');await p.waitForSelector('#portable:enabled')
  assert.equal(await p.innerText('#change'),'已改 画面')
  await p.click('#keep');await fits(p);await shot(p,'edit-'+w)
  const file=folder+'/offline-'+w+'.html',next=folder+'/recipient-'+w+'.html'
  await download(p,'#portable',file)
  await p.click('#looks a');await p.waitForSelector('.edit-card')
  assert.equal(await p.locator('.edit-card').count(),1)
  await fits(p);await p.click('.edit-card a');await p.waitForSelector('canvas')
  assert.equal(await p.innerText('#change'),'已改 画面')
  assert.ok(await p.isDisabled('#keep'))
  await p.close()
  const ctx=await browser.newContext({...options,offline:true}),requests=[]
  ctx.on('request',r=>{if(/^https?:/u.test(r.url()))requests.push(r.url())})
  const q=await ctx.newPage();observe(q)
  await q.goto(pathToFileURL(file).href);await q.waitForSelector('canvas');await fits(q)
  const original=JSON.parse(await q.textContent('#zc-config'))
  await q.click('[data-start]');await q.waitForSelector('.zcplay[data-state=playing]')
  await q.keyboard.press('ArrowRight',{delay:130})
  const changes={world:original.world==='ink'?'dusk':'ink',feel:original.feel==='weight'?'snap':'weight',difficulty:'hard'}
  for(const [key,v] of Object.entries(changes))await q.selectOption('[data-change='+key+']',v)
  const changed=await q.innerText('#state')
  assert.match(changed,/挑战/u)
  await shot(q,'recipient-'+w)
  await download(q,'#download',next);await q.close()
  const r=await ctx.newPage();observe(r)
  await r.goto(pathToFileURL(next).href);await r.waitForSelector('canvas')
  assert.deepEqual(JSON.parse(await r.textContent('#zc-config')),{...original,...changes})
  assert.equal(await r.innerText('#state'),changed)
  await r.click('[data-start]');await r.waitForSelector('.zcplay[data-state=playing]')
  await fits(r);await ctx.close()
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[])
  console.log('PASS',w,'browse, saved clip, play, edit, save, reopen, download, offline remix and reopen',original.world,'→',changed)
 }
}finally{await browser.close()}
