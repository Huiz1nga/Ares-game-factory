// Use only displayed controls. Freeze the public render clock so the same frame
// of the in-engine reel can be distributed, received, edited and re-exported.
import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'.local/p22/traverse-final')
const {teamRun,contest}=await import(pathToFileURL(join(dir,'game/pass.js')))
const {direct}=await import(pathToFileURL(join(dir,'game/src/reel.js')))
const {open,shot,path,close,report}=await harness(join(dir,process.argv[3]||'moment'))
report.syntheticClock=true
const file=join(dir,'燃雪山脊-全山接力.html')
report.sha=sha(readFileSync(file))
const director=direct(teamRun({sport:'ski',scene:'sunset'})),film=director.segments[5]
const time=director.segments.slice(0,5).reduce((n,s)=>n+s.duration,0)+film.duration*.5
const frame=director.at(time).index+1
const route=async p=>p.waitForFunction(()=>!document.querySelector('#start').disabled,null,{polling:50})
const click=(p,sel)=>p.evaluate(q=>document.querySelector(q).click(),sel)
const press=(p,k)=>p.evaluate(key=>document.getElementById('actions').querySelectorAll('button')[key].click(),k)
const tick=(p,n)=>p.evaluate(count=>{for(let k=0;k<count;k++)advanceDisplay(1000/60+.00005)},n)
async function download(p,act,name){
 const [d]=await Promise.all([p.waitForEvent('download'),act()])
 await d.saveAs(path(name))
 const b=readFileSync(path(name)),s=b.toString(),v=JSON.parse(s.match(/id="trail-run" type="application\/json">([^<]+)/)[1])
 const trial=contest(v)
 assert.equal(v.at,frame)
 assert.deepEqual(v,trial.entry)
 const {source,opponent}=trial
 assert.equal(source.sport,'wing')
 report.files.push({name,sha:sha(b),bytes:b.length,frame,opponent,gate:source.index+1,from:v.from})
 return trial
}
let err
try{
 const p=await open(pathOf(file),1280,800,true,'no-preference')
 await route(p)
 await click(p,'#watch')
 await p.evaluate(t=>{
   const n=Math.ceil(t/.066)
   for(let i=0;i<n;i++)advanceDisplay(t*1000/n)
   advanceDisplay(1000/60)
 },time)
 assert((await p.locator('#movieCaption').innerText()).includes('跃入冰谷'))
 await shot(p,'jump')
 const base=await download(p,()=>click(p,'#sendcut'),'dive.html')
 await click(p,'#grab')
 assert((await p.locator('#kicker').innerText()).includes('接力练习'))
 await shot(p,'cut')
 const same=await download(p,()=>press(p,1),'held.html')
 assert.equal(report.files[0].sha,report.files[1].sha)
 assert.deepEqual(same,base)
 await p.close()
 for(const [index,move]of ['idle','right','left','reply'].entries()){
   const q=await open(pathOf(path(move==='reply'?'left.html':'dive.html')),move==='reply'?390:1200,move==='reply'?844:760)
   await route(q)
   const lead=await q.locator('#details').innerText()
   assert(lead.includes(move==='reply'?'来稿':'AI 示范'))
   await press(q,0)
   const key=move==='left'?'ArrowLeft':'ArrowRight'
   if(move!=='idle')await q.keyboard.down(key)
   await tick(q,11)
   if(move!=='idle')await q.keyboard.up(key)
   await shot(q,move+'-turn')
   const end=await q.evaluate(()=>{
     for(let i=0;i<120&&document.body.dataset.state==='play';i++)advanceDisplay(100)
     advanceDisplay(700)
     return {state:document.body.dataset.state,detail:document.getElementById('details').innerText,heading:document.getElementById('panelHeading').innerText}
   })
   await shot(q,move+'-end')
   report.checks.push({move,lead,...end})
   if(move==='idle'){
     assert.equal(end.heading,'试滑结束')
     assert.equal(await q.getByText('导出我的挑战').count(),0)
   }else{
     const reply=await download(q,()=>press(q,1),move+'.html')
     assert.equal(reply.entry.from,'local')
     assert.deepEqual(reply.source,base.source)
     assert.equal(reply.opponent.score,move==='left'?3:1)
     assert.equal(end.state,move==='left'?'won':'lost')
   }
   await q.close()
 }
}catch(e){err=e}finally{await close(err)}
