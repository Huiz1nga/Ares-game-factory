// A local recipient gets neither a dev server nor shared storage.
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const root=resolve('output/交付/第17轮')
const names=(await readdir(root,{recursive:true})).filter(f=>f.endsWith('.html')).sort()
const browser=await chromium.launch({channel:'msedge',headless:true})
const result={humanEvidence:false,physicalMobile:false,files:names.length,errors:[],requests:[],opened:[]}
try{
  for(const width of [390,1366]){
    for(const file of names){
      const path=resolve(root,file)
      const notes=[],p=await browser.newPage({viewport:{width,height:width===390?844:915},isMobile:width===390,hasTouch:width===390,offline:true})
      p.on('pageerror',e=>notes.push(e.message.slice(0,90)))
      await p.route(/^https?:/,r=>{result.requests.push(file);return r.abort()})
      p.setDefaultTimeout(20000)
      await p.goto(pathToFileURL(path).href,{waitUntil:'domcontentloaded'})
      await p.waitForFunction(()=>document.body.innerText.trim().length>14&&document.querySelector('button,a[href],canvas'))
      await p.waitForTimeout(400)
      const layout=await p.evaluate(()=>({
        title:document.title.slice(0,48),overflow:document.documentElement.scrollWidth-innerWidth,
        controls:[...document.querySelectorAll('button,a[href],canvas')].filter(x=>x.getBoundingClientRect().width>0&&!x.closest('[hidden]')).length,
        localLinks:[...document.links].filter(x=>x.href.startsWith('file:')&&x.pathname!==location.pathname).map(x=>x.href.split('#')[0].split('?')[0])
      }))
      if(layout.overflow>1||!layout.controls)notes.push('layout '+JSON.stringify(layout).slice(0,118))
      for(const link of new Set(layout.localLinks)){
        try{await readFile(new URL(link))}catch{notes.push('missing local link')}
      }
      if(notes.length)result.errors.push({width,file,notes})
      result.opened.push({width,file:file.replaceAll('\\','/'),sha256:createHash('sha256').update(await readFile(path)).digest('hex'),title:layout.title,controls:layout.controls})
      console.log(width,file,layout.controls,'errors',notes.length)
      await p.close()
    }
  }
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.requests,[])
  assert.equal(result.opened.length,2*names.length)
  result.pass=true
}finally{
  await browser.close()
  await writeFile('.local/p17/final-entries.json',JSON.stringify(result,null,2)+'\n')
}
