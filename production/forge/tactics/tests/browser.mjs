// 仅在内存中挂载画布和模拟分数提示。请求全部拦截，不连接服务。
import {createRequire} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {run,waitForLoss} from './audit.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const src=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
const css=await readFile(new URL('../../../../studio/forge/player.css',import.meta.url),'utf8')
const save=(n,v)=>writeFile(new URL('../evidence/'+n,import.meta.url),v)
const digest=v=>createHash('sha256').update(v).digest('hex')
const preview=process.argv.includes('--preview'),record=process.argv.includes('--record')
const home='http://127.0.0.1:49377/'
const base={engine:'tactics',world:'ink',pattern:'switch',difficulty:'normal',feel:'flow',seed:29,target:5}
const scenes=[base,{...base,world:'dusk',pattern:'pulse'},{...base,world:'alpine',pattern:'sweep'},
  {...base,world:'neon',pattern:'pulse',difficulty:'hard'}]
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
    const plan=run(config),idle=waitForLoss(createScene(config))
    const sim=plan.keys
    assert.equal(plan.status,'won')
    const pause=plan.turns[config.pattern==='sweep'?3:1].frame+18
    const expected=plan.turns.map(t=>[t.frame,t.cell,t.score,t.hp])
    let raw=null
    for(const [page,width] of [[desktop,960],[mobile,352]]){
      const before=digest(await page.evaluate(()=>ctx.canvas.toDataURL()))
      if(raw)assert.equal(before,raw)
      raw=before
      const mid=await page.evaluate(({keys,stop})=>{
        const seq=new Map(keys)
        window.trace=[]
        window.replayTo=(from,to)=>{
          for(let i=from;i<=to;i++){
            const before=game.snapshot()
            game.step(1/60,seq.has(i)?{[seq.get(i)]:true}:{})
            const s=game.snapshot()
            if(s.turn!==before.turn)window.trace.push([i,s.cursor,s.score,s.hp])
            if(i%15===0||s.turn!==before.turn)render()
          }
          return render()
        }
        return window.replayTo(1,stop)
      },{keys:sim,stop:pause})
      assert.ok(mid.score>0&&mid.status==='playing')
      entry[width].mid=await capture(page,config.world+'-mid-'+width)
      const trial=await page.evaluate(({pause,stop})=>{
        const f=replayTo(pause+1,stop),freeze=playInputs([{action:true},{left:true}])
        if(JSON.stringify(freeze)!==JSON.stringify(f))throw Error('胜利未冻结')
        game.reset()
        const first=render()
        const idle=playInputs(Array.from({length:360},()=>({})))
        if(idle.turn||idle.score)throw Error('空输入有收益')
        const tap=k=>{game.step(1/60,{[k]:true});game.step(1/60,{})}
        for(let i=0;i<65&&game.snapshot().status==='playing';i++){
          const s=game.snapshot()
          const dx=s.waitCell%7-s.cursor%7,dy=Math.floor(s.waitCell/7)-Math.floor(s.cursor/7)
          for(let j=0;j<Math.abs(dx);j++)tap(dx>0?'right':'left')
          for(let j=0;j<Math.abs(dy);j++)tap(dy>0?'down':'up')
          tap('action')
        }
        const fail=render()
        game.reset()
        ctx.save();ctx.translate(4,7)
        const matrix=ctx.getTransform().toString()
        game.draw(ctx)
        if(matrix!==ctx.getTransform().toString())throw Error('污染外层画布')
        ctx.restore()
        const fresh=render()
        if(JSON.stringify(fresh)!==JSON.stringify(first))throw Error('重开漂移')
        return {turns:window.trace,win:f.status,score:f.score,pass:fail.status,hp:fail.hp,lostAt:fail.turn,reset:fresh}
      },{pause,stop:plan.tick})
      assert.deepEqual(trial.reset,baseline)
      assert.deepEqual(trial.turns,expected)
      assert.equal(trial.win,'won');assert.equal(trial.score,config.target)
      assert.equal(trial.pass,'lost');assert.equal(trial.hp,0);assert.equal(trial.lostAt,idle.turn)
      const {reset,...entryData}=trial
      results.runs.push({world:config.world,width,turnAtCapture:mid.turn,...entryData,reset:reset.score})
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
