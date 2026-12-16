// 浏览器内使用只读公共外壳和原场景。仅给外壳接入可步进的动画时钟，实际按键经其事件队列进入。
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {sample,evidence} from './matrix.mjs'
import {makeDriver} from './replay.mjs'
const file=p=>new URL(p,import.meta.url),read=p=>readFile(file(p),'utf8')
const tmp=file('../../../../.local/forge-dispatch/')
await mkdir(tmp,{recursive:true})
process.env.TMP=process.env.TEMP=fileURLToPath(tmp)
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const legacy=process.argv.includes('--v1')
const gestures=await read('../../../../studio/forge/extra-controls/index.mjs')
const src=await read(legacy?'../replay-v1.mjs':'../index.mjs'),css=await read('../../../../studio/forge/player.css')
const clock=`
let millis=0,seq=0,queue=new Map()
const performance={now:()=>millis}
const requestAnimationFrame=fn=>{queue.set(++seq,fn);return seq}
const cancelAnimationFrame=i=>queue.delete(i)
export function advance(n){
  while(n>0){
    const steps=Math.min(5,n);millis+=steps*1000/60;n-=steps
    const work=[...queue.values()];queue.clear()
    for(const callback of work)callback(millis)
  }
}`
const runtime=clock+'\n'+await read('../../../../studio/forge/runtime.mjs')
const inline=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const hash=data=>createHash('sha256').update(data).digest('hex')
const save=process.argv.includes('--record'),draft=process.argv.includes('--draft')
const dest=draft?tmp:file(evidence)
const errors=[],shots=[],games=[],rapid=[],direct=[]
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  args:['--disable-background-networking','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND']})
try{
  for(const width of [960,352]){
    const mobile=width===352
    const page=await browser.newPage({viewport:{width,height:720},hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block',offline:true})
    page.setDefaultTimeout(4500)
    page.on('pageerror',e=>errors.push(e.message.slice(0,160)))
    page.on('request',r=>{if(!r.url().startsWith('data:'))errors.push('非本地请求')})
    await page.setContent(`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'"><style>*{box-sizing:border-box}body{margin:0;background:#192736;color:white}${css}</style><div id="scene"></div><script type="module">
      import {createScene} from "${inline(src)}"
      import {mountPlayer,advance} from "${inline(runtime)}"
      import {createGestures} from "${inline(gestures)}"
      let game
      window.launch=config=>{
        game?.destroy()
        const preview=createScene(config),before=JSON.stringify(preview.snapshot())
        const canvas=document.createElement('canvas')
        canvas.width=960;canvas.height=540
        const ctx=canvas.getContext('2d')
        preview.draw(ctx);preview.draw(ctx)
        if(JSON.stringify(preview.snapshot())!==before||!ctx.getTransform().isIdentity)throw Error('预览改变状态')
        game=mountPlayer(document.getElementById('scene'),createScene,config,${legacy?'undefined':'createGestures'})
        return game.snapshot()
      }
      window.sim=n=>{advance(n);return game.snapshot()}
    </script>`)
    await page.waitForFunction(()=>typeof window.launch==='function')
    const step=n=>page.evaluate(n=>window.sim(n),n)
    const tap=async k=>{
      if(!mobile)return page.keyboard.press(({left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',action:'Space'})[k])
      const r=await page.locator('[data-key='+k+']').boundingBox()
      assert.ok(r)
      await page.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
    }
    const start=async c=>{
      await page.evaluate(c=>window.launch(c),c)
      await page.locator('[data-start]')[mobile?'tap':'click']()
      const s=await step(0)
      assert.equal(s.tick,0);assert.equal(s.mode,'playing')
      return s
    }
    async function snap(label,s){
      const name=label+'-'+width+'.png'
      const image=await page.locator('.zcscreen').screenshot()
      if(save||draft)await writeFile(new URL(name,dest),image)
      shots.push({name,tick:s.tick,score:s.score,crew:s.crew.map(p=>[p.line,p.mode]),sha256:hash(image)})
    }
    for(const [world,pattern,frames,label] of [
      ['alpine','sweep',0,'opening'],['ink','switch',125,'making'],['dusk','pulse',264,'wind'],
      ['neon','sweep',151,'lift'],['alpine','switch',325,'gift'],['ink','pulse',429,'shift']
    ]){
      const c={...sample,world,pattern}
      let s=await start(c)
      const act=makeDriver(c)
      while(s.tick<frames){
        const input=act(s,s.tick+1),key=Object.keys(input).find(k=>input[k])
        if(key)await tap(key)
        s=await step(Math.min(frames-s.tick,5))
      }
      assert.equal(s.tick,frames)
      await snap(world+'-'+label,s)
    }
    // 人为把两艇都塞进一个单艇港，再召回多余的艇观察能否续工。
    const c={...sample,pattern:'sweep',world:'dusk'}
    let jam=await start(c)
    if(jam.lanes[jam.selected].need===2){await tap('right');jam=await step(15)}
    await tap('action');await step(20)
    await tap('action');jam=await step(80)
    assert.equal(jam.lanes[jam.selected].stage,'crowded')
    await snap('dusk-crowded',jam)
    await tap('up')
    const clear=await step(10)
    assert.ok(clear.lanes[clear.selected].work>jam.lanes[jam.selected].work)
    if(!legacy){
      const craft={...sample,pattern:'switch',world:'neon'}
      for(const end of ['right','action']){
        await start({...craft,difficulty:'hard',feel:'weight'})
        for(const k of ['left','action',end]){await tap(k);await step(6)}
        const r=await step(36)
        assert.equal(r.tick,54)
        assert.equal(r.dispatches,end==='right'?1:2)
        assert.equal(r.lanes[0].assigned,r.dispatches)
        assert.equal(r.selected,end==='right'?1:0)
        rapid.push({width,commands:['left','action',end],spacing:6,tick:r.tick,assigned:r.lanes.map(l=>l.assigned)})
      }
      const point=async(x,y)=>{
        const rect=await page.locator('canvas').boundingBox()
        await page[mobile?'touchscreen':'mouse'][mobile?'tap':'click'](rect.x+x*rect.width/960,rect.y+y*rect.height/540)
        return step(20)
      }
      const island=i=>point(157+323*i,i===1?232:251)
      const until=async test=>{
        let state=await step(0)
        for(let n=0;n<150&&!test(state);n++)state=await step(5)
        assert.ok(test(state))
        return state
      }
      for(const cancel of [false,true]){
        await start(craft)
        await island(0);await island(1)
        await until(r=>r.stock.every(v=>v>0))
        await island(2);await island(2)
        let r=await island(2)
        assert.equal(r.express,true)
        assert.equal(r.transfers,2)
        r=await until(r=>r.lanes[2].workers===2)
        r=await step(22)
        assert.equal(r.lanes[2].stage,'work')
        const before=r.lanes[2].work
        if(cancel){
          r=await point(r.crew[0].x,r.crew[0].y)
          assert.equal(r.recalls,1);assert.equal(r.express,false)
          assert.ok(r.lanes[2].work>before)
          assert.equal(r.lanes[2].assigned,1)
        }else await snap('neon-express',r)
        r=await until(r=>r.score===1)
        assert.equal(r.history[0].total,cancel?1:2)
        const delivery=r.history[0].tick
        if(!cancel){
          assert.ok(r.crew.every(p=>p.mode==='return'))
          await snap('neon-return',await step(13))
        }
        r=await step(r.returnFlight)
        assert.equal(r.available,cancel?1:2)
        direct.push({width,cancel,delivery,boats:r.history[0].total,available:r.available,stock:r.stock})
        if(!cancel){
          r=await island(0)
          assert.equal(r.dispatches,3)
          assert.equal(r.lanes[0].assigned,1)
          r=await island(1)
          await until(s=>s.order.every((v,i)=>s.stock[i]>=v))
          await island(2);await island(2)
          r=await island(2)
          assert.equal(r.packSlots,1)
          r=await until(s=>s.lanes[2].workers===2)
          assert.equal(r.lanes[2].stage,'crowded')
          await snap('neon-cold',r)
          await island(0);r=await island(0)
          assert.equal(r.lanes[2].workers,1)
          assert.ok(r.lanes[2].work>0)
          const repaired=await until(s=>s.score===2)
          assert.equal(repaired.history[1].total,1)
          direct.at(-1).coldRecovered=repaired.history[1].tick
        }
      }
    }
    if(!draft){
      for(const pattern of ['sweep','switch','pulse']){
        const c={...sample,pattern},act=makeDriver(c)
        let s=await start(c)
        const keys=[]
        while(s.mode==='playing'&&s.tick<5000){
          const input=act(s,s.tick+1),key=Object.keys(input).find(k=>input[k])
          if(key){keys.push([s.tick,key]);await tap(key)}
          s=await step(5)
        }
        assert.equal(s.status,'won')
        assert.equal(s.mode,'won')
        assert.equal(s.score,c.target)
        const proof={width,via:mobile?'touch':'keyboard',pattern,tick:s.tick,score:s.score,keys}
        await page.locator('[data-reset]').click()
        s=await step(0)
        assert.equal(s.tick,0);assert.equal(s.score,0);assert.equal(s.available,2)
        await tap('action');s=await step(10)
        assert.equal(s.dispatches,1)
        await page.locator('[data-pause]').click()
        assert.equal((await step(50)).tick,10)
        await page.locator('[data-start]').click()
        await tap('left');s=await step(15)
        await tap('down');s=await step(10)
        assert.equal(s.transfers,1);assert.equal(s.crew[0].line,0)
        await tap('up');s=await step(55)
        assert.equal(s.recalls,1);assert.equal(s.available,2)
        await tap('right');s=await step(15)
        assert.equal(s.selected,1)
        games.push({...proof,reset:true,paused:true,transfer:true,recall:true})
      }
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
  const result={synthetic:true,offline:true,source:hash(src),runtime:hash(runtime.slice(clock.length+1)),css:hash(css),sample,edge:browser.version(),gestures:legacy?null:hash(gestures),games,shots,rapid,direct,errors}
  if(save&&!draft)await writeFile(new URL('visual.json',dest),JSON.stringify(result,null,2)+'\n')
  console.log(shots.length,'幅',games.length,'局',errors)
}finally{await browser.close()}
