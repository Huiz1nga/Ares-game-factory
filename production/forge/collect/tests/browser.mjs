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
const home='http://127.0.0.1:49378/'
const base={engine:'collect',world:'ink',pattern:'switch',difficulty:'normal',feel:'flow',seed:29,target:5}
const scenes=[base,{...base,world:'dusk',pattern:'pulse'},{...base,world:'alpine',pattern:'sweep'},
  {...base,world:'neon',pattern:'switch',difficulty:'hard',target:7}]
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
      assert.ok(size.edge<105,JSON.stringify(size))
      const frame=await capture(page,config.world+'-'+width)
      entry[width]={frame,hudBottom:+size.edge.toFixed(2)}
    }
    results.frames.push(entry)
    if(preview)continue
    const win=run(config),loss=run(config,true)
    const mid=win.turns.find(t=>t.score>=2).frame+23
    const expected=win.turns.map(t=>[t.frame,t.cell,t.score,t.hp])
    assert.equal(win.status,'won');assert.equal(loss.status,'lost')
    let raw=null
    for(const [page,width] of [[desktop,960],[mobile,352]]){
      const before=digest(await page.evaluate(()=>ctx.canvas.toDataURL()))
      if(raw)assert.equal(before,raw)
      raw=before
      const checkpoint=await page.evaluate(({keys,mid})=>{
        window.visits=[]
        window.walk=(keys,start,end)=>{
          const seq=new Map(keys)
          for(let i=start+1;i<=end;i++){
            const button=seq.get(i)
            game.step(1/60,button?{[button]:true}:{})
            if(i%13===0||button)render()
            if(button==='action'){
              const s=game.snapshot()
              visits.push([i,s.cursor,s.score,s.hp])
            }
          }
          return render()
        }
        return walk(keys,0,mid)
      },{keys:win.keys,mid})
      assert.ok(checkpoint.score>0&&checkpoint.status==='playing')
      entry[width].mid=await capture(page,config.world+'-mid-'+width)
      const end=await page.evaluate(({win,mid})=>{
        const f=walk(win.keys,mid,win.tick)
        const frozen=playInputs([{action:true},{left:true}])
        if(JSON.stringify(frozen)!==JSON.stringify(f))throw Error('结算仍在变化')
        return {win:f.status,score:f.score,turns:visits.slice()}
      },{win,mid})
      assert.equal(end.win,'won');assert.equal(end.score,config.target);assert.deepEqual(end.turns,expected)
      entry[width].end=await capture(page,config.world+'-end-'+width)
      const after=await page.evaluate(({loss})=>{
        game.reset()
        const start=render()
        const idle=playInputs(Array.from({length:3600},()=>({})))
        if(idle.turn||idle.score||idle.hp!==start.hp)throw Error('空输入改变了局面')
        game.reset()
        const fail=walk(loss.keys,0,loss.tick)
        game.reset()
        ctx.save();ctx.translate(5,7)
        const matrix=ctx.getTransform().toString()
        game.draw(ctx)
        if(matrix!==ctx.getTransform().toString())throw Error('污染外层画布')
        ctx.restore()
        const fresh=render()
        if(JSON.stringify(fresh)!==JSON.stringify(start))throw Error('重开漂移')
        return {fail:fail.status,failScore:fail.score,idle:idle.score,idleHP:idle.hp,hp:fail.hp,reset:fresh}
      },{loss})
      assert.deepEqual(after.reset,baseline)
      assert.equal(after.fail,'lost');assert.equal(after.hp,0);assert.equal(after.failScore,0)
      const {reset,...trial}=after
      results.runs.push({world:config.world,width,turnAtCapture:checkpoint.turn,...end,...trial,reset:reset.score})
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
    console.log(config.world,config.pattern,win.tick,entry.performance)
  }
  // 在窄屏额外绘制最密四排与第一次换位指引，确认操作目标可见。
  if(!preview){
    results.details=[]
    for(const [name,config,pick] of [
      ['depth',{...base,world:'neon',pattern:'pulse',difficulty:'hard',target:7},false],
      ['guide',base,true],
      ['nook',{...base,world:'ink',pattern:'sweep',target:7},false]
    ]){
      await mobile.evaluate(c=>loadGame(c),config)
      if(pick)await mobile.evaluate(()=>playInputs([{action:true},...Array.from({length:25},()=>({}))]))
      const state=await mobile.evaluate(()=>game.snapshot())
      const frame=await capture(mobile,name+'-352')
      results.details.push({name,config,pick,frame,hint:state.hint})
    }
  }
  if(!preview){
    // 独立合成按键转接，避免把站点接线当作本组件证据。这条路线由观察棋面后人工编排。
    results.direct=[]
    const direct={...base,world:'alpine',pattern:'sweep'}
    const expected=[16,13,20,5,9]
    const script='LD!RRRRU!D!LUU!LLLD!'
    const symbols='LRUD!',buttons=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
    for(const [page,width] of [[desktop,960],[mobile,352]]){
      const pad=width===352
      if(pad)await page.setViewportSize({width,height:270})
      await page.evaluate(({pad,buttons,direct})=>{
        loadGame(direct)
        const controls=['left','right','up','down','action']
        window.events=[]
        const down=(i,type)=>{
          events.push({key:controls[i],type})
          playInputs([{[controls[i]]:true}])
        }
        const up=()=>playInputs([{},{}])
        if(pad){
          const carrier=document.createElement('div')
          carrier.id='fixture'
          carrier.style='display:flex;justify-content:space-around;padding-top:8px'
          for(const [i,k] of controls.entries()){
            const button=document.createElement('button')
            button.style='width:60px;height:52px;touch-action:none'
            button.textContent=k
            button.onpointerdown=e=>down(i,e.pointerType)
            button.onpointerup=up
            carrier.append(button)
          }
          document.body.append(carrier)
        }else{
          window.onkeydown=e=>{if(buttons.includes(e.code)){e.preventDefault();down(buttons.indexOf(e.code),'keyboard')}}
          window.onkeyup=up
        }
      },{pad,buttons,direct})
      for(const symbol of script){
        const i=symbols.indexOf(symbol)
        if(pad)await page.touchscreen.tap(35+i*70,230)
        else await page.keyboard.press(buttons[i])
      }
      const state=await page.evaluate(()=>{
        const s=game.snapshot()
        document.querySelector('#fixture')?.remove()
        return {score:s.score,hp:s.hp,status:s.status,positions:s.decor.map(o=>o.cell),
          presses:events.length,inputTypes:[...new Set(events.map(o=>o.type))]}
      })
      assert.equal(state.status,'won');assert.equal(state.hp,2)
      assert.deepEqual(state.positions,expected)
      assert.deepEqual(state.inputTypes,[pad?'touch':'keyboard'])
      assert.equal(state.presses,script.length)
      if(pad)await page.setViewportSize({width,height:198})
      const frame=await capture(page,'alpine-alternative-'+width)
      results.direct.push({width,frame,script,...state})
      console.log('手选摆放',width,state.inputTypes,state.positions)
    }
  }
  assert.deepEqual(errors,[])
  if(record&&!preview)await save('browser.json',JSON.stringify(results,null,2)+'\n')
  console.log('首帧和提示尺寸通过',results.frames.length,'组')
}finally{await browser.close()}


