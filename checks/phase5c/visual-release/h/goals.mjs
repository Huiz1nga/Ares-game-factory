// Drive the first objective change with ordinary taps, on the downloaded game and in the workshop.
import {begin,source,tested,hash,destination} from './browser.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {observe,state} from './state.mjs'
import assert from 'node:assert/strict'
const [label,kind,files]=process.argv.slice(2),offline=kind==='offline'
const {dir,browser,data,save,open}=await begin(label)
const events={
  idle:[[0,'action'],[3450,'right'],[3770,'action'],[5650,'right'],[5950,'right'],[6260,'action'],[9330,'action'],
    [14500,'action'],[20900,'action'],[22800,'left'],[23200,'action']],
  story:[[0,'action'],[850,'action']],
  deck:['left','action','right','action','right','action','left','action','left','action'].map((k,i)=>[Math.floor(i/2)*924+i%2*310,k]),
  workshop:[[0,'action'],[525,'right'],[835,'action'],[1390,'right'],[1700,'action']]
}
const pack=JSON.parse(await readFile(new URL('report.json',destination(files))))
async function play(io,c){
  const {p,activate,wait,go}=io
  await p.addInitScript(observe)
  const item=pack.cases.find(v=>v.engine===c.engine)
  if(offline){
    const f=new URL(item.filename,destination(files))
    assert.equal(hash(await readFile(f)),item.sha256)
    await go(f.href,'.zc-goal')
  }else{
    await go(source+'/studio/forge/?mode='+c.engine,'.zcplay[data-state=ready]')
    await activate('#challenge')
    await p.waitForSelector('.zc-goal')
  }
  await activate('[data-full]')
  await wait()
  const s=await p.evaluate(state)
  c.before=s.progress.text
  assert.equal(c.before,item.target)
  await p.touchscreen.tap(...s.buttons.start.xy)
  await wait()
  const b=(await p.evaluate(state)).buttons
  const start=Date.now()
  for(const [delay,key] of events[c.engine]){
    const remaining=delay-(Date.now()-start)
    if(remaining>0)await p.waitForTimeout(remaining)
    await p.touchscreen.tap(...b[key].xy)
    await wait()
    const t=await p.evaluate(state)
    c.taps.push({delay,key,ms:Date.now()-start,score:t.score,hint:t.hint,progress:t.progress.text,
      received:t.history.some(e=>e.type==='held'&&e.role===key)})
  }
  await p.waitForFunction(initial=>document.querySelector('.zc-goal').textContent!==initial,c.before,{timeout:7500})
  await p.waitForTimeout(450)
  const after=await p.evaluate(state)
  c.after=after.progress
  const first=after.history.find(i=>i.type==='pointerup'&&i.role==='start')
  const key=after.history.find(i=>i.type==='held')
  c.delay=key?.ms-first?.ms
  c.first=key?.role
  await p.touchscreen.tap(...after.buttons.pause.xy)
  await wait()
  c.stopped=await p.evaluate(state)
  const bytes=await p.locator('.zcplay').screenshot()
  const frame=c.engine+'.png'
  c.images=[{frame,sha256:hash(bytes),time:new Date().toISOString()}]
  await writeFile(new URL(frame,dir),bytes)
  console.log(label,c.engine,c.first,c.delay,c.after.text,c.stopped.status)
}
try{
  for(const engine of tested){
    const io=await open(390,844,offline)
    const row={engine,taps:[],time:new Date().toISOString()}
    data.cases.push(row)
    try{await play(io,row)}
    catch(e){row.failure=e.message.slice(0,200);console.log(row.failure)}
    finally{await io.finish();await save()}
  }
}finally{await browser.close();await save()}
