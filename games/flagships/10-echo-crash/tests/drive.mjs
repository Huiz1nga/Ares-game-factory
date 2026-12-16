import { chromium } from 'playwright'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const version=JSON.parse(readFileSync("package.json","utf8")).version
const dir=process.argv[2]||'qa/drive'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
const base='http://127.0.0.1:47922/'
async function drive(mode){
  const mobile=mode.startsWith('touch'),portrait=mode==='touch-portrait',variant=mode==='variant'||mode==='custom'
  const size=portrait?{width:390,height:844}:mobile?{width:844,height:390}:{width:1440,height:810}
  const page=await browser.newPage({viewport:size,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1})
  const log={mode,size,browser:browser.version(),errors:[],states:[]}
  const path=name=>dir+'/'+mode+'-'+name+'.png'
  const shot=async name=>{
    const state=await page.locator('#hud').innerText()
    log.states.push([name,state]);await page.screenshot({path:path(name),scale:'css'})
    console.log(mode,name,state.replaceAll('\n',' '))
  }
  page.on('pageerror',e=>{log.errors.push(e.message);console.log(e.stack)})
  page.on('console',m=>{if(m.type()==='error')log.errors.push(m.text().slice(0,200))})
  await page.goto(mode==='custom'?pathToFileURL('exports/echo-'+version+'-4-8-12.html').href:mode==='file'?pathToFileURL('dist/index.html').href:base+(variant?'?acceleration=8':''))
  await page.waitForSelector('body[data-ready] canvas')
  await page.waitForTimeout(680)
  log.gpu=await page.evaluate(()=>{
    const gl=document.querySelector('canvas').getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  await shot('idle')
  assert.match(await page.locator('#target').innerText(),/0 *\//)
  const cdp=await page.context().newCDPSession(page),points=[]
  const touch=async (selector,id)=>{
    const {x,y,width:w,height:h}=await page.locator(selector).boundingBox()
    points.push({id,x:x+w/2,y:y+h/2})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points})
  }
  async function release(){points.length=0;await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:points})}
  if(mobile){
    await touch('[data-key=KeyW]',1)
    await page.waitForTimeout(630)
    await touch('[data-key=KeyD]',2)
    await page.waitForTimeout(590)
    await shot('multi')
    await release()
    await page.locator('#retry').tap()
    await touch('[data-key=KeyW]',3)
  }else{
    await page.keyboard.press('x')
    await page.keyboard.down('w');await page.keyboard.press('r')
  }
  await page.evaluate(()=>{
    window.stamps=[]
    function record(t){window.stamps.push(t);if(window.stamps.length<1200)requestAnimationFrame(record)}
    requestAnimationFrame(record)
  })
  await page.waitForTimeout(2480)
  await shot('run')
  await page.waitForTimeout(variant?2130:1560)
  await shot('impact')
  await page.waitForTimeout(680)
  await shot('chain')
  if(mobile)await release()
  else await page.keyboard.up('w')
  await page.locator('#card').waitFor({timeout:14000})
  await shot('end')
  log.intervals=await page.evaluate(()=>stamps.slice(1).map((x,i)=>x-stamps[i]))
  const arr=log.intervals.slice().sort((a,b)=>a-b)
  log.fps=1000*arr.length/arr.reduce((a,b)=>a+b,0)
  log.p95=arr[Math.floor(.95*arr.length)]
  console.log(mode,log.gpu,log.fps,log.p95,log.errors)
  if(mobile)await page.locator('#secondary').tap()
  else await page.keyboard.press('v')
  await page.locator('#replay').waitFor()
  await page.waitForTimeout(4370);await shot('slow')
  if(mobile)await page.locator('#retry').tap()
  else await page.keyboard.press('r')
  await page.waitForTimeout(320)
  await shot('reset')
  assert.match(await page.locator('#target').innerText(),/0 *\//)
  assert.equal(await page.locator('#km').innerText(),'000')
  writeFileSync(dir+'/'+mode+'.json',JSON.stringify(log,null,2))
  await page.close()
  assert.deepEqual(log.errors,[])
}
try{for(const mode of process.argv.slice(3))await drive(mode)}finally{await browser.close()}
