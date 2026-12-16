// The offline module may still be loading at DOMContentLoaded. Click at
// the first visible opportunity, without a fixed delay or second attempt.
import {fromParams} from '../../../studio/highlights/share/index.mjs'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true})
const folder=process.argv[2]
const base=process.env.ZC_BASE||'http://127.0.0.1:47361'
const url=folder?pathToFileURL(resolve(folder,'index.html')).href:base+'/studio/highlights/'
const mode=folder?'kit':'web'
const out='.local/p17/first-click-'+mode
const runs=[],errors=[]
await mkdir(out,{recursive:true})
try{
  for(const width of [1366,390,320])for(const id of [96,98,99,100]){
    const touch=width<600
    const context=await browser.newContext({viewport:{width,height:touch?820:932},hasTouch:touch,isMobile:touch,offline:!!folder})
    const p=await context.newPage()
    p.on('pageerror',e=>errors.push(e.message.slice(0,160)))
    p.setDefaultTimeout(15000)
    await p.route(/^https?:/,r=>{
      if(!folder&&r.request().url().startsWith(base+'/'))return r.continue()
      errors.push('nonlocal');return r.abort()
    })
    await p.goto(url+'?clip=clip-'+id,{waitUntil:'domcontentloaded'})
    const start=await p.evaluate(()=>{
      const a=document.querySelector('#remix'),hero=document.querySelector('#feature')
      return {linked:a.hasAttribute('href'),visible:getComputedStyle(a).visibility==='visible',inert:hero.inert}
    })
    assert.ok(start.linked||(!start.visible&&start.inert),'premature link '+id)
    let requested
    p.on('request',r=>{if(r.isNavigationRequest()&&new URL(r.url()).searchParams.has('mix'))requested=r.url()})
    const button=p.locator('#remix')
    await button[touch?'tap':'click']()
    await p.locator('[data-baton="source"]').waitFor()
    assert.ok(requested,'expected navigation to the original recipe')
    assert.equal(fromParams(new URL(requested).searchParams).postId,'clip-'+id)
    runs.push({width,id,...start,remix:1})
    await context.close()
  }
  assert.deepEqual(errors,[])
  console.log(mode,runs.length,'single-action remixes, deferred',runs.filter(x=>!x.linked).length)
}finally{
  await browser.close()
  await writeFile(out+'/receipt.json',JSON.stringify({mode,errors,runs,humanEvidence:false},null,2)+'\n')
}
