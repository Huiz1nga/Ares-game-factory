import {createRequire} from 'node:module'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright')
const file=new URL('demo.html',import.meta.url)
const path=name=>fileURLToPath(new URL(name,import.meta.url))
const out=process.argv.includes('--evidence')?'images/':'tmp/latest/'
for(const dir of ['tmp/',out])await mkdir(path(dir),{recursive:true})
process.env.TMP=process.env.TEMP=path('tmp/')
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true})
const report={edge:browser.version(),sha256:createHash('sha256').update(await readFile(file)).digest('hex'),
  network:[],errors:[],samples:[]}

async function open(mobile=false){
  const c=await browser.newContext({offline:true,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce',
    viewport:mobile?{width:390,height:844}:{width:1366,height:900}})
  const p=await c.newPage()
  p.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(new URL(r.url()).origin)})
  p.on('pageerror',e=>report.errors.push(e.message))
  p.setDefaultTimeout(6000)
  await p.clock.install({time:new Date('2026-12-15T00:00:00Z')})
  await p.clock.pauseAt(new Date('2026-12-15T00:01:00Z'))
  await p.goto(file.href)
  assert.equal(await p.evaluate(()=>navigator.onLine),false)
  await ready(p)
  return p
}
async function ready(p){
  await p.locator('[data-join] [data-start]').waitFor()
  assert.equal(await p.locator('[data-score]').textContent(),'1 / 5')
}
async function check(p,id,score,advice){
  const item=await p.evaluate(()=>{
    const read=key=>document.querySelector(key)
    const text=key=>read(key).textContent
    const h=read('[data-hint]'),rect=h.getBoundingClientRect()
    const state=read('.zcplay').dataset.state
    return {state,score:text('[data-score]'),phase:h.dataset.advice||null,
      message:state==='ready'?text('#lead'):h.innerText,
      visible:state==='ready'?!!read('[data-start]').offsetWidth:rect.width>0&&rect.top>=0&&rect.bottom<=innerHeight}
  })
  report.samples.push({id,...item})
  console.log(id,item.score,item.message)
  await p.screenshot({path:path(out+id+'.jpg'),type:'jpeg',quality:86})
  assert.equal(item.score,score+' / 5')
  assert.equal(item.visible,true)
  if(advice)assert.equal(item.phase,advice)
}
async function hold(p,keys,ms){
  for(const key of keys)await p.keyboard.down(key)
  await p.clock.runFor(ms)
  for(const key of keys)await p.keyboard.up(key)
}
try{
  const p=await open()
  await p.clock.runFor(2000)
  await check(p,'01-handoff',1)
  await hold(p,['ArrowRight','Space'],900)
  await p.clock.runFor(800)
  await check(p,'02-too-far',1,'approach')
  await hold(p,['ArrowLeft'],700)
  await p.clock.runFor(800)
  await check(p,'03-recovered',2)
  await p.locator('#again').click()
  await ready(p)
  await hold(p,['ArrowRight'],900)
  await p.clock.runFor(220)
  await check(p,'04-wait',1,'lighting')
  await p.clock.runFor(580)
  await check(p,'05-lit',2)
  await p.locator('[data-reset]').click()
  await p.clock.runFor(100)
  assert.equal(await p.locator('[data-score]').innerText(),'0 / 5')
  await p.context().close()

  const phone=await open(true)
  const cdp=await phone.context().newCDPSession(phone)
  const pad=phone.locator('[data-key=right]')
  await check(phone,'06-touch-start',1)
  const box=await pad.boundingBox()
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:box.x+box.width/2,y:box.y+box.height/2}]})
  await phone.clock.runFor(900)
  assert.ok(await pad.evaluate(b=>b.hasAttribute('data-held')))
  await check(phone,'07-touch-hold',1,'stop')
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await phone.clock.runFor(800)
  await check(phone,'08-touch-lit',2)
  await phone.context().close()
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.network,[])
  report.passed=true
}finally{
  await browser.close()
  await writeFile(path(out+'browser.json'),JSON.stringify(report,null,2)+'\n')
}

