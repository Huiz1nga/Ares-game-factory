import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
import {join,resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const stage=resolve('.local/p22',process.argv[2]),source=join(stage,'page')
const info=JSON.parse(readFileSync(join(source,'edition.json')))
const anchors=JSON.parse(readFileSync(join(stage,'anchors.json')))
const {open,shot,report,close,path}=await harness(join(stage,process.argv[3]||'watch'))
const file=process.argv[4]?resolve(process.argv[4]):join(source,info.file)
report.sha=sha(readFileSync(file))
let p,error
const wides=[[1440,900,15.65],[390,844,8.4],[320,700,22.9],[844,390,11.8],[568,320,4.1],[1152,720,.8]]
const t=(element,w)=>element[w<600?'tap':'click']()
try{
 assert.equal(info.sha,report.sha)
 for(const [w,h,sec]of wides){
   const reduced=w===320
   p=await open(pathOf(file),w,h,false,reduced?'reduce':'no-preference')
   p.setDefaultTimeout(15500)
   await p.locator('#cine[open]').waitFor()
   await p.waitForFunction(stop=>{const m=document.querySelector('video');return m.readyState>=2&&(stop||m.currentTime>.24)},reduced)
   assert.equal(await p.locator('#reel').evaluate(v=>v.paused),reduced)
   const pick=p.locator('[data-pick]')
   assert.equal(await pick.count(),5)
   assert.equal(await p.locator('#join').isVisible(),true)
   const clip=await p.evaluate(()=>{
     const m=document.querySelector('#reel'),d=document.querySelector('#cine')
     return {width:innerWidth,height:innerHeight,overflow:d.scrollWidth-d.clientWidth,film:m.duration,
       boxes:[...d.querySelectorAll('button,h2')].filter(el=>el.clientWidth&&el.scrollWidth-el.clientWidth>3).map(el=>el.innerText),
       below:Math.round(document.querySelector('#change').getBoundingClientRect().bottom-innerHeight)}
   })
   await shot(p,'feed-'+w)
   assert.equal(clip.overflow,0)
   assert(clip.below<=0,JSON.stringify(clip))
   assert.deepEqual(clip.boxes,[])
   assert(Math.abs(clip.film-23.3)<.08)
   for(const k of ['ski','board','bike','wing','tour']){
     await t(p.locator('[data-pick='+k+']'),w)
     await p.waitForFunction(()=>document.querySelector('video').readyState>=2)
     assert.equal(await p.locator('#join').isVisible(),k==='tour')
   }
   if(!reduced)await t(p.locator('#motion'),w)
   await p.locator('#reel').evaluate((movie,time)=>new Promise(ok=>{
     movie.addEventListener('seeked',()=>ok(),{once:true})
     movie.currentTime=time
   }),sec)
   const [at,gate,last]=anchors.map[Math.round(sec*30)]
   const label=await p.locator('#section').innerText()
   assert.equal(label,last?'最后三门':'第 '+gate+' – '+(gate+2)+' 道')
   await shot(p,'cue-'+w)
   await t(p.locator('#join'),w)
   const f=p.frameLocator('iframe')
   await f.locator('#panel[data-kind=ready]').waitFor()
   await p.locator('body.big #tweak').waitFor()
   await shot(p,'take-'+w)
   const fit=await f.locator('#actions').evaluate(n=>({height:innerHeight,bottom:Math.ceil(n.getBoundingClientRect().bottom)}))
   assert(fit.height>=fit.bottom,JSON.stringify(fit))
   const body=await f.locator('#details').innerText()
   assert(body.includes('第 '+gate+' – '+(gate+2)+' 道')&&body.includes('AI 示范'))
   assert.equal(await p.locator('#reel').evaluate(v=>v.paused),true)
   const title=await p.locator('#name').innerText()
   const kit=title.split(' · ')[0]
   assert(title.endsWith(' · 三门挑战')&&body.split('\n')[0].includes(kit==='越野摩托'?'摩托':kit))
   assert.equal(await p.locator('#state').innerText(),'等待接手')
   const [d]=await Promise.all([p.waitForEvent('download'),t(f.locator('#actions').getByText('导出挑战'),w)])
   const name='shot-'+w+'.html'
   await d.saveAs(path(name))
   const raw=readFileSync(path(name)),data=JSON.parse(raw.toString().match(/id="trail-run" type="application\/json">([^<]*)<\/script>/)[1])
   assert.equal(data.at,at)
   assert.deepEqual(data.cfg,anchors.cfg)
   report.files.push({name,bytes:raw.length,sha:sha(raw),at,gate})
   const q=await open(pathOf(path(name)),w,h,false)
   await q.locator('#panel[data-kind=ready]').waitFor()
   assert.equal(await q.locator('#details').innerText(),body)
   await q.close()
   await t(p.locator('#tweak'),w)
   assert.equal(await p.locator('body.big').count(),0)
   assert.equal(await p.locator('#routes [aria-pressed=true]').getAttribute('data-key'),'tour')
   assert.equal(await p.locator('iframe').count(),1)
   await shot(p,'edit-'+w)
   report.checks.push({...clip,label,at,gate,body,fit,title})
   console.log(w,label,at,clip.below)
   await p.close();p=null
 }
}catch(e){if(p){await shot(p,'failed').catch(()=>{});console.log(report.errors,(await p.locator('#state').innerText().catch(()=>'')))}error=e}finally{await close(error)}
