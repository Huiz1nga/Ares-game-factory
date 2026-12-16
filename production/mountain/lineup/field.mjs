// Run the shipped field page against a genuine browser clock. Device remains
// "desktop" even at mobile viewport sizes. Do not synthesize thermal opinions.
import {harness,sha,pathOf} from '../../../checks/phase6/cut21/browser.mjs'
import assert from 'node:assert/strict'
import {join,resolve} from 'node:path'
import {readFileSync} from 'node:fs'
const dir=resolve('.local/p22',process.argv[2])
const early=process.argv[3]==='short'
const file=process.argv[4]?resolve(process.argv[4]):join(dir,'field.html')
const {open,path,report,close,shot,save}=await harness(join(dir,early?'field-short':'field-long-ok'))
report.sha=sha(readFileSync(file));report.actualTime=true
const target=JSON.parse(readFileSync(join(dir,'page/edition.json'))).engine
const p=await open(pathOf(file),early?390:1152,early?844:720,false,'no-preference')
const go=async locator=>locator.click({timeout:18000})
const f=p.frameLocator('iframe'),b=f.locator('body')
const state=()=>b.getAttribute('data-state')
const read=()=>p.locator('#clock').innerText()
let error
try{
 await p.selectOption('#device','desktop')
 await p.fill('#model','Desktop Chromium / controlled viewport / scripted checks')
 await shot(p,'intro')
 await go(p.locator('#begin'))
 await f.locator('#start:enabled').waitFor({timeout:16000})
 assert.equal(await f.locator('#courseName').innerText(),'全山接力')
 await go(f.locator('#start'))
 await f.locator('body[data-state=play]').waitFor()
 let start=Date.now(),held=new Set(),swaps=[],rotated=false,cycles=0,n=0,last=''
 const press=async(key,need)=>{
   if(held.has(key)===need)return
   if(need){await p.keyboard.down(key);held.add(key)}else{await p.keyboard.up(key);held.delete(key)}
 }
 while(Date.now()-start<(early?24000:810000)){
   const [mode,kit,guide,action,feed]=await b.evaluate(body=>{
      const el=key=>body.ownerDocument.getElementById(key).textContent
      return [body.dataset.state,el('sportLabel'),el('cue'),el('hold'),el('feed')]
   })
   if(mode==='play'){
     if(kit!==last){swaps.push(kit);last=kit}
     await press('ArrowLeft',guide==='向左')
     await press('ArrowRight',guide==='向右')
     await press('Space',action==='油门'||action==='蓄力'&&!/转体|后空翻|抓板/.test(feed)||action==='俯冲'&&guide==='对准光环'&&n%23<4)
     n++
     if(!rotated&&n>23){
        for(const key of held)await p.keyboard.up(key)
        held.clear()
        await go(f.locator('#pause'))
        await f.locator('body[data-state=paused]').waitFor()
        await p.waitForTimeout(760)
        const frozen=await read()
        await p.setViewportSize(early?{width:844,height:390}:{width:390,height:844})
        await p.waitForTimeout(1290)
        assert.equal(await read(),frozen)
        await shot(p,'rotated')
        await go(f.locator('#actions .primary'))
        await f.locator('body[data-state=play]').waitFor()
        rotated=true
     }
     if(n===50){await shot(p,'riding');if(!early)await p.setViewportSize({width:1152,height:720})}
     if(n%24===0){
        const time=await read()
        if(!early&&/^10:/.test(time)||early&&n>=72)break
     }
   }else if(['won','lost'].includes(mode)){
     for(const key of held)await p.keyboard.up(key)
     held.clear()
     const summary=await f.locator('#details').innerText()
     const time=await read()
     const units=[...new Set(swaps)]
     cycles++
     report.checks.push({cycles,mode,time,units,summary})
     save('progress.json',JSON.stringify(report,null,2)+'\n')
     console.log('Lap',cycles,mode,time,units.length)
     if(cycles===1)await shot(p,'lap')
     if(early||/^10:/.test(time))break
     swaps=[];last=''
     await go(f.locator('#actions .primary'))
     await f.locator('body[data-state=play]').waitFor()
   }else if(mode==='coast'){
     // The game lets the rider cross the line before presenting the result.
     for(const key of held)await p.keyboard.up(key)
     held.clear()
     await f.locator('body[data-state=won],body[data-state=lost]').waitFor({timeout:9000})
   }else throw Error(mode)
   await p.waitForTimeout(110)
 }
 for(const key of held)await p.keyboard.up(key)
 await shot(p,'last')
 await go(p.locator('#end'))
 await p.locator('#result:not([hidden])').waitFor()
 await shot(p,'report')
 const [download]=await Promise.all([p.waitForEvent('download'),p.locator('#export').click()])
 await download.saveAs(path('reading.json'))
 const raw=readFileSync(path('reading.json')),r=JSON.parse(raw)
 report.files.push({name:'reading.json',sha:sha(raw),bytes:raw.length})
 const m=r.measure
 console.log(r.app,m.playSec,m.frames,m.avgFps,m.p95Ms,m.over100,m.seen,r.unload)
 assert.equal(r.device.selfReported,'desktop')
 assert.equal(r.testMode,'tour')
 assert.equal(r.app,'alpine-line@tour22-create')
 assert.equal(r.playerPackageSha256,target)
 assert.equal(r.unload,'acknowledged')
 assert.equal(r.deviceEvidence.targetReached,!early)
 assert.equal(r.deviceEvidence.bothOrientations,true)
 assert.equal(r.deviceEvidence.review,'pending human review')
 assert(m.pauses>0&&m.frames>0&&!m.webglLoss&&!m.errors&&!m.disposalError)
 if(!early)assert(m.playSec>=600&&m.seen.length===4&&cycles>=7)
 assert.equal(await p.locator('iframe').count(),0)
 await p.close()
}catch(e){await shot(p,'error').catch(()=>{});error=e}finally{await close(error)}
