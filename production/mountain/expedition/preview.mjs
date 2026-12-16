// Start on the actual local HTML. Only real video decoding and a loaded player count.
import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const dir=process.argv[2]||'.local/p22/alpine-a'
const edition=JSON.parse(readFileSync(join(dir,'edition.json')))
const file=join(dir,edition.file)
assert.equal(sha(readFileSync(file)),edition.sha)
const {open,shot,close,report}=await harness(dir+'/preview')
report.sha=edition.sha
let error
try{
 for(const [w,h,s] of [[1440,900,'ski'],[390,844,'bike'],[320,705,'board'],[966,688,'wing']]){
  const mobile=w<600
  const p=await open(pathOf(file),w,h,false,mobile?'reduce':'no-preference')
  await p.locator('#cine[open]').waitFor()
  const video=p.locator('video#reel')
  await p.waitForFunction(()=>document.querySelector('video').readyState>=2)
  assert.equal(await p.locator('iframe').count(),0)
  if(mobile)assert(await video.evaluate(v=>v.paused))
  if(s!=='ski')await p.locator('[data-pick="'+s+'"]').click()
  const clips={}
  for(const key of [s,...['ski','board','bike','wing'].filter(k=>k!==s)]){
    if(key!==s)await p.locator('[data-pick="'+key+'"]').click()
    await p.waitForFunction(()=>document.querySelector('video').readyState>=2)
    if(await video.evaluate(v=>v.paused))await p.locator('#motion').click()
    await p.waitForFunction(()=>document.querySelector('video').currentTime>.35)
    await p.locator('#motion').click()
    const meta=await video.evaluate(v=>[v.videoWidth,v.videoHeight,v.duration,v.muted,v.paused,v.currentTime])
    assert.deepEqual([meta[0],meta[1],meta[3],meta[4]],[800,450,true,true])
    assert(meta[2]>4&&meta[2]<6.1)
    assert.equal(await p.locator('#cine [aria-pressed=true]').getAttribute('data-pick'),key)
    clips[key]=meta
    if(mobile)await p.locator('#cine').evaluate(e=>e.scrollTop=0)
    if(s===key||w===1440)await shot(p,'show-'+w+'-'+key)
    const fit=await p.locator('#cine').evaluate(e=>({
      body:document.documentElement.scrollWidth,w:innerWidth,W:e.clientWidth,scroll:e.scrollWidth,
      invalid:[...e.querySelectorAll('button:not([hidden])')].filter(b=>{const r=b.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.height<39}).map(b=>b.innerText)
    }))
    assert(fit.body<=fit.w+1&&fit.scroll<=fit.W+1,JSON.stringify(fit))
    assert.deepEqual(fit.invalid,[])
  }
  report.checks.push({w,h,s,clips})
  console.log(w,'4 motion clips')
  await p.close()
 }
}catch(e){error=e;console.error(e.message)}
await close(error)
