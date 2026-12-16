import {createRequire} from 'node:module'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {feed} from '../../studio/highlights/model.mjs'
import {stories} from '../../studio/highlights/story-bank.mjs'
import {takeOver} from '../../studio/highlights/takeover.mjs'
import * as first from '../../studio/highlights/directors2/timeline.mjs'
import {samples} from '../../studio/highlights/tasting/launch.mjs'
import {readRecipe,compact} from '../../studio/forge/all.mjs'
import * as notes from '../../studio/highlights/fieldnotes/timeline.mjs'
import * as behind from '../../studio/highlights/behind/timeline.mjs'
import * as second from '../../studio/highlights/directors/timeline.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const offline=process.argv[2],local=Boolean(offline)
const base=local?pathToFileURL(resolve(offline,'index.html')).href:new URL('/studio/highlights/',process.env.ZC_BASE||'http://127.0.0.1:47361').href
const work=resolve('.local/weave/reels/'+(local?'offline':'web'))
await mkdir(work,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const results=[],problems=[]
try{
for(const [width,height] of [[390,844],[1320,900]]){
  const touch=width<600
  const page=await browser.newPage({viewport:{width,height},offline:local,hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
  const hit=async sel=>page.locator(sel)[touch?'tap':'click']()
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>problems.push(e.message))
  page.on('request',q=>{if(/^https?:/.test(q.url())&&(local||!q.url().startsWith(new URL(base).origin+'/')))problems.push('external')})
  page.on('response',r=>{if(r.status()>399)problems.push(r.status()+' '+r.url().slice(0,90))})
  for(const [j,{chapters,total,fps}] of [first,second,notes].entries())for(const [i,chapter] of chapters.entries()){
    const row={routes:['a','b'],...chapter}
    const p=feed.find(r=>r.id===row.id),story=stories.find(r=>r.id===row.id)
    const timeline=JSON.parse(await readFile('studio/highlights/'+p.base+'timeline.json','utf8'))
    const {createScene}=await import('../../production/forge/'+p.config.engine+'/index.mjs')
    const quiz=row.quiz??row.frame,expected=takeOver(createScene,p,timeline,quiz/30)
    await page.goto(base)
    await hit('#shorts')
    await page.waitForFunction(()=>document.querySelector('#video')?.readyState>=1)
    if(touch)assert.ok(await page.locator('video').evaluate(v=>v.paused))
    await hit('.series button[data-film="'+['first','direction','fieldnotes'][j]+'"]')
    await page.waitForFunction(s=>Math.abs(document.querySelector('#video').duration-s)<.005,total/fps)
    assert.equal(await page.locator('#sound').isVisible(),j===2)
    assert.ok(await page.locator('video').evaluate(v=>v.muted))
    if(j===2){
      await hit('#sound')
      assert.equal(await page.locator('video').evaluate(v=>v.muted),false)
      await hit('#sound')
      assert.equal(await page.locator('video').evaluate(v=>v.muted),true)
    }
    await hit('#list button:nth-child('+(i+1)+')')
    await page.waitForFunction(s=>{const v=document.querySelector('video');return !v.paused&&v.currentTime>s&&v.videoWidth===1080&&v.videoHeight===1920},row.start/fps)
    await hit('#play')
    assert.ok(await page.locator('#video').evaluate(v=>v.paused&&Math.abs(v.currentTime-Number(document.querySelector('#seek').value)/30)<.55))
    assert.equal(await page.getAttribute('#list button:nth-child('+(i+1)+')','aria-current'),'true')
    const size=await page.evaluate(()=>[document.documentElement.scrollWidth,innerWidth])
    assert.ok(size[0]<=size[1]+1)
    if(!i){
      if(j)await hit('#theme')
      await page.screenshot({path:work+'/'+width+'-'+j+'.jpg',type:'jpeg',quality:91})
    }
    await hit('#join')
    await page.waitForSelector('#crossroads[open] #try-path:enabled')
    if(row.quiz>row.frame)await page.waitForFunction(delta=>Array.from(document.querySelectorAll('.branches video')).every(v=>v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-delta)<.05),(row.quiz-row.frame)/fps)
    assert.ok(page.url().includes('clip='+row.id))
    assert.deepEqual(await page.locator('.branches button').evaluateAll(rows=>rows.map(b=>b.dataset.path)),row.routes)
    assert.deepEqual(await page.locator('.branches button b').allTextContents(),row.routes.map((r,k)=>'AB'[k]+'　'+story[r].title))
    const pick=Number(touch)
    await hit('.branches button:nth-child('+(pick+1)+')')
    await page.waitForSelector('#repeat-path:visible')
    assert.deepEqual(await page.locator('.branches button span').allTextContents(),row.routes.map(r=>story[r].outcome))
    assert.ok(await page.locator('.branches video').evaluateAll(vs=>vs.every(v=>v.ended)))
    await hit('#try-path')
    await page.waitForSelector('#stage [data-start]')
    const tick=Number(await page.getAttribute('#stage','data-tick')),score=parseInt(await page.innerText('#stage [data-score]'))
    assert.equal(tick,expected.tick);assert.equal(score,expected.scene.snapshot().score)
    await hit('#stage [data-start]')
    assert.equal(await page.getAttribute('#stage .zcplay','data-state'),'playing')
    await hit('#playbox [data-close]')
    results.push({width,clip:row.id,chapter:i+1,frame:quiz,order:row.routes,picked:row.routes[pick],tick,score})
    console.log(width,row.id,row.routes.join(''),tick,score)
  }
  for(const [i,row] of behind.chapters.entries()){
    const url=new URL('shorts/index.html?film=behind&clip='+row.id,base).href
    for(const [k,href] of row.links.entries()){
      await page.goto(url)
      await page.waitForFunction(s=>Math.abs(document.querySelector('#video').duration-s)<.005,behind.duration)
      const entry='#versions a:nth-child('+(k+1)+')'
      await page.waitForSelector(entry)
      if(touch)assert.ok(await page.locator('video').evaluate(v=>v.paused))
      await hit('#list button:nth-child('+(i+1)+')')
      await page.waitForFunction(s=>{const v=document.querySelector('#video');return v.currentTime>s&&!v.paused&&v.videoWidth===1080},row.startSec)
      await hit('#play')
      if(touch)assert.ok(await page.locator('.stage').evaluate(el=>el.getBoundingClientRect().top>=-1))
      const key=href.split('=')[1]
      assert.ok((await page.getAttribute(entry,'href')).endsWith('?sample='+key))
      assert.ok((await page.getAttribute('#join','href')).endsWith('#'+row.id))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
      if(!k)await page.screenshot({path:work+'/'+width+'-behind-'+i+'.jpg',type:'jpeg',quality:90})
      await hit(entry)
      await page.waitForSelector('#sample-panel:visible')
      await page.waitForSelector('.zcplay [data-start]')
      const dl=page.waitForEvent('download')
      await hit('#json')
      const file=work+'/'+width+'-'+key+'.json'
      await (await dl).saveAs(file)
      const payload=JSON.parse(await readFile(file,'utf8'))
      const expected=readRecipe(samples.get(key))
      assert.deepEqual(compact(readRecipe(payload)),compact(expected))
      assert.deepEqual(payload.applied,expected.config)
      await hit('.zcplay [data-start]')
      assert.equal(await page.getAttribute('.zcplay','data-state'),'playing')
      results.push({width,chapter:i+1,sample:key,game:expected.config.engine})
      console.log(width,key,'matched and playing')
    }
    await page.goto(url)
    await page.waitForSelector('#versions a')
    await hit('#join')
    await page.waitForFunction(id=>location.hash==='#'+id,row.id)
    await page.waitForSelector('a[href*="sample=t'+row.id.slice(-2)+'b"]')
  }
  await page.close()
}
assert.deepEqual(problems,[])
await writeFile(work+'/report.json',JSON.stringify({offline:local,results,problems},null,2)+'\n')
console.log('OK',results.length,'handoffs')
}finally{await browser.close()}
