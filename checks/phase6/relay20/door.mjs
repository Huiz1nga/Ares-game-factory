import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve,join,relative} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {programs} from '../../../studio/highlights/decide/programs.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const dir=resolve(process.argv[2]||'output/交付/第20轮'),url=pathToFileURL(join(dir,'先看这里.html')).href
const out=resolve(process.env.ZC_ENTRY_OUT||'.local/p20/production-check')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME})
const widths=[1366,390,320,768,826,1024],hash=buf=>createHash('sha256').update(buf).digest('hex')
const evidence={internal:true,touchEmulation:true,onDevice:false,humanEvidence:false,widths,entries:[],errors:[],requests:[]}
async function page(w){
  const m=w<800,p=await browser.newPage({offline:true,viewport:{width:w,height:m?840:900},isMobile:m,hasTouch:m,reducedMotion:'reduce'})
  p.on('pageerror',e=>evidence.errors.push(e.message.slice(0,120)))
  p.setDefaultTimeout(7200)
  await p.route(/^https?:/,r=>{evidence.requests.push('outbound');return r.abort()})
  await p.goto(url)
  return p
}
const fit=async p=>assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('html,body,dialog[open],.actions,.steps,.grid,.downloads,header')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className||n.tagName)),[])
const camera=async (p,k)=>p.screenshot({type:'jpeg',quality:89,path:join(out,k+'.jpg')})
try{
  for(const width of widths){
    const p=await page(width)
    try{
      await fit(p)
      const links=await p.locator('a').evaluateAll(e=>e.map(x=>x.getAttribute('href')))
      assert.equal(await p.locator('.grid .card').count(),12)
      assert.equal(await p.locator('.grid .extra').count(),4)
      for(const f of links){
        if(f.startsWith('#'))assert.equal(await p.locator(f).count(),1)
        else{const path=fileURLToPath(new URL(f,url));assert(!relative(dir,path).startsWith('..')&&existsSync(path),f)}
      }
      if(width===390||width===1366)await camera(p,'guide-'+width)
      await p.locator('summary').click()
      await fit(p)
      assert.match(await p.locator('details[open]').innerText(),/3 分/)
      await p.locator('img').evaluateAll(async els=>{await Promise.all(els.map(n=>n.decode()))})
      if(width===320||width===1366){
        await p.locator('details').evaluate(n=>n.scrollIntoView({block:'center'}))
        await camera(p,'hand-'+width)
      }
    }finally{await p.close()}
  }
  if(!process.argv.includes('--preview'))for(const [i,item] of programs.entries()){
    const w=widths[i%3],p=await page(w)
    try{
      const link=p.locator('.grid .card').nth(i)
      const href=await link.getAttribute('href')
      assert(href.endsWith('-'+item.title+'.html'))
      await link[w<800?'tap':'click']()
      await p.locator('#game [data-start]').waitFor()
      assert.match(await p.locator('#game [data-start]').innerText(),/接手/)
      assert.equal(await p.locator('#game .zc-invite').getAttribute('data-goal'),item.ticket.key)
      const pixels=()=>p.locator('#game canvas').evaluate(e=>e.toDataURL('image/png'))
      const stamp=hash(await pixels())
      const open=p.locator('#game [data-split=open]')
      await open.click()
      const dlg=p.locator('dialog.zc-split[open]')
      for(let pick=0;pick<2;pick++){
        await dlg.locator('[data-pick="'+pick+'"]').click()
        await dlg.locator('[data-pick="'+pick+'"][data-seen=true]').waitFor()
      }
      await dlg.locator('.zc-finish:not([hidden]) canvas').last().waitFor()
      const results=await dlg.locator('.zc-finish section span').allTextContents()
      assert.equal(results.length,2);assert.notEqual(...results)
      await fit(p)
      await dlg.locator('[data-close]').click()
      await p.locator('#game .zc-split').waitFor({state:'detached'})
      assert.equal(await p.locator('#game canvas').count(),1)
      assert.equal(stamp,hash(await pixels()))
      const raw=readFileSync(fileURLToPath(p.url()))
      evidence.entries.push({id:item.id,w,href,sha256:hash(raw),openingStill:stamp,afterClosing:'identical',results})
    }finally{await p.close()}
  }
  if(!process.argv.includes('--preview')){
    assert.equal(evidence.entries.length,12)
    for(const selector of ['.grid .extra','#different .actions a','.letters a']){
      const root=await page(390)
      try{
        if(selector==='.letters a')await root.locator('summary').click()
        const hrefs=await root.locator(selector).evaluateAll(ns=>ns.map(e=>e.href))
        for(const href of hrefs){
          const u=await page(390)
          try{
            await u.goto(href)
            await u.locator('#game [data-start]').waitFor()
            await fit(u)
            const title=await u.locator('#game [data-caption]').innerText()
            const task=await u.locator('#game .zc-invite').count()===1?await u.locator('#game .zc-invite').getAttribute('data-goal'):null
            if(selector==='.grid .extra')assert(task)
            ;(evidence.examples??=[]).push({selector,task,title,sha256:hash(readFileSync(fileURLToPath(href)))})
          }finally{await u.close()}
        }
      }finally{await root.close()}
    }
    assert.equal(evidence.examples.length,9)
  }
  assert.deepEqual(evidence.errors,[]);assert.deepEqual(evidence.requests,[])
  console.log('entry page fit',widths,'offline navigation, no network')
}finally{
  await browser.close()
  writeFileSync(join(out,'proof.json'),JSON.stringify(evidence,null,2)+'\n')
}
