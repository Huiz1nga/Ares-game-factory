// Sequential clean first use. Never invoke an external suggestion service.
import {cards,seal,sha,loc,save,isolated,origin,point} from './common.mjs'
import {readFileSync,mkdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {parseIdea,plan,label,readRecipe} from '../../../studio/forge/all.mjs'
import {games} from '../../../fusion/weave/components.mjs'
const direct=process.argv.includes('--dialog')
const files=['studio/forge/forge.css','studio/forge/app.mjs','studio/forge/all.mjs','studio/forge/index.html','studio/forge/language.mjs','studio/forge/extended.mjs','fusion/weave/components.mjs','fusion/weave/catalog.mjs']
const versions=()=>Object.fromEntries(files.map(p=>[p,sha(readFileSync(loc('../../../'+p)))]))
const data={schema:1,source:'scripted.first-use',entry:direct?'direct-dialog':'front-page',seal,start:new Date().toISOString(),versions:versions(),items:[]}
// Keep the first captured run intact. Subsequent runs get their own comparison directory.
const out=existsSync(loc('observations.json'))?'../../../.local/intent-bench/replay-'+Date.now()+'/':''
console.log('Capture',loc(out||'./'))
mkdirSync(loc(out+'evidence'),{recursive:true})
const browser=await isolated()
data.browser=browser.version()
try{
  for(const [i,c] of cards.entries()){
    const mobile=i%2===0
    const vp=mobile?{width:390,height:844}:{width:1366,height:852}
    const context=await browser.newContext({isMobile:mobile,hasTouch:mobile,viewport:vp,deviceScaleFactor:1,locale:'zh-CN',serviceWorkers:'block'})
    const row={id:c.id,viewport:vp,errors:[],points:[],blocked:[],sources:{}}
    await context.route('**/*',route=>{
      const req=route.request(),u=new URL(req.url())
      if(['data:','blob:'].includes(u.protocol))return route.continue()
      if(req.method()==='GET'&&u.origin===origin&&(/^\/(studio|library|production|fusion|media|covers|research|lab)\//.test(u.pathname)||u.pathname==='/api/forge/ideas')&&!/\/\./.test(u.pathname))return route.continue()
      row.blocked.push(req.method()+' request blocked')
      return route.abort()
    })
    try{
      const page=await context.newPage()
      page.setDefaultTimeout(9500)
      page.on('pageerror',e=>row.errors.push(e.message.slice(0,120)))
      page.on('response',r=>{if(!r.ok()&&r.request().resourceType()==='script')row.errors.push('script '+r.status()+' '+new URL(r.url()).pathname)})
      page.on('response',async r=>{
        const f=new URL(r.url()).pathname.slice(1).replace(/\/$/,'/index.html')
        if(files.includes(f)&&r.ok())try{row.sources[f]=sha(await r.body())}catch{}
      })
      const el=s=>page.locator(s).first()
      const tap=async s=>row.points.push(await point(el(s),mobile))
      const shot=async suffix=>{
        const path='evidence/'+c.id+'-'+suffix+'.jpg'
        await page.screenshot({path:loc(out+path),quality:77,animations:'disabled'})
        return path
      }
      await page.goto(origin+'/studio/forge/'+(direct?'?idea=1':''),{waitUntil:'domcontentloaded'})
      await el('#player canvas').waitFor()
      if(!direct)await tap('#idea')
      await el('#brief[open]').waitFor()
      await el('#words').fill(c.idea)
      await tap('#local')
      await page.waitForTimeout(110)
      const suggestion=el('#suggestion')
      row.suggestion=(await suggestion.innerText()).trim()
      row.offered=await el('#apply').isVisible()
      row.promptShot=await shot('prompt')
      const s=parseIdea(c.idea)
      row.local={matched:s.matched,explanation:s.problem||s.reason||'',gaps:s.gaps}
      assert.equal(row.offered,!!s.matched)
      assert.equal(await el('#words').inputValue(),c.idea)
      if(row.offered){
        const p=plan(s.ids,{difficulty:s.difficulty,seed:42,target:5,picks:s.picks})
        row.plan={titles:p.rows.map(x=>x.title),keys:p.selections.map(v=>v?.key),labels:p.selections.map((v,j)=>v?label(v,j):null),status:p.status}
        await tap('#apply')
        await el('#brief').waitFor({state:'hidden'})
        await page.waitForTimeout(170)
        await el('#player .missing,#player canvas').waitFor()
        row.landed=await page.evaluate(()=>{
          const text=s=>document.querySelector(s)?.innerText.trim()||''
          return {name:text('#name'),scope:text('#scope'),notice:text('#notice'),missing:text('#player .missing'),help:text('#consult'),roles:[...document.querySelectorAll('#roles .reference')].map(r=>r.innerText.trim()),instructions:text('[data-instructions]')}
        })
        row.appliedShot=await shot('applied')
        if(!row.landed.missing){
          await el('#json:enabled').waitFor()
          await tap('[data-start]')
          await el('.zcplay[data-state="playing"]').waitFor()
          if(mobile&&await el('.zcplay [data-key]:visible').count())await tap('.zcplay [data-key]:visible')
          else {await page.keyboard.press('ArrowRight',{delay:120});row.keyboard='ArrowRight'}
          await page.waitForTimeout(145)
          await tap('[data-pause]')
          await el('.zcplay[data-state="paused"]').waitFor()
          const [d]=await Promise.all([page.waitForEvent('download'),tap('#json')])
          const raw=JSON.parse(readFileSync(await d.path(),'utf8'))
          await d.delete()
          const decoded=readRecipe(raw)
          row.actual={config:raw.applied,keys:decoded.selections.map(v=>v.key),titles:decoded.rows.map(r=>r.title),hash:raw.sha256,paused:true}
          const g=games[row.actual.config.engine]
          row.action=g.variants[row.actual.config.pattern]
          row.boundary=g.omits
        }
      }
    }catch(e){row.errors.push(e.message.slice(0,420))}
    finally{
      await context.close()
      data.items.push(row)
      console.log(c.id,row.offered,row.action||row.suggestion,row.errors)
      save(out+'observations.json',data)
    }
    if(data.items.filter(x=>x.viewport.width===vp.width&&x.errors.length&&!x.points.length).length>=2)throw Error('Two startup failures. Stop and inspect before rescanning.')
  }
}finally{
  await browser.close()
  data.end=new Date().toISOString()
  data.endVersions=versions()
  save(out+'observations.json',data)
}
assert.ok(data.items.every(v=>!v.errors.length&&v.blocked.length===0))
if(out){
  const before=JSON.parse(readFileSync(loc('observations.json'),'utf8'))
  const diffs=data.items.map((v,i)=>{
    const old=before.items[i]
    return {id:v.id,replyChanged:v.suggestion!==old.suggestion,before:old.actual?.keys||null,after:v.actual?.keys||null,exportChanged:v.actual?.hash!==old.actual?.hash}
  })
  save(out+'changes.json',diffs)
  console.log('Different replies',diffs.filter(v=>v.replyChanged).length,'different exports',diffs.filter(v=>v.exportChanged).length)
}
