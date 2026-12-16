import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {stories,readPairs} from '../../studio/highlights/story-bank.mjs'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const pairs=await readPairs(async name=>JSON.parse(await readFile('studio/highlights/'+name,'utf8')))
const base=(process.env.ZC_BASE||'http://127.0.0.1:47361')+'/studio/highlights/'
const root='.local/weave/decisions'
await mkdir(root,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const problems=[],rows=[]
try{
  for(const width of [390,1360]){
    const touch=width<500
    const page=await browser.newPage({viewport:{width,height:touch?844:880},hasTouch:touch,isMobile:touch})
    const hit=async sel=>page.locator(sel)[touch?'tap':'click']()
    page.on('pageerror',e=>problems.push(e.message))
    page.on('request',q=>{if(/^https?:/.test(q.url())&&!q.url().startsWith(new URL(base).origin+'/'))problems.push('external '+q.url())})
    page.setDefaultTimeout(10000)
    await page.goto(base+'?clip=clip-01')
    await page.locator('#caption span').first().waitFor()
    const ids=await page.locator('[id]').evaluateAll(nodes=>nodes.map(n=>n.id))
    assert.equal(new Set(ids).size,ids.length,'Duplicate element id')
    assert.ok(await page.locator('#decision').isHidden())
    await hit('#show-genres')
    assert.equal(await page.getAttribute('#show-genres','aria-expanded'),'true')
    await hit('[data-kind="settle"]')
    assert.equal(await page.getAttribute('#show-genres','aria-expanded'),'false')
    await hit('[data-kind="all"]')
    for(const [j,story] of stories.entries()){
      const source=pairs.find(p=>p.id===story.id)
      await hit('#grid [data-id="'+story.id+'"]')
      await hit('#decision')
      assert.ok(await page.locator('#media').evaluate(v=>v.paused))
      assert.equal(await page.innerText('#branch-title'),story.prompt)
      assert.equal(await page.locator('.branches button span:visible').count(),0)
      const choice=(j+Number(touch))%2?'a':'b'
      await hit('[data-path="'+choice+'"]')
      await page.waitForSelector('#repeat-path:visible')
      const observed=await page.locator('.branches video').evaluateAll(v=>v.map(n=>[n.ended,n.videoWidth,n.videoHeight,n.currentTime]))
      assert.ok(observed.every(([ended,w,h,time])=>ended&&((w===960&&h===540)||(w===1280&&h===720))&&Math.abs(time-source.duration)<.06),JSON.stringify(observed))
      assert.deepEqual(await page.locator('.branches button span').allTextContents(),[story.a.outcome,story.b.outcome])
      assert.equal(await page.locator('.branches [aria-pressed=true]').getAttribute('data-path'),choice)
      const overflow=await page.locator('#crossroads').evaluate(n=>[n.scrollWidth-n.clientWidth,document.documentElement.scrollWidth-innerWidth])
      assert.ok(Math.max(...overflow)<2)
      if([0,2].includes(j))await page.screenshot({path:root+'/'+width+'-'+story.id+'.jpg',type:'jpeg',quality:90})
      if(!j){
        await hit('#repeat-path')
        assert.equal(await page.locator('.branches button span:visible').count(),0)
      }
      await hit('#try-path')
      await page.waitForSelector('#stage [data-start]')
      const score=await page.innerText('#stage [data-score]'),tick=+(await page.getAttribute('#stage','data-tick'))
      assert.equal(tick,source.tick)
      assert.equal(parseInt(score),source.score)
      await hit('#stage [data-start]')
      assert.equal(await page.getAttribute('#stage .zcplay','data-state'),'playing')
      await hit('#playbox [data-close]')
      await page.waitForSelector('#playbox',{state:'hidden'})
      rows.push({width,id:story.id,choice,observed,score,tick})
      console.log(width,story.id,choice,score,tick)
    }
    await page.close()
  }
  assert.deepEqual(problems,[])
}finally{
  await browser.close()
  await writeFile(root+'/report.json',JSON.stringify({internal:true,rows,problems},null,2))
}
console.log('Verified',rows.length,'choices, paired videos, exact branch frame and gameplay')
