import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'qa/race',url='http://127.0.0.1:47922/?race'
mkdirSync(dir,{recursive:true})
const chrome=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
const errors=[]
async function open(width,height,mobile=false){
  const p=await chrome.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,420))})
  await p.goto(url);await p.waitForSelector('body[data-ready]')
  return p
}
async function race(){
  const p=await open(1440,810)
  const snap=async name=>{
    const text=await p.locator('#hud').innerText()
    console.log(name,text.replaceAll('\n',' '))
    await p.screenshot({path:dir+'/'+name+'.png'})
    return text
  }
  await snap('start')
  await p.keyboard.press('t')
  assert.match(await p.locator('#setup').textContent(),/后驱/)
  await p.keyboard.press('t')
  await p.keyboard.press('f');assert.match(await p.locator('#mode').textContent(),/直控/)
  await p.keyboard.press('f')
  await p.keyboard.down('w')
  const gpu=await p.evaluate(()=>{
    window.dt=[];let last
    const f=t=>{if(last)dt.push(t-last);last=t;if(dt.length<14000)requestAnimationFrame(f)}
    requestAnimationFrame(f)
    const gl=document.querySelector('#view').getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
  })
  await p.waitForTimeout(5780); await snap('cross')
  await p.waitForTimeout(6520); await snap('gravel')
  for(const lap of [2,3]){
    await p.locator('#site').filter({hasText:lap+' / 3'}).waitFor({timeout:90000})
    await snap('lap'+lap)
  }
  await p.locator('#card').waitFor({timeout:95000})
  await p.keyboard.up('w')
  const intervals=await p.evaluate(()=>dt)
  const log={version:chrome.version(),gpu,intervals,errors,
    fps:1000*intervals.length/intervals.reduce((a,b)=>a+b,0),
    p95:intervals.slice().sort((a,b)=>a-b)[Math.floor(intervals.length*.95)],over25:intervals.filter(x=>x>25).length}
  log.end=await snap('finish')
  assert.match(log.end,/第 [1-8] 名/)
  await p.keyboard.press('v');await p.locator('#replay').waitFor()
  await p.waitForTimeout(1710);await snap('replay')
  await p.keyboard.press('r');await p.waitForTimeout(550)
  assert.equal(await p.locator('#km').textContent(),'000')
  await p.keyboard.down('s');await p.waitForTimeout(3060);await p.keyboard.up('s')
  assert.match(await snap('reverse'),/R 挡/)
  await p.keyboard.press('e');await p.waitForTimeout(250)
  assert.match(await p.locator('#feed').textContent(),/归位/)
  await p.keyboard.press('p');await p.locator('#card').waitFor()
  await snap('pause')
  await p.keyboard.press('g')
  await p.locator('#target').filter({hasText:'连撞'}).waitFor();await snap('valley')
  await p.keyboard.press('g');await p.locator('#site').filter({hasText:'泥湾'}).waitFor()
  await snap('again')
  console.log('FPS',log.fps,log.p95,log.over25,errors)
  writeFileSync(dir+'/drive.json',JSON.stringify(log,null,2))
  await p.close()
}
async function touch(width,height){
  const p=await open(width,height,true)
  const tap=async id=>p.locator('#'+id).tap()
  await tap('setup');await tap('mode')
  await p.screenshot({path:dir+'/touch-'+width+'.png',scale:'css'})
  const cdp=await p.context().newCDPSession(p),touchPoints=[]
  const hold=async (key,id)=>{
    const {x,y,width:w,height:h}=await p.locator('[data-key='+key+']').boundingBox()
    touchPoints.push({id,x:x+w/2,y:y+h/2})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
  }
  await hold('KeyW',1);await p.waitForTimeout(2650);await hold('KeyD',2)
  await p.waitForTimeout(430)
  await p.screenshot({path:dir+'/drive-'+width+'.png',scale:'css'})
  assert.ok(+await p.locator('#km').textContent()>5)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await tap('retry');await p.waitForTimeout(250)
  assert.equal(await p.locator('#km').textContent(),'000')
  await p.close()
}
try{
  if(process.argv[3]!=='touch')await race()
  if(process.argv[3]!=='desktop'){await touch(844,390);await touch(390,844)}
  assert.deepEqual(errors,[])
}finally{await chrome.close()}

