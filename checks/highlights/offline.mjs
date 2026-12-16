import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {feed} from '../../studio/highlights/model.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true})
const ctx=await browser.newContext({offline:true,viewport:{width:1360,height:960}}),errors=[],requests=[]
try{
  const p=await ctx.newPage()
  p.setDefaultTimeout(11000)
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  p.on('pageerror',e=>errors.push(e.message))
  const url=pathToFileURL(resolve(process.argv[2]||'.local/releases/造场-'+feed.length+'局实机接力','index.html')).href
  await p.goto(url)
  assert.equal(await p.locator('article').count(),feed.length)
  await p.screenshot({path:resolve('.local/highlights/pack.jpg'),quality:90})
  for(const [i,item] of feed.entries()){
    const article=p.locator('article').nth(i)
    const film=article.locator('video')
    await film.evaluate(v=>v.play())
    await p.waitForFunction(i=>document.querySelectorAll('video')[i].currentTime>.08,i)
    await article.locator('a').click()
    await p.waitForSelector('canvas')
    assert.deepEqual(JSON.parse(await p.textContent('#zc-config')),item.config)
    await p.click('[data-start]');await p.waitForSelector('.zcplay[data-state=playing]')
    await p.keyboard.press('ArrowRight',{delay:80})
    await p.goto(url)
  }
  assert.deepEqual(requests,[]);assert.deepEqual(errors,[])
  console.log('PASS offline collection '+feed.length+' matching MP4 and editable HTML, no web requests')
}finally{await browser.close()}
