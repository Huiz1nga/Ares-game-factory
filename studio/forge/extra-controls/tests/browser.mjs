// 测试用隔离浏览器。挂载现成外壳与原场景，用本地可推进的动画时钟和真实鼠标/模拟触屏事件。
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {engines,patterns,worlds,levels,feels,drivers,config,planTap,note,ticket,island} from './harness.mjs'

const file=p=>new URL(p,import.meta.url),read=p=>readFile(file(p),'utf8')
const temp=file('../../../../.local/extra-controls/')
await mkdir(temp,{recursive:true})
process.env.TMP=process.env.TEMP=fileURLToPath(temp)
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const wrap=await read('../../runtime.mjs'),css=await read('../../player.css'),gestures=await read('../index.mjs')
const src={}
for(const e of engines)src[e]=await read('../../../../production/forge/'+e+'/index.mjs')
const clock=String.raw`
let ms=0,seq=0,next=new Map()
const performance={now:()=>ms}
const requestAnimationFrame=fn=>{next.set(++seq,fn);return seq}
const cancelAnimationFrame=id=>next.delete(id)
export function advance(frames){
  while(frames>0){
    const n=Math.min(6,frames)
    ms+=n*1000/60;frames-=n
    const callbacks=[...next.values()];next.clear()
    for(const fn of callbacks)fn(ms)
  }
}`
const inline=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const hash=s=>createHash('sha256').update(s).digest('hex')
const save=process.argv.includes('--record')
const errors=[],shots=[],games=[],checks=[]
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  args:['--disable-background-networking','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND']})
try{
  for(const width of [960,352]){
    const mobile=width===352
    const page=await browser.newPage({viewport:{width,height:720},hasTouch:mobile,reducedMotion:'reduce',deviceScaleFactor:1,serviceWorkers:'block',offline:true})
    page.setDefaultTimeout(5000)
    page.on('pageerror',e=>errors.push(e.message.slice(0,120)))
    page.on('request',r=>{if(!r.url().startsWith('data:'))errors.push('检测到外部请求')})
    await page.setContent(`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'"><style>*{box-sizing:border-box}body{margin:0;background:#192736;color:white}${css}</style><div id="host"></div><script type="module">
      import {createScene as dispatch} from "${inline(src.dispatch)}"
      import {createScene as deduce} from "${inline(src.deduce)}"
      import {mountPlayer,advance} from "${inline(clock+'\n'+wrap)}"
      import {createGestures} from "${inline(gestures)}"
      let game
      window.launch=c=>{
        game?.destroy()
        game=mountPlayer(document.getElementById('host'),{dispatch,deduce}[c.engine],c,createGestures)
      }
      window.advance=n=>{advance(n);return game.snapshot()}
    </script>`)
    await page.waitForFunction(()=>typeof window.launch==='function')
    const step=n=>page.evaluate(n=>window.advance(n),n)
    const button=selector=>page.locator(selector)[mobile?'tap':'click']()
    let rect
    const start=async c=>{
      await page.evaluate(c=>window.launch(c),c)
      await button('[data-start]')
      const canvas=page.locator('canvas[data-direct]')
      rect=await canvas.boundingBox()
      assert.equal(Math.round(rect.width),width)
      return step(16)
    }
    const tap=([x,y])=>{
      const u=rect.x+rect.width*x/960,v=rect.y+rect.height*y/540
      return mobile?page.touchscreen.tap(u,v):page.mouse.click(u,v)
    }
    const shot=async (c,s)=>{
      const name=[c.engine,c.pattern,width].join('-')+'.png'
      const png=await page.locator('.zcscreen').screenshot()
      if(save)await writeFile(file('../evidence/'+name),png)
      shots.push({name,sha256:hash(png),tick:s.tick,score:s.score})
    }
    // 以每组真实题面为依据决定点哪里，所有动作都由浏览器事件进入。
    for(const [i,engine] of engines.entries())for(const [j,pattern] of patterns.entries()){
      const c=config(engine,pattern,{world:worlds[(i*3+j+(mobile?2:0))%4],difficulty:levels[(j+(mobile?1:0))%3],feel:feels[(i+j)%3],target:3})
      let s=await start(c),seen=false
      const act=drivers[engine](c),points=[]
      while(s.mode==='playing'&&s.tick<5400){
        const pt=planTap(c,s,act(s,s.tick+1))
        if(pt){await tap(pt);points.push([s.tick,...pt])}
        s=await step(s.settling|| (engine==='dispatch'?18:10))
        if(!seen&&(engine==='dispatch'?s.tick>=135:s.phase===1)){
          await shot(c,s)
          seen=true
        }
      }
      assert.ok(seen);assert.equal(s.mode,'won',JSON.stringify({width,c,s:s.score,points:points.slice(-8)}))
      assert.equal(s.score,c.target);assert.equal(s.misses??s.errors,0)
      games.push({width,c,points,score:s.score,tick:s.tick})
      console.log(width,engine,pattern,s.tick,points.length)
    }
    // 跨设备的抢占、换步与撤回。按键和画面只共享原始输入缓冲。
    for(const engine of engines){
      const c=config(engine,'switch',{feel:'weight',difficulty:'hard',world:'neon'})
      let s=await start(c)
      if(engine==='dispatch'){
        await tap(island(0));s=await step(2)
        assert.equal(s.selected,0);assert.equal(s.dispatches,0)
        await page.keyboard.press('ArrowRight');s=await step(24)
        assert.equal(s.dispatches,0);assert.equal(s.selected,1)
        await tap(island(2));s=await step(2)
        await button('[data-pause]')
        assert.equal((await step(30)).mode,'paused')
        await button('[data-start]');s=await step(28)
        assert.equal(s.dispatches,0)
        await tap(island(1));s=await step(103)
        const p=s.crew.find(p=>p.mode==='docked')
        assert.ok(p)
        await tap([p.x,p.y]);s=await step(16)
        assert.equal(s.recalls,1)
      }else{
        await tap(note(1));s=await step(6)
        assert.equal(s.phase,1);assert.deepEqual(s.proof,[-1,-1])
        await tap(ticket((s.selected+1)%3));s=await step(2)
        await page.keyboard.press('ArrowUp');s=await step(14)
        assert.equal(s.phase,0);assert.deepEqual(s.proof,[-1,-1])
        assert.equal(s.errors,0)
        await tap([731,286]);s=await step(7)
        assert.equal(s.phase,1)
      }
      await button('[data-reset]');s=await step(16)
      assert.equal(s.tick,16);assert.equal(s.score,0)
      if(engine==='dispatch')assert.equal(s.available,2)
      else assert.equal(s.phase,0)
      checks.push({width,engine,reset:true,keyboardCancels:true,
        ...(engine==='dispatch'?{pauseCancels:true,boatRecall:true}:{notes:true,ribbonArrow:true})})
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
  const evidence={synthetic:true,offline:true,edge:browser.version(),hashes:{gestures:hash(gestures),runtime:hash(wrap),css:hash(css),
    dispatch:hash(src.dispatch),deduce:hash(src.deduce)},games,checks,shots,errors}
  if(save)await writeFile(file('../evidence/browser.json'),JSON.stringify(evidence,null,2)+'\n')
  console.log(games.length,'局',shots.length,'张',checks.length,'组混合操作',errors)
}finally{await browser.close()}
