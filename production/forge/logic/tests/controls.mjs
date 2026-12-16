// 只在无头浏览器的空白页临时装载原播放器。模拟 60 Hz 时钟，真实事件走浏览器分发。
import {run,example,patterns} from './audit.mjs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const read=path=>readFile(new URL(path,import.meta.url),'utf8')
const src=await read('../index.mjs'),runner=await read('../../../../studio/forge/runtime.mjs')
const css=await read('../../../../studio/forge/player.css')
const digest=source=>createHash('sha256').update(source).digest('hex')
const uri=module=>'data:text/javascript;base64,'+Buffer.from(module).toString('base64')
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,
  args:['--disable-gpu','--disable-background-networking']})
const errors=[],summary={synthetic:true,browser:browser.version(),source:digest(src),runtime:digest(runner),css:digest(css),cases:[]}
const keys={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',action:'Space'}
const html='<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<style>body{margin:0;background:#0b151d;color:white}'+css+'</style><main></main>'+
  '<script type="module">import {mountPlayer} from "'+uri(runner)+'";import {createScene} from "'+uri(src)+'";'+
  'window.mount=cfg=>mountPlayer(document.querySelector("main"),createScene,cfg)</script>'
try{
  for(const touch of [false,true]){
    const width=touch?352:960
    const page=await browser.newPage({viewport:{width,height:740},isMobile:touch,hasTouch:touch,serviceWorkers:'block'})
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',r=>{errors.push(r.request().url());return r.abort()})
    await page.setContent(html,{waitUntil:'load'})
    const session=touch?await page.context().newCDPSession(page):null
    await page.evaluate(()=>{
      let frame=0,id=0
      const queue=new Map()
      Object.defineProperty(performance,'now',{value:()=>frame*1000/60})
      window.requestAnimationFrame=fn=>{queue.set(++id,fn);return id}
      window.cancelAnimationFrame=n=>queue.delete(n)
      window.advance=count=>{
        while(count>0){
          const n=Math.min(4,count)
          frame+=n;count-=n
          const fns=[...queue.values()];queue.clear()
          for(const fn of fns)fn(performance.now())
        }
        const {mode,tick,score,remaining,turn}=player.snapshot()
        return {mode,tick,score,remaining,turn}
      }
    })
    for(const pattern of patterns){
      const cfg=example(pattern),plan=run(cfg)
      const {buttons,scheme}=await page.evaluate(cfg=>{
        window.player?.destroy()
        window.player=mount(cfg)
        document.querySelector('[data-start]').click()
        const buttons={}
        for(const b of document.querySelectorAll('[data-key]')){
          const r=b.getBoundingClientRect()
          buttons[b.dataset.key]={x:r.x+r.width/2,y:r.y+r.height/2}
        }
        return {buttons,scheme:document.querySelector('[data-instructions]').textContent}
      },cfg)
      let active=[],frame=0,s
      async function setHeld(next){
        if(touch){
          if(active.length)await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
          if(next.length)await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:next.map((k,i)=>({...buttons[k],id:i+1}))})
        }else{
          for(const k of active)if(!next.includes(k))await page.keyboard.up(keys[k])
          for(const k of next)if(!active.includes(k))await page.keyboard.down(keys[k])
        }
        active=next
      }
      for(const [length,input] of plan.keys){
        const pressed=Object.keys(keys).filter(k=>input[k])
        await setHeld(pressed)
        frame+=length
        s=await page.evaluate(count=>advance(count),length)
        assert.equal(s.tick,frame,JSON.stringify({pattern,width,frame,s,errors}))
      }
      await setHeld([])
      assert.deepEqual(s,{mode:'won',tick:plan.tick,score:cfg.target,remaining:plan.remaining,turn:plan.turn})
      await page.evaluate(()=>document.querySelector('[data-reset]').click())
      async function press(k,n=1){
        await setHeld([k])
        const result=await page.evaluate(n=>advance(n),n)
        await setHeld([])
        await page.evaluate(()=>advance(1))
        return result
      }
      const {key}=plan.events[0]
      assert.equal((await press(key)).turn,1)
      const undo=await press('action')
      assert.equal(undo.turn,0);assert.equal(undo.remaining,plan.budget)
      await press(key)
      await press(plan.events[1].key)
      const retry=await press('action',48)
      assert.equal(retry.turn,0);assert.equal(retry.remaining,plan.budget)
      const restart=await page.evaluate(()=>{
        document.querySelector('[data-reset]').click()
        const fresh=advance(12)
        document.querySelector('[data-pause]').click()
        const paused=advance(12)
        return {fresh,paused}
      })
      assert.equal(restart.fresh.score,0);assert.equal(restart.fresh.tick,12)
      assert.equal(restart.paused.mode,'paused');assert.equal(restart.paused.tick,12)
      console.log(pattern,touch?'touch':'keyboard',s.mode,s.score,s.tick)
      summary.cases.push({pattern,width,touch,scheme,undo,retry,...s,restart})
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
  if(process.argv.includes('--record'))await writeFile(new URL('../evidence/controls.json',import.meta.url),JSON.stringify(summary,null,2)+'\n')
}finally{await browser.close()}


