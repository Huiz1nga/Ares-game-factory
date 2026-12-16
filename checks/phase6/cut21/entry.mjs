// The reading room must be movable and each linked game must boot offline.
import {resolve,join,sep} from 'node:path'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {harness,pathOf,sha} from './browser.mjs'
const root=resolve(process.argv[2]||'output/交付/第21轮'),url=pathOf(join(root,'先看这里.html'))
const {open,fit,shot,close,report}=await harness(process.argv[3]||'.local/p21/door')
const files=new Set()
let err
try{
  for(const w of [1366,390,320]){
    const p=await open(url,w,w===1366?860:w===390?844:710,false)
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
    await p.evaluate(()=>scrollTo(0,0))
    await shot(p,'guide-'+w)
    await p.locator('summary').click()
    const overflow=await p.evaluate(()=>({width:document.documentElement.scrollWidth,max:innerWidth,bad:[...document.querySelectorAll('a,summary')].map(x=>x.getBoundingClientRect()).filter(b=>b.width&&(b.left< -1||b.right>innerWidth+1||b.height<40)).map(b=>[b.left,b.right,b.height])}))
    assert(overflow.width<=overflow.max+1,JSON.stringify(overflow))
    assert.deepEqual(overflow.bad,[])
    await p.locator('#pick').scrollIntoViewIfNeeded()
    if(w===390)await shot(p,'select-'+w)
    const destination=resolve(fileURLToPath(await p.locator('.hero a.main').evaluate(a=>a.href)))
    const club=JSON.parse(readFileSync('.local/p21/club-c/club.json'))
    assert.equal(sha(readFileSync(destination)),club.sha)
    // The club has a dedicated, separately retained end-to-end receipt.
    // Only verify the launcher's link target here, never mix up those results.
    report.checks.push({width:w,links:links.length,linkedDemo:club.sha,overflow})
    await p.close()
  }
  assert.equal(files.size,37)
  report.openings=[]
  for(const f of files){
    const name=f.slice(root.length+1).replaceAll('\\','/')
    if(!name.includes('/')||!name.endsWith('.html'))continue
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
  console.log('files',files.size,'independent games',report.openings.length)
}catch(e){err=e;console.error(e.message)}finally{await close(err)}
