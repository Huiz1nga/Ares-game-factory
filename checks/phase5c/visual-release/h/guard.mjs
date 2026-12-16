import {begin,destination,hash} from './browser.mjs'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [label,files]=process.argv.slice(2)
const {browser,data,save,open}=await begin(label)
const path=new URL('story.html',destination(files))
const pack=JSON.parse(await readFile(new URL('report.json',destination(files))))
assert.equal(hash(await readFile(path)),pack.cases.find(c=>c.engine==='story').sha256)
function trace(){
  const events=[]
  document.addEventListener('pointerdown',e=>{
    const v={time:performance.now(),x:e.clientX,y:e.clientY,role:e.target.tagName,state:document.querySelector('.zcplay')?.dataset.state,bubbled:false}
    events.push(v)
    setTimeout(()=>{v.prevented=e.defaultPrevented},0)
  },true)
  document.addEventListener('pointerdown',()=>{events.at(-1).bubbled=true})
  document.addEventListener('pointerup',()=>{events.at(-1).up=performance.now()},true)
  window.measureGuard=()=>events
}
try{
 for(const [dx,waitMS] of [[0,95],[11,95],[12,95],[13,95],[0,285]]){
  const io=await open(320,568,true),{p,go,activate,wait}=io
  try{
    await p.addInitScript(trace)
    await go(path.href,'.zc-goal')
    await activate('[data-full]')
    const b=await p.locator('[data-start]').boundingBox()
    const x=Math.round(b.x+b.width/2),y=Math.round(b.y+b.height/2)
    await p.touchscreen.tap(x,y)
    await p.waitForTimeout(waitMS)
    await p.touchscreen.tap(x+dx,y)
    await p.waitForTimeout(75)
    const [first,next]=await p.evaluate(()=>window.measureGuard().slice(-2))
    const dist=Math.hypot(first.x-next.x,first.y-next.y)
    const elapsed=next.time-first.up
    const expected=elapsed<235&&dist<12
    await activate('[data-pause]')
    await wait()
    const status=await p.locator('.zcplay').getAttribute('data-state')
    data.cases.push({first,next,dx,waitMS,dist,elapsed,expected,status})
    console.log(dx,Math.round(elapsed),next.prevented,next.bubbled,status)
  }finally{await io.finish()}
 }
}finally{await browser.close();await save()}
