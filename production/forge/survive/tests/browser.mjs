// 只在隔离的无头浏览器向页面提供本地源码。无监听端口，不读取用户资料。
import {readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {guardian,breeze,noDash,replay,fixed} from './replay.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const src=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
const hash=data=>createHash('sha256').update(data).digest('hex')
const record=process.argv.includes('--record'),first=process.argv.includes('--preview')
const base={engine:'survive',world:'alpine',pattern:'sweep',feel:'flow',difficulty:'normal',seed:73,target:3}
const errors=[],root='http://127.0.0.1:48269/'
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,args:['--disable-gpu','--disable-background-networking']})
const result={synthetic:true,browser:browser.version(),source:hash(src),config:base,frames:{}}
async function setup(inline){
  const p=await browser.newPage({viewport:{width:960,height:540},serviceWorkers:'block'})
  const program=inline?'window.make=(()=>{'+src.replace('export function createScene','function createScene')+'\nreturn createScene})()':
    'import {createScene} from "./scene.mjs";window.make=createScene'
  const html='<!doctype html><meta charset="UTF-8"><body style="margin:0"><canvas width="960" height="540"></canvas><script type="module">'+program+'</script>'
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
    if(r.request().url()===root)return r.fulfill({contentType:'text/html; charset=utf-8',body:html})
    if(!inline&&r.request().url()===root+'scene.mjs')return r.fulfill({contentType:'text/javascript; charset=utf-8',body:src})
    errors.push(r.request().url());return r.abort()
  })
  await p.goto(root)
  await p.evaluate(()=>{
    window.ctx=document.querySelector('canvas').getContext('2d',{alpha:false,willReadFrequently:true})
    window.begin=config=>{window.play=window.make(config);play.draw(ctx);return play.snapshot()}
    window.tick=(n,input={})=>{for(let i=0;i<n;i++)play.step(1/60,input);play.draw(ctx);return play.snapshot()}
  })
  return p
}
const save=(name,bytes)=>writeFile(new URL('../evidence/'+name,import.meta.url),bytes)
async function picture(p,name){
  const buf=await p.screenshot()
  if(record)await save(name+'.png',buf)
  return hash(buf)
}
try{
  const p=await setup(false)
  for(const world of ['alpine','dusk','neon','ink']){
    const config={...base,world}
    const snap=await p.evaluate(o=>begin(o),config)
    assert.deepEqual(snap,createScene(config).snapshot())
    const f=result.frames[world]={initial:await picture(p,world)}
    if(first)continue
    const restored=await p.evaluate(()=>{
      const pixels=()=>ctx.getImageData(0,0,960,540).data
      const initial=pixels()
      tick(15,{right:true,action:true})
      play.reset()
      ctx.save();ctx.translate(13,10)
      const before=ctx.getTransform().toString()
      play.draw(ctx)
      if(before!==ctx.getTransform().toString())throw Error('污染外层坐标')
      ctx.restore();play.draw(ctx)
      const restored=pixels()
      let changed=0,peak=0
      for(let i=0;i<initial.length;i+=4){
        let delta=0
        for(let j=0;j<4;j++)delta=Math.max(delta,Math.abs(initial[i+j]-restored[i+j]))
        if(delta){changed++;peak=Math.max(peak,delta)}
      }
      return {snapshot:play.snapshot(),changed,peak}
    })
    assert.deepEqual(restored.snapshot,snap)
    f.resetPixels={changed:restored.changed,peak:restored.peak}
    // 交错外层平移绘制时记录首张回退帧的栅格边缘差异，单独复核正常坐标稳定帧。
    assert.ok(restored.changed<=240&&restored.peak<=64,JSON.stringify(f.resetPixels))
    await p.evaluate(()=>tick(0))
    assert.equal(hash(await p.screenshot()),f.initial)
    f.performance=await p.evaluate(()=>{
      const times=[]
      for(let i=0;i<42;i++){
        const t=performance.now()
        tick(1,{left:true})
        ctx.getImageData(480,275,1,1)
        if(i>=6)times.push(performance.now()-t)
      }
      times.sort((a,b)=>a-b)
      return {n:times.length,medianMs:+times[17].toFixed(2),p95Ms:+times[34].toFixed(2)}
    })
    console.log(world,f.performance)
  }
  assert.equal(new Set(Object.values(result.frames).map(f=>f.initial)).size,4)
  if(!first){
    const inline=await setup(true)
    for(const [world,frame] of Object.entries(result.frames)){
      await inline.evaluate(config=>begin(config),{...base,world})
      assert.equal(hash(await inline.screenshot()),frame.initial)
    }
    result.closureFrames=4
    const trial=async(page,script)=>{
      const actual=await page.evaluate(({config,script})=>{
        const start=begin(config)
        const points=[]
        let n=0
        for(const {keys,frames} of script){
          const buttons=Object.fromEntries(keys.split('+').map(k=>[k,true]))
          for(let i=0;i<frames;i++){
            const prev=play.snapshot()
            if(prev.status!=='playing')break
            play.step(1/60,buttons)
            n++
            if(n%8===0)play.draw(ctx)
            const state=play.snapshot()
            if(prev.score!==state.score)points.push([n,state.score])
          }
        }
        const {status,hp,shield,score,dodges,blocks}=tick(650)
        play.reset()
        if(JSON.stringify(start)!==JSON.stringify(tick(0)))throw Error('状态未还原')
        return {status,hp,shield,score,dodges,blocks,points}
      },{config:base,script})
      const node=replay(base,fixed(script))
      for(const k of ['status','score','hp','shield','dodges','blocks'])assert.equal(actual[k],node.final[k])
      const expected=node.events.filter((e,i,rows)=>e.score!==(rows[i-1]?.score||0)).map(e=>[e.frame,e.score])
      assert.deepEqual(actual.points,expected)
      await page.evaluate(()=>tick(0))
      assert.equal(hash(await page.screenshot()),result.frames.alpine.initial)
      return actual
    }
    result.trials={}
    for(const [label,script] of Object.entries({guardian,breeze,withoutDash:noDash(guardian),idle:[]})){
      const original=await trial(p,script)
      assert.deepEqual(await trial(inline,script),original)
      result.trials[label]=original
      console.log(label,original.status,original.score,original.points)
    }
    await p.evaluate(cfg=>begin(cfg),{...base,world:'neon'})
    const aim=await p.evaluate(()=>tick(159))
    assert.ok(aim.foes.some(e=>e.state==='aim'))
    result.warning=await picture(p,'warning')
    await p.evaluate(cfg=>begin(cfg),{...base,world:'dusk'})
    const charge=await p.evaluate(()=>tick(82,{right:true}))
    assert.equal(charge.shield,1)
    result.shield=await picture(p,'shield')
    await p.evaluate(cfg=>begin(cfg),{...base,world:'ink'})
    const dash=await p.evaluate(script=>{
      for(const {keys,frames} of script){
        tick(frames,Object.fromEntries(keys.split('+').map(k=>[k,true])))
      }
      return tick(7,{right:true})
    },breeze.slice(0,5))
    assert.ok(dash.dash>0&&dash.dodges>0&&dash.wind===2)
    result.evade=await picture(p,'evade')
    await inline.close()
  }
  assert.deepEqual(errors,[])
  if(record&&!first)await save('browser.json',JSON.stringify(result,null,2)+'\n')
  console.log('四世界、请求拦截、绘制状态检查通过')
}finally{await browser.close()}
