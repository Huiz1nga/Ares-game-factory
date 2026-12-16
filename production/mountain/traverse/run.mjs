// Drive the normal page in real time using only the visible HUD and the keyboard.
// No modifications to time, game state, storage, input handlers or the game code.
import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.local/p22/traverse',out=process.argv[3]||'lap'
const lead=process.argv[4]||'ski',scene=process.argv[5]||'sunset',idle=process.argv.includes('--idle')
const input=join(dir,'燃雪山脊-全山接力.html')
const {open,shot,report,path,close}=await harness(join(dir,out))
report.sha=sha(readFileSync(input));report.lead=lead;report.scene=scene;report.idle=idle
const nam={ski:'双板',bike:'越野摩托',board:'单板',wing:'翼装'}
const phases={ski:['ski','bike','board','wing','ski'],bike:['bike','board','ski','wing','bike'],board:['board','ski','bike','wing','board']}
let fail
try{
 const p=await open(pathOf(input),1440,810,false,'no-preference')
 await p.locator('#start:enabled').waitFor()
 await p.locator('[data-sport="'+lead+'"]').click()
 if(scene==='blue')await p.locator('#sun').click()
 await p.locator('#start').click()
 const start=Date.now(),held=new Set(),shots=new Set(),modes=[],changes=[]
 const press=async(k,want)=>{
   if(want===held.has(k))return
   if(want){await p.keyboard.down(k);held.add(k)}else{await p.keyboard.up(k);held.delete(k)}
   changes.push([Date.now()-start,k,+want])
 }
 const take=async label=>{if(!shots.has(label)){shots.add(label);await shot(p,label)}}
 while(Date.now()-start<126000){
   const row=await p.evaluate(()=>{
      const t=id=>document.getElementById(id)?.textContent||''
      return {mode:document.body.dataset.state,k:t('sportLabel'),cue:t('cue'),time:t('timer'),km:Number(t('km')),style:t('stylePts'),
        m:parseInt(t('sections').match(/(\d+) m/)?.[1]),score:t('count'),task:t('objective'),note:t('feed'),distance:parseInt(t('away'))}
   })
   if(row.mode!=='play')break
   if(modes.at(-1)?.k!==row.k)modes.push(row)
   const d=1716-row.m
   if(!idle){
     await press('ArrowRight',row.cue==='向右')
     await press('ArrowLeft',row.cue==='向左')
     await press('Space',row.k===nam.bike||row.k===nam.ski&&!/转体|后空翻|抓板/.test(row.note)||row.k===nam.wing&&((d>1168&&d<1194)||(d>1314&&d<1350)))
   }
   for(const [label,v]of Object.entries({launch:20,skid:49,snow:92,transfer1:280,moto:366,trees:520,transfer2:677,park:850,bigAir:913,takeoff:1080,fly:1140,bridge:1290,return:1490,touch:1510,line:1671})){
     if(d>=v&&!shots.has(label))await take(label)
   }
   await p.waitForTimeout(74)
 }
 for(const k of held)await p.keyboard.up(k)
 await p.locator('body[data-state=won],body[data-state=lost]').waitFor({timeout:5000})
 const status=await p.locator('body').getAttribute('data-state')
 const end=await p.locator('#details').innerText()
 report.checks.push({modes,changes,status,end,wall:Date.now()-start})
 await take('end')
 assert.deepEqual(modes.map(x=>x.k),phases[lead].map(x=>nam[x]))
 const lap=end.match(/(\d+):(\d+[.]\d+) \+/)
 assert(lap&&+lap[1]*60 + +lap[2] >= 65&&+lap[1]*60 + +lap[2] <= 75)
 assert.equal(status,idle?'lost':'won')
 if(!idle){
   await p.locator('#actions .movie').click()
   await p.locator('#grab:enabled').waitFor()
   await p.waitForTimeout(1100)
   await take('own')
   assert((await p.locator('#movieName').innerText()).includes('本局'))
   const [d]=await Promise.all([p.waitForEvent('download'),p.locator('#sendcut').click()])
   await d.saveAs(path('own.html'))
   const b=readFileSync(path('own.html'))
   const raw=JSON.parse(b.toString().match(/id="trail-run" type="application\/json">([^<]+)/)[1])
   assert.equal(raw.from,'local');assert.equal(raw.cfg.sport,lead);assert.equal(raw.cfg.scene,scene)
   report.files.push({name:'own.html',bytes:b.length,at:raw.at,sha:sha(b)})
   await p.locator('#grab').click()
   await p.locator('#panel[data-kind=ready]').waitFor()
   assert((await p.locator('#details').innerText()).includes('上局'))
   await p.locator('#actions').getByText('大厅').click()
   await p.locator('#rank').click()

   await p.locator('body[data-state=ranking]').waitFor()
   await take('best')
   report.checks.push({leaderboard:await p.locator('#details').innerText()})
   const q=await open(pathOf(path('own.html')),390,844,false)
   await q.locator('#panel[data-kind=ready]').waitFor()
   const invitation=await q.locator('#details').innerText()
   assert(invitation.includes('来稿'))
   report.checks.push({invitation})
   await take('score')
   await shot(q,'returned')
   await q.close()
 }else{
   await p.waitForTimeout(1500)
   assert.equal(await p.locator('body').getAttribute('data-state'),'lost')
   await p.locator('#actions .primary').click()
   await p.locator('body[data-state=play]').waitFor()
   assert.equal(await p.locator('#count').textContent(),'0/36')
   report.checks.push({manualRetry:true})
 }
 await p.close()
}catch(e){fail=e}finally{await close(fail)}
