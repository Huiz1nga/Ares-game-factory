import {harness,pathOf,sha} from '../../../checks/phase6/cut21/browser.mjs'
import {join,resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'.local/p22/traverse-final')
const file=join(dir,'moment/dive.html')
const {open,shot,path,close,report}=await harness(join(dir,process.argv[3]||'mobile'))
report.sha=sha(readFileSync(file));report.controls='real-time, emulated touch'
let error
try{
 for(const [i,[w,h,rotate,axis]]of [[390,844,false,-1],[390,844,true,1],[320,568,true,-1]].entries()){
  const p=await open(pathOf(file),w,h,false)
  const l=q=>p.locator(q)
  await l('#panel[data-kind=ready]').waitFor()
  const gift=await l('#kicker').innerText(),lead=await l('#details').innerText()
  assert(lead.includes('翼装')&&lead.includes('第 25 – 27 道'))
  if(rotate)await p.setViewportSize({width:h,height:w})
  await shot(p,'offer-'+i)
  await l('#actions .primary').tap()
  await l('#touch button[data-axis]').first().waitFor({state:'visible'})
  const b=await l('[data-axis="'+axis+'"]').boundingBox()
  assert(b&&b.width>24&&b.height>24)
  const dev=await p.context().newCDPSession(p)
  const start=Date.now()
  await dev.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2),id:2}]})
  await p.waitForTimeout(164)
  await dev.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  const elapsed=Date.now()-start
  await shot(p,'hold-'+i)
  await l('#pause').tap()
  await l('body[data-state=paused]').waitFor()
  const time=await l('#details').innerText()
  assert(time.includes('俯冲')&&!time.includes('跳台'))
  await p.setViewportSize({width:rotate?w:h,height:rotate?h:w})
  await shot(p,'rotate-'+i)
  assert.equal(time,await l('#details').innerText())
  await l('#actions .primary').tap()
  await l('#panel[data-kind=practice]').waitFor({timeout:10000})
  const result=await l('#details').innerText()
  const state=await l('body').getAttribute('data-state')
  await shot(p,'result-'+i)
  report.checks.push({w,h,rotate,axis,elapsed,gift,lead,state,time,result})
  assert.equal(state,axis<0?'won':'lost')
  assert(result.includes(axis<0?'3 / 3':'1 / 3'))
  await p.waitForTimeout(620)
  const [d]=await Promise.all([p.waitForEvent('download'),l('#actions').getByText('导出我的挑战').tap()])
  const f=path('reply-'+i+'.html');await d.saveAs(f)
  const data=readFileSync(f)
  report.files.push({file:'reply-'+i+'.html',bytes:data.length,sha:sha(data)})
  const q=await open(pathOf(f),w,h,false)
  await q.locator('#panel[data-kind=ready]').waitFor()
  assert.equal(await q.locator('#kicker').innerText(),gift)
  const echo=await q.locator('#details').innerText()
  assert( echo.includes('来稿')&&echo.includes(axis<0?'3 / 3':'1 / 3'))
  report.checks.at(-1).echo=echo
  await q.close();await p.close()
 }
}catch(e){error=e}finally{await close(error)}
