// 仅在内存中挂载画布和模拟分数提示。请求全部拦截，不连接服务。
import {createRequire} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'

import {run} from './audit.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const src=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
const css=await readFile(new URL('../../../../studio/forge/player.css',import.meta.url),'utf8')
const save=(n,v)=>writeFile(new URL('../evidence/'+n,import.meta.url),v)
const digest=v=>createHash('sha256').update(v).digest('hex')
const preview=process.argv.includes('--preview'),record=process.argv.includes('--record')
const home='http://127.0.0.1:49380/'
const base={engine:'logic',world:'alpine',pattern:'sweep',difficulty:'normal',feel:'flow',seed:29,target:5}
const scenes=[base,{...base,world:'dusk',pattern:'switch'},{...base,world:'ink',pattern:'sweep',target:7,difficulty:'hard',seed:380},
  {...base,world:'neon',pattern:'pulse'}]
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,args:['--disable-gpu','--disable-background-networking']})
const errors=[]
const results={synthetic:true,browser:browser.version(),source:digest(src),overlay:digest(css),frames:[],runs:[]}
async function setup(inline,width){
  const p=await browser.newPage({viewport:{width,height:width*9/16},deviceScaleFactor:1,isMobile:width===352,hasTouch:width===352,serviceWorkers:'block'})
  const code=inline?'window.initScene=(()=>{'+src.replace('export function createScene','function createScene')+'\nreturn createScene})()':
    'import {createScene} from "./game.mjs";window.initScene=createScene'
  const html='<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}'+css+'</style>'+
    '<div class="zcplay" data-state="playing"><div class="zcscreen"><canvas width=960 height=540></canvas><div class=zchud><b></b><span></span></div></div></div>'+
    '<script type=module>'+code+'</script>'
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
    const url=r.request().url()
    if(url===home)return r.fulfill({contentType:'text/html; charset=utf-8',body:html})
    if(!inline&&url===home+'game.mjs')return r.fulfill({contentType:'text/javascript; charset=utf-8',body:src})
    errors.push(url);return r.abort()
  })
  await p.goto(home)
  await p.evaluate(()=>{
    const canvas=document.querySelector('canvas')
    window.ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    window.render=()=>{
      const s=game.snapshot()
      game.draw(ctx)
      document.querySelector('b').textContent=s.score+' / '+s.target
      document.querySelector('span').textContent=s.hint
      return s
    }
    window.loadGame=config=>{window.game=initScene(config);return render()}
    window.playInputs=inputs=>{
      for(const buttons of inputs)game.step(1/60,buttons)
      return render()
    }
  })
  return p
}
async function capture(p,name){
  const bytes=await p.screenshot()
  if(record)await save(name+'.png',bytes)
  return digest(bytes)
}
try{
  const desktop=await setup(false,960),mobile=await setup(true,352)
  for(const config of scenes){
    const baseline=createScene(config).snapshot(),entry={config}
    for(const [page,width] of [[desktop,960],[mobile,352]]){
      const snapshot=await page.evaluate(cfg=>loadGame(cfg),config)
      assert.deepEqual(snapshot,baseline)
      const size=await page.evaluate(()=>{
        const box=document.querySelector('canvas').getBoundingClientRect()
        const hud=document.querySelector('.zchud').getBoundingClientRect()
        return {w:box.width,h:box.height,edge:hud.bottom*960/box.width}
      })
      assert.equal(size.w,width);assert.equal(size.h,width*9/16)
      assert.ok(size.edge<95,JSON.stringify(size))
      const frame=await capture(page,config.world+'-'+width)
      entry[width]={frame,hudBottom:+size.edge.toFixed(2)}
    }
    results.frames.push(entry)
    if(preview)continue
    const plan=run(config),fail=run(config,'detour')
    assert.equal(plan.status,'won')
    assert.equal(fail.status,'lost')
    let raw=null
    for(const [page,width] of [[desktop,960],[mobile,352]]){
      const before=digest(await page.evaluate(()=>ctx.canvas.toDataURL()))
      if(raw)assert.equal(before,raw)
      raw=before
      await page.evaluate(segments=>{
        window.replayTo=(inputs,stop)=>{
          for(const key of inputs){
            if(game.snapshot().tick>=stop)break
            game.step(1/60,key)
            const s=game.snapshot()
            if(s.turn>window.trace.length)window.trace.push(s.last)
            if(s.tick%12===0)render()
          }
          return render()
        }
        window.trace=[]
        window.expand=arr=>arr.flatMap(([n,k])=>Array(n).fill(k))
        window.keys=expand(segments)
        window.until=t=>replayTo(keys.slice(game.snapshot().tick,t),t)
      },plan.keys)
      for(const [name,tick] of Object.entries(plan.marks)){
        const s=await page.evaluate(tick=>until(tick),tick)
        assert.equal(s.tick,tick)
        if(name==='motion')assert.ok(s.motionFrames>0)
        if(name==='mid')assert.ok(s.score>=Math.ceil(s.target/2)&&s.status==='playing')
        if(name==='finish')assert.equal(s.status,'won')
        entry[width][name]={tick,player:s.player,turn:s.turn,score:s.score,hint:s.hint,frame:await capture(page,config.world+'-'+name+'-'+width)}
      }
      const trial=await page.evaluate(({end,failKeys,failEnd})=>{
        const f=until(end),freeze=playInputs([{action:true},{left:true}])
        if(JSON.stringify(freeze)!==JSON.stringify(f))throw Error('胜利未冻结')
        const events=window.trace
        game.reset()
        const first=render()
        const idle=playInputs(Array(3600).fill({}))
        if(idle.turn||idle.score)throw Error('空输入有收益')
        game.reset()
        window.trace=[]
        const loss=replayTo(expand(failKeys),failEnd)
        game.reset()
        ctx.save();ctx.translate(4,7)
        const matrix=ctx.getTransform().toString()
        game.draw(ctx)
        if(matrix!==ctx.getTransform().toString())throw Error('污染外层画布')
        ctx.restore()
        const fresh=render()
        if(JSON.stringify(fresh)!==JSON.stringify(first))throw Error('重开漂移')
        return {events,win:f.status,score:f.score,idle:idle.score,lost:loss.status,remaining:loss.remaining,failures:trace,reset:fresh}
      },{end:plan.tick,failKeys:fail.keys,failEnd:fail.tick})
      assert.deepEqual(trial.reset,baseline)
      const projection=arr=>arr.map(e=>[e.tick,e.type,e.from,e.to,e.activated,e.score])
      assert.deepEqual(projection(trial.events),projection(plan.events))
      assert.deepEqual(projection(trial.failures),projection(fail.events))
      assert.equal(trial.win,'won');assert.equal(trial.score,config.target)
      assert.equal(trial.lost,'lost');assert.equal(trial.remaining,0)
      const {reset,events,failures,...rest}=trial
      results.runs.push({world:config.world,width,...rest,events:projection(events),failures:projection(failures),reset:reset.score})
    }
    entry.performance=await desktop.evaluate(()=>{
      const times=[]
      for(let i=0;i<40;i++){
        const t=performance.now()
        game.step(1/60,{right:i<19,left:i>24});game.draw(ctx)
        ctx.getImageData(410,185,1,1)
        if(i>=4)times.push(performance.now()-t)
      }
      times.sort((a,b)=>a-b)
      return {n:36,medianMs:+times[17].toFixed(2),p95Ms:+times[34].toFixed(2)}
    })
    console.log(config.world,config.pattern,plan.tick,entry.performance)
  }
  assert.deepEqual(errors,[])
  if(record&&!preview)await save('browser.json',JSON.stringify(results,null,2)+'\n')
  console.log('首帧和提示尺寸通过',results.frames.length,'组')
}finally{await browser.close()}


