// Only gate width differs between A and B. Real time, no internal engine or state changes.
import {readFileSync as r} from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
const dir=process.argv[2]||'.local/p22/alpine-b'
const wide=JSON.parse(r(join(dir,'test-all/report.json'))).checks.find(x=>x.branch==='author')
const input=join(dir,'test-all/author-blue.html'),prior=join(dir,'test-all/author-solo.html')
assert.equal(sha(r(input)),wide.card);assert.equal(sha(r(prior)),wide.game)
const cfg={...wide.selected,gateWidth:9}
const {open,shot,report,path,close}=await harness(join(dir,process.argv[3]||'contrast'))
const body=r('output/交付/技术对齐-1216/山地赛事二创/versions/alpine-line/v1/play.json.gz')
assert.equal(sha(body),'e330bd9b3603991ac6d87fd6d0fcccfdfe876c0d694204664b875fcc4695bfce')
const {game_code}=JSON.parse(gunzipSync(body))
const expected=game_code.replace('window.ALPINE_EMBED=true;','window.gameConfig=window.gameConfig||'+JSON.stringify(cfg)+';')
report.base=wide;report.edited=cfg
report.note='One recorded width edit. OS-backed browser, local real-time play, no injected game state. Touch is emulated. The initial 16 m sightseeing route is a visual demonstration only.'
async function download(p,id,file){
 const [a]=await Promise.all([p.waitForEvent('download'),p.locator('#'+id).click()])
 await a.saveAs(path(file))
 const buf=r(path(file))
 report.files.push({file,bytes:buf.length,sha:sha(buf)})
 return buf
}
const ready=p=>p.waitForFunction(()=>document.getElementById('state')?.innerText==='试玩已就绪'&&!document.getElementById('editable').disabled)
let err
try{
 const desk=await open(pathOf(input),1366,880,false)
 await ready(desk)
 await desk.locator('#fine summary').click()
 const slider=desk.locator('#gateWidth')
 for(let i=0;i<7;i++)await slider.press('ArrowLeft')
 assert.equal(await slider.inputValue(),'9')
 for(const id of ['#race','#download','#editable','#json'])assert(await desk.locator(id).isDisabled())
 await desk.locator('#make').click()
 await ready(desk)
 await desk.evaluate(()=>scrollTo(0,0));await shot(desk,'one-edit')
 assert.deepEqual(JSON.parse(await download(desk,'json','nine.json')),cfg)
 const next=await download(desk,'editable','nine-editable.html')
 const simple=await download(desk,'download','nine-solo.html')
 assert.equal(sha(simple),sha(expected))
 await desk.close()
 const peer=await open(pathOf(path('nine-editable.html')),390,844,false)
 await ready(peer)
 assert((await peer.locator('#original-rules').innerText()).includes('门宽 9 m'))
 const artifact=await download(peer,'editable','received-copy.html')
 assert.equal(sha(artifact),sha(next))
 await peer.locator('#fine summary').tap()
 await peer.locator('#gateWidth').press('End')
 await peer.locator('#make').tap()
 await ready(peer)
 assert.equal(sha(await download(peer,'editable','back-to-16.html')),wide.card)
 assert.equal(sha(await download(peer,'download','back-to-solo.html')),wide.game)
 await peer.close()
 for(const [id,file,width,key] of [
   ['sightseeing',prior,1280,'none'],['unguided',path('nine-solo.html'),1280,'none'],
   ['one-key',path('nine-solo.html'),1280,'key'],['one-touch',path('nine-solo.html'),390,'touch']]){
   const mobile=width===390
   const p=await open(pathOf(file),width,mobile?844:810,false)
   p.setDefaultTimeout(22500)
   await p.locator('body[data-state=lobby]').waitFor()
   await p.locator('#start')[mobile?'tap':'click']()
   await p.locator('body[data-state=play]').waitFor()
   if(key!=='none'){
     await p.waitForFunction(()=>document.getElementById('count').textContent.trim()==='2/8')
     if(key==='key'){
       await p.keyboard.down('ArrowRight')
       await p.waitForTimeout(136)
       await p.keyboard.up('ArrowRight')
     }else{
       const control=p.locator('button[data-axis="1"]')
       await control.waitFor()
       const b=await control.boundingBox()
       assert(b.width>34&&b.height>34)
       const device=await p.context().newCDPSession(p)
       await device.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2),id:1}]})
       await p.waitForTimeout(136)
       await device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
       await device.detach()
     }
   }
   await p.locator('#details').waitFor()
   const result=await p.locator('#details').innerText()
   const state=await p.locator('body').getAttribute('data-state')
   const score=Number(result.match(/(\d+) \/ 8/)?.[1])
   await shot(p,id)
   assert(Number.isInteger(score))
   const observation={id,key,width,score,state,result}
   console.log(id,state,score)
   report.checks.push(observation)
   await p.close()
 }
 assert.deepEqual(report.checks.slice(0,2).map(x=>x.score),[8,3])
 assert.match(report.checks[1].result,/漏过四道/)
 for(const x of report.checks.slice(2))assert(x.score>=5&&x.state==='won',x.id)
}catch(e){err=e;console.error(e.message)}
await close(err)
