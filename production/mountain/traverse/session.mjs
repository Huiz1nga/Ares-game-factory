// Sustained activity on the unpacked client. Timers below measure wall time and
// the game's own elapsed field. They do not claim phone FPS or human enjoyment.
import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
import {join,resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder=resolve(process.argv[2]||'.local/p22/traverse-rc3/as-received')
const file=join(folder,'燃雪山脊-全山接力.html')
const {open,shot,report,save,close}=await harness(process.argv[3]||'.local/p22/traverse-rc3/endurance')
report.sha=sha(readFileSync(file))
report.realTime=true;report.input='keyboard via visible HUD';report.active=0
report.device='desktop browser, 1366 x 768, no touch emulation, no virtual clock'
let error
try{
 const p=await open(pathOf(file),1366,768,false,'no-preference')
 const warnings=new Set()
 p.on('console',m=>{if(['error','warning'].includes(m.type()))warnings.add(m.text().slice(0,172))})
 const go=async s=>p.locator(s).click({timeout:15000})
 for(let i=0;report.active<600&&i<11;i++){
   const lead=['ski','board','bike'][i%3]
   if(i)await go('#sun')
   await go('[data-sport="'+lead+'"]')
   const sky=await p.locator('#weather').innerText()
   assert.equal(await p.locator('#courseName').innerText(),'全山接力')
   await go('#start')
   let before=Date.now(),start=before,samples=0,largestGap=0,changes=0
   const held=new Set(),kits=[]
   const press=async(k,want)=>{
     if(want===held.has(k))return
     if(want){await p.keyboard.down(k);held.add(k)}else{await p.keyboard.up(k);held.delete(k)}
     changes++
   }
   while(Date.now()-start<116000){
     const [state,sport,signal,action,km,feed]=await p.evaluate(()=>{
       const field=id=>document.getElementById(id).textContent
       return [document.body.dataset.state,field('sportLabel'),field('cue'),field('hold'),field('km'),field('feed')]
     })
     if(state!=='play')break
     if(kits.at(-1)!==sport)kits.push(sport)
     const now=Date.now()
     largestGap=Math.max(largestGap,now-before);before=now
     assert(Number(km)>0)
     await press('ArrowLeft',signal==='向左')
     await press('ArrowRight',signal==='向右')
     await press('Space',action==='油门'||action==='蓄力'&&!/转体|后空翻|抓板/.test(feed)||action==='俯冲'&&signal==='对准光环'&&samples%23<4)
     samples++
     await p.waitForTimeout(113)
   }
   const wall=Date.now()-start
   for(const key of held)await p.keyboard.up(key)
   await p.locator('body[data-state=won],body[data-state=lost]').waitFor()
   const stat=await p.locator('#details').innerText()
   const match=stat.match(/(\d+):(\d+[.]\d+) \+/)
   const active=Number(match[1])*60+Number(match[2])
   report.active=Number((report.active+active).toFixed(2))
   report.checks.push({lead,sky,active,wall,changes,samples,largestGap,kits,stat})
   save('ongoing.json',JSON.stringify(report,null,2)+'\n')
   assert.equal(await p.locator('body').getAttribute('data-state'),'won')
   assert(new Set(kits).size===4&&kits.length===5)
   assert(wall-active*1000<5000&&wall-active*1000>-1200)
   if(i===0||report.active>=600)await shot(p,'finish-'+(i+1))
   await p.locator('#actions .movie').click()
   await p.locator('#grab:enabled').waitFor()
   assert((await p.locator('#movieName').innerText()).includes('本局'))
   await p.waitForTimeout(720)
   await go('#exitFilm')
   await p.locator('#actions').getByText('大厅').click()
   await p.locator('body[data-state=lobby]').waitFor()
   console.log('leg',i+1,'total in play',report.active,'s')
 }
 report.warnings=[...warnings]
 assert(report.active>=600)
 await p.close()
}catch(e){error=e}finally{await close(error)}
