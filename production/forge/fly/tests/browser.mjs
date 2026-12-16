// 离线合成验收。临时页面只有一张裸画布，拦截全部请求，无须启动或接触本机服务。
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {createScene} from '../index.mjs'
import {lesson} from './replay.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const file=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
const record=process.argv.includes('--record'),quick=process.argv.includes('--quick')
const origin='http://127.0.0.1:48193'
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,args:['--disable-gpu','--disable-background-networking']})
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const evidence={browser:browser.version(),source:hash(file),synthetic:true,frames:[]}
const problems=[]
const save=(name,buf)=>writeFile(new URL('../evidence/'+name,import.meta.url),buf)
const config={engine:'fly',world:'alpine',pattern:'sweep',difficulty:'normal',feel:'flow',seed:73,target:5}
async function isolated(inline){
  const page=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'})
  const script=inline?'window.sceneMaker=(()=>{'+file.replace('export function createScene','function createScene')+'\nreturn createScene})()':
    'import {createScene} from "./scene.mjs";window.sceneMaker=createScene'
  const markup='<!doctype html><meta charset="utf-8"><body style="margin:0"><canvas width=960 height=540></canvas><script type="module">'+script+'</script>'
  page.on('pageerror',e=>problems.push(e.message))
  await page.route('**/*',r=>{
    if(r.request().url()===origin+'/')return r.fulfill({contentType:'text/html; charset=utf-8',body:markup})
    if(!inline&&r.request().url()===origin+'/scene.mjs')return r.fulfill({contentType:'text/javascript; charset=utf-8',body:file})
    problems.push(r.request().url())
    return r.abort()
  })
  await page.goto(origin+'/')
  await page.evaluate(()=>{
    const canvas=document.querySelector('canvas')
    window.ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    window.begin=p=>{window.scene=sceneMaker(p);scene.draw(ctx);return scene.snapshot()}
    window.advance=(input,frames,redraw=true)=>{
      for(let i=0;i<frames;i++)scene.step(1/60,input)
      if(redraw)scene.draw(ctx)
      return scene.snapshot()
    }
  })
  return page
}
try{
  const page=await isolated(false)
  for(const world of ['alpine','dusk','neon','ink']) {
    const p={...config,world}
    const snap=await page.evaluate(p=>begin(p),p)
    assert.deepEqual(snap,createScene(p).snapshot())
    const initial=await page.screenshot()
    const frame={world,initialHash:hash(initial)}
    evidence.frames.push(frame)
    if(record)await save(world+'.png',initial)
    if(quick)continue
    const turn=await page.evaluate(()=>{
      const down=scene.snapshot().dy<0
      return advance({left:true,up:!down,down,action:true},48)
    })
    assert.ok(turn.bank<0 && turn.vy>0 && turn.boost>.85 && turn.aligned)
    const banked=await page.screenshot()
    frame.turnHash=hash(banked)
    assert.notEqual(frame.turnHash,frame.initialHash)
    if(record)await save(world+'-bank.png',banked)
    const restored=await page.evaluate(()=>{
      scene.reset()
      const previous=scene.snapshot()
      ctx.save()
      ctx.translate(7,8)
      const before=ctx.getTransform().toString()
      scene.draw(ctx)
      if(before!==ctx.getTransform().toString())throw Error('绘制污染外壳坐标')
      ctx.restore()
      scene.draw(ctx)
      return [previous,scene.snapshot()]
    })
    assert.deepEqual(restored,[snap,snap])
    assert.equal(hash(await page.screenshot()),frame.initialHash)
    frame.performance=await page.evaluate(()=>{
      const times=[]
      for(let i=0;i<40;i++){
        const a=performance.now()
        advance({left:i<35,up:i<33,action:true},2)
        ctx.getImageData(480,270,1,1)
        if(i>=4)times.push(performance.now()-a)
      }
      times.sort((a,b)=>a-b)
      return {n:times.length,medianMs:+times[17].toFixed(2),p95Ms:+times[34].toFixed(2)}
    })
    console.log(world,frame.performance)
  }
  assert.equal(new Set(evidence.frames.map(f=>f.initialHash)).size,4)
  if(!quick){
    const detached=await isolated(true)
    for(const f of evidence.frames){
      await detached.evaluate(p=>begin(p),{...config,world:f.world})
      assert.equal(hash(await detached.screenshot()),f.initialHash)
    }
    // 仅通过五个布尔键控制；对完整模块和去掉导出关键字的内嵌闭包复跑。
    async function fly(page) {
      return page.evaluate(({config,lesson})=>{
        const start=begin({...config,target:3})
        const hits=[]
        for(const [duration,buttons] of lesson) {
          for(let i=0;i<duration;i++){
            const before=scene.snapshot()
            scene.step(1/60,buttons)
            if(before.score!==scene.snapshot().score)hits.push(Math.round(scene.snapshot().time*60))
            if(i%12===0)scene.draw(ctx)
          }
        }
        const won=scene.snapshot()
        scene.reset()
        const reset=scene.snapshot()
        const lost=advance({},500)
        if(JSON.stringify(start)!==JSON.stringify(reset))throw Error('重开未恢复初始状态')
        return {hits,status:won.status,score:won.score,misses:won.misses,reset:reset.score,idle:lost.status}
      },{config,lesson})
    }
    const trial=await fly(page)
    assert.deepEqual(trial,{hits:[197,436,656],status:'won',score:3,misses:0,reset:0,idle:'lost'})
    assert.deepEqual(await fly(detached),trial)
    evidence.trial=trial
    console.log('模块与离线闭包',trial)
    evidence.packedFirstFrames=4
    await detached.close()
  }
  assert.deepEqual(problems,[])
  if(record&&!quick)await save('browser.json',JSON.stringify(evidence,null,2)+'\n')
  console.log('首帧差异与本地请求检查通过')
}finally{await browser.close()}
