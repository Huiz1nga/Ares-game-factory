// Capture a real renderer replay using the game's own export, not a stitched image.
import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.local/p22/traverse',out=process.argv[3]||'record'
const file=join(dir,'燃雪山脊-全山接力.html')
const {open,shot,close,path,report}=await harness(join(dir,out))
report.sha=sha(readFileSync(file));report.from='team / AI controls, game capture'
let err
try{
 const width=+(process.argv[4]||1600),height=width*9/16
 const p=await open(pathOf(file),width,height,false,'no-preference')
 const warnings=[]
 p.on('console',m=>{if(['warning','error'].includes(m.type())&&warnings.length<12)warnings.push(m.text().slice(0,125))})
 await p.locator('#start:enabled').waitFor()
 await p.waitForTimeout(660);await shot(p,'lobby')
 await p.locator('#watch').click()
 await p.locator('#rec').waitFor()
 await p.waitForTimeout(450);await p.locator('#rec').click()
 const measure=await p.evaluate(async()=>{
  const caption=document.getElementById('movieCaption'),meter=document.getElementById('movieMeter'),save=document.getElementById('save')
  const start=performance.now(),cuts=[];let prev=null,frames=0,last=start,longest=0
  while(performance.now()-start<58000&&save.hidden){
    await new Promise(requestAnimationFrame)
    const now=performance.now()
    if(caption.innerText!==prev)cuts.push([prev=caption.innerText,Math.round(now-start)])
    longest=Math.max(now-last,longest);last=now;frames++
  }
  return {cuts,frames,maxInterval:Math.round(longest),elapsed:Math.round(performance.now()-start),loaded:meter.style.width,width:document.getElementById('world').width,height:document.getElementById('world').height}
 })
 report.checks.push({measure,warnings})
 assert.equal(measure.cuts.length,9);assert.equal(measure.loaded,'100%')
 const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#save').click()])
 const name='reel.'+d.suggestedFilename().split('.').at(-1)
 await d.saveAs(path(name))
 const data=readFileSync(path(name))
 report.files.push({name,bytes:data.length,sha:sha(data)})
 assert.equal(await p.locator('#grab').innerText(),'挑战最后三门')
 await p.locator('#grab').click()
 await p.locator('#panel[data-kind=ready]').waitFor()
 const at=await p.locator('#details').innerText()
 assert(at.includes('第 34 – 36 道'))
 report.checks.push({at});await shot(p,'last')
 await p.close()
}catch(e){err=e}finally{await close(err)}
