import {isolated,loc,sha,read,save,point,seal,origin,cards} from './common.mjs'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const browser=await isolated()
const root='checks/phase6/intent-bench/'
const localURL=origin+'/'+root+'index.html'
const layouts=[['desk',1366,850,'offline'],['phone',390,844,'offline'],['mini',320,640,'index'],['served',375,812,'loopback']]
const proof={browser:browser.version(),start:new Date().toISOString(),mode:'practice-only',files:{},cases:[]}
for(const f of ['index.html','style.css','desk.js','cards.js','matches.js','offline.html'])proof.files[f]=sha(read(f))
try{
  for(const [key,width,height,format] of layouts){
    const mobile=width<800,live=format==='loopback'
    const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',deviceScaleFactor:1,offline:!live,acceptDownloads:true})
    const row={key,width,height,format,clicks:[],requests:[],issues:[],screens:[],seen:0}
    proof.cases.push(row)
    const page=await context.newPage()
    page.setDefaultTimeout(3500)
    await context.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.protocol==='file:')return route.continue()
      row.requests.push(url.pathname)
      if(live&&url.origin===origin&&['index.html','cards.js','style.css','matches.js','desk.js'].some(f=>url.pathname==='/'+root+f)&&route.request().method()==='GET')return route.continue()
      row.issues.push('unexpected request')
      return route.abort()
    })
    page.on('response',r=>{if(live&&r.url()===localURL)row.status=r.status()})
    page.on('pageerror',e=>row.issues.push(e.message.slice(0,130)))
    page.on('console',m=>{if(m.type()==='error')row.issues.push(m.text().slice(0,150))})
    const el=s=>page.locator(s).first()
    const click=async s=>{
      const p=await point(el(s),mobile)
      row.clicks.push({button:s,...p})
      await page.waitForTimeout(35)
    }
    const fit=async()=>{
      const clipped=await page.evaluate(()=>{
        const list=[...document.querySelectorAll('button,h1,h2,.task,.task span,dialog[open],.paper,header,main,body,fieldset,label,legend,#raw,p,.meta,.rail,#modeNote')]
        return [...new Set(list.filter(n=>n.getClientRects().length&&n.scrollWidth>n.clientWidth+2).map(n=>n.id||n.className||n.tagName))]
      })
      assert.deepEqual(clipped,[],key+' clipped '+clipped)
    }
    const shot=async k=>{
      await fit()
      const f='evidence/ui-'+key+'-'+k+'.jpg'
      await page.screenshot({path:loc(f),quality:88,animations:'disabled'})
      row.screens.push(f)
    }
    try{
      const url=live?localURL:pathToFileURL(loc(format+'.html')).href
      const response=await page.goto(url,{waitUntil:'load'})
      row.status=response?.status()
      if(live&&row.status===404){row.warning='local server not serving this directory';continue}
      await el('#idea').waitFor()
      assert.equal(await el('#idea').innerText(),cards[0].idea)
      await shot('home')
      if(mobile)await click('#menu')
      await click('[data-id="02"]')
      await click('#reveal')
      assert.ok(await el('#raw').isVisible())
      await shot('match')
      await click('#save')
      assert.ok((await el('#formMsg').innerText()).length)
      await click('#fidelity label:has([value="gap"])')
      await click('#cause label:has([value="intent"])')
      await click('#save')
      assert.equal(await el('#total').innerText(),'1')
      await click('#self')
      assert.equal(await el('#total').innerText(),'0')
      assert.equal(await el('#raw').innerText(),'')
      assert.equal(await el('#openStudio').isVisible(),true)
      if(mobile)await click('#menu')
      await click('#own')
      await el('#custom').fill('仅在页面内使用的临时想法')
      await click('#reveal')
      assert.equal(await el('#simulation').isVisible(),false)
      assert.equal(await el('#tested').isChecked(),false)
      await shot('personal-empty')
      await click('#records')
      assert.ok(await el('#download').isDisabled())
      await click('#close')
      await click('#practice')
      await click('#records')
      await click('#list button')
      assert.ok(await el('#cause input[value=intent]').isChecked())
      await click('#fidelity label:has([value="unknown"])')
      await click('#save')
      await click('#records')
      await shot('export')
      const [download]=await Promise.all([page.waitForEvent('download'),click('#download')])
      const payload=JSON.parse(readFileSync(await download.path(),'utf8'))
      await download.delete()
      assert.deepEqual(payload,{schema:'zaochang.intent.v1',kind:'practice',set:seal,capture:sha(JSON.stringify(JSON.parse(read('observations.json')))),entries:[{id:'02',reach:'played',fidelity:'unknown'}]})
      row.practiceExport=payload
      await click('#close')
      await click('#self')
      assert.equal(await el('#total').innerText(),'0')
      row.personalCount=0
      await click('#practice')
      await click('#records')
      await click('#list button')
      await click('#remove')
      assert.equal(await el('#total').innerText(),'0')
      // Cycle every card through the public controls on desktop and the smallest touch layout.
      if(key==='desk'||key==='mini'){
        const samples=JSON.parse(read('observations.json')).items
        await click('#prev')
        for(const [i,c] of cards.entries()){
          if(i)await click('#next')
          assert.equal(await el('#idea').innerText(),c.idea)
          await click('#reveal')
          assert.equal(await el('#raw').textContent(),samples[i].suggestion)
          assert.equal(await el('#limit').textContent(),c.limit)
          await fit()
          row.seen++
        }
      }
      assert.deepEqual(row.issues,[])
      row.completed=true
     }catch(e){
      if(live&&row.status===404)row.warning='Existing local server returned 404. Open offline.html directly.'
      else{row.issues.push(e.message.slice(0,380));await page.screenshot({path:loc('evidence/ui-'+key+'-issue.jpg')}).catch(()=>{})}
    }
    finally{
      console.log(key,row.status,row.completed,row.issues,row.seen)
      await context.close()
      save('ui.json',proof)
    }
  }
}finally{await browser.close();proof.end=new Date().toISOString();save('ui.json',proof)}
assert.ok(proof.cases.every(r=>r.completed||r.format==='loopback'&&r.status===404&&r.warning))
