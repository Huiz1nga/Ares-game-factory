// The reading room must be movable and each linked game must boot offline.
import {resolve,join,sep} from 'node:path'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {harness,pathOf,sha} from '../cut21/browser.mjs'
const root=resolve(process.argv[2]||'output/交付/第22轮'),url=pathOf(join(root,'先看这里.html'))
const {open,fit,shot,close,report}=await harness(process.argv[3]||'.local/p22/door')
const files=new Set()
const manifest=JSON.parse(readFileSync(process.argv[4]||'docs/pm/evidence/round22/delivery.json'))
const directory=new Map(manifest.files.map(f=>[f.name,f]))
for(const [name,entry] of directory)assert.equal(sha(readFileSync(join(root,name))),entry.sha256,name)
const alpine=directory.get(manifest.examples.ski)
let err
try{
  for(const w of [1366,390,320]){
    const p=await open(url,w,w===1366?860:w===390?844:710,false,w===1366?'no-preference':'reduce')
    const links=await p.locator('a[href]').evaluateAll(nodes=>nodes.map(a=>a.href))
    for(const l of links){
      const u=new URL(l)
      assert.equal(u.protocol,'file:')
      const f=resolve(fileURLToPath(u))
      assert(f.startsWith(root+sep)&&existsSync(f),l)
      if(u.hash)assert.equal(await p.locator(u.hash).count(),1)
      else files.add(f)
    }
    await p.evaluate(async()=>{for(const img of document.images){img.loading='eager';await img.decode()}})
    await p.waitForFunction(()=>document.querySelector('video').readyState>=3)
    if(w===1366){
      await p.waitForFunction(()=>document.querySelector('video').currentTime>.35)
    }else assert.equal(await p.locator('video').evaluate(v=>v.paused),true)
    await p.evaluate(()=>scrollTo(0,0))
    await shot(p,'guide-'+w)
    await p.locator('summary').click()
    const overflow=await p.evaluate(()=>({width:document.documentElement.scrollWidth,max:innerWidth,bad:[...document.querySelectorAll('a,summary')].map(x=>x.getBoundingClientRect()).filter(b=>b.width&&(b.left< -1||b.right>innerWidth+1||b.height<40)).map(b=>[b.left,b.right,b.height])}))
    assert(overflow.width<=overflow.max+1,JSON.stringify(overflow))
    assert.deepEqual(overflow.bad,[])
    await p.locator('#pick').scrollIntoViewIfNeeded()
    if(w===390)await shot(p,'select-'+w)
    const destination=resolve(fileURLToPath(await p.locator('.hero a.main').evaluate(a=>a.href)))
    assert.equal(sha(readFileSync(destination)),alpine.sha256)
    if(w===1366){
      await p.locator('.hero a.main').click()
      await p.locator('#cine[open]').waitFor()
      assert.equal(await p.locator('#sports-nav button').count(),4)
    }
    // The club has a dedicated, separately retained end-to-end receipt.
    // Only verify the launcher's link target here, never mix up those results.
    report.checks.push({width:w,links:links.length,linkedDemo:alpine.sha256,overflow})
    await p.close()
  }
  assert.equal(files.size,directory.size-1)
  report.openings=[]
  for(const f of files){
    const name=f.slice(root.length+1).replaceAll('\\','/')
    if(!name.includes('/')&&!name.startsWith('蛋糕店-')||!name.endsWith('.html'))continue
    const source=readFileSync(f),x=decodeReturn(source.toString())
    assert(!x.discarded,name)
    const p=await open(pathOf(f),report.openings.length%2?390:1280,850,false)
    await p.locator('#game [data-start]').waitFor()
    assert.equal(await p.locator('#game').count(),1)
    if(x.take)await p.locator('[data-take=watch]').waitFor()
    if(x.ticket)assert.match(await p.locator('#game').innerText(),/随附挑战|收到的挑战/)
    await fit(p,'#game')
    const score=await p.locator('#game [data-score]').innerText()
    report.openings.push({name,sha:sha(source),score,task:x.ticket?.key||null,cut:x.take?.end||null,progress:x.point?.end||null})
    await p.close()
  }
  assert.equal(report.openings.length,32)
  for(const k of ['gift','sprint','hard','hardCard']){
    const name=manifest.examples[k],url=pathOf(join(root,name))
    const p=await open(url,k==='hardCard'?390:1280,844,false)
    const editable=k==='gift'||k==='hardCard'
    p.setDefaultTimeout(18000)
    if(editable){
      await p.locator('#race:enabled').waitFor()
      assert((await p.locator('#original-rules').innerText()).includes('门宽 '+(k==='gift'?16:9)+' m'))
      await p.locator('#race').click()
    }else await p.locator('#start').click()
    const host=editable?p.frameLocator('iframe'):p
    await host.locator('body[data-state=play]').waitFor()
    assert.equal(await host.locator('#sportLabel').innerText(),'单板')
    await p.close()
    ;(report.snow||=[]).push(name)
  }
  console.log('files',files.size,'independent games',report.openings.length)
}catch(e){err=e;console.error(e.message)}finally{await close(err)}
