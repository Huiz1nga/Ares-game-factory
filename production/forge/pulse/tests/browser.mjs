// 断网浏览器。只加载此目录自有模块。模拟外壳按键与触控，浏览器证据不等于实机认可。
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const update=process.argv.includes('--record')
const root=new URL('./evidence/',import.meta.url)
const digest=b=>createHash('sha256').update(b).digest('hex')
const source=(await readFile(new URL('../index.mjs',import.meta.url),'utf8')).replaceAll('\r\n','\n')
const replay=(await readFile(new URL('replay.mjs',import.meta.url),'utf8')).replaceAll('\r\n','\n')
const base={engine:'pulse',world:'neon',pattern:'switch',feel:'flow',difficulty:'normal',seed:73,target:3}
const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'msedge',args:['--disable-background-networking','--mute-audio']})
const report={source:digest(source),driver:digest(replay),engine:browser.version(),synthetic:true,frames:[],runs:[],issues:[]}
if (update) await mkdir(root,{recursive:true})
async function setup(width){
  const h=width*9/16
  const p=await browser.newPage({offline:true,serviceWorkers:'block',hasTouch:width===352,viewport:{width,height:h+60}})
  p.on('pageerror',e=>report.issues.push(e.message))
  p.on('request',r=>report.issues.push(r.url()))
  await p.setContent('<style>body{margin:0;background:#0c1024}canvas{display:block;width:100%}button{width:25%;height:56px;touch-action:none}</style><canvas width="960" height="540"></canvas><button id="left">左</button><button id="right">右</button><button id="action">击拍</button><button id="sound">声音</button>')
  // 打包后整个模块只能通过 createScene 入口调用。
  await p.addScriptTag({content:'globalThis.factory=(()=>{'+source.replace('export function createScene','function createScene')+'\nreturn createScene})()'})
  await p.addScriptTag({content:replay.replace('export function makeDriver','function makeDriver')})
  await p.evaluate(()=>{
    const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    let scene,down={},taps={},ac,analyser,armed=false
    const keyMap={Space:'action',ArrowLeft:'left',ArrowRight:'right'}
    const push=k=>{down[k]=true;taps[k]=true}
    const lift=k=>{down[k]=false}
    addEventListener('keydown',e=>{if(keyMap[e.code]){e.preventDefault();if(!e.repeat)push(keyMap[e.code])}})
    addEventListener('keyup',e=>lift(keyMap[e.code]))
    for(const k of Object.values(keyMap)){
      const b=document.getElementById(k)
      b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);push(k)}
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>lift(k)
    }
    function render(){
      const before=scene.snapshot()
      scene.draw(ctx)
      if(JSON.stringify(before)!==JSON.stringify(scene.snapshot()))throw Error('绘制改变逻辑')
      return before
    }
    window.begin=cfg=>{
      scene?.dispose();down={};taps={}
      scene=factory(cfg)
      return render()
    }
    window.steps=n=>{
      while(n-->0){scene.step(1/60,{...down,...taps});taps={}}
      return render()
    }
    window.restart=()=>{scene.reset();return render()}
    window.frame=()=>canvas.toDataURL()
    document.querySelector('#sound').onclick=async()=>{
      ac??=new AudioContext()
      await ac.resume()
      // 只在验收页把首个总线副接到分析器，不接系统录音或麦克风。
      if(!analyser){
        analyser=ac.createAnalyser();analyser.fftSize=2048
        const make=ac.createGain.bind(ac)
        ac.createGain=()=>{
          const g=make(), connect=g.connect.bind(g)
          g.connect=dest=>{if(dest===ac.destination)connect(analyser);return connect(dest)}
          return g
        }
      }
      armed=scene.audio(ac,true)
    }
    window.musicReady=()=>armed
    window.perform=async cfg=>{
      const play=makeDriver(cfg), samples=new Float32Array(analyser.fftSize)
      let s=scene.snapshot(), frames=0, peak=0, power=0, voiced=0
      const start=ac.currentTime
      while(s.status==='playing'&&ac.currentTime-start<25) {
        await new Promise(r=>requestAnimationFrame(r))
        const until=Math.floor((ac.currentTime-start)*60)
        while(s.tick<until&&s.status==='playing'){
          scene.step(1/60,play(s,s.tick));s=scene.snapshot()
        }
        render()
        analyser.getFloatTimeDomainData(samples)
        let m=0
        for(const v of samples){m=Math.max(m,Math.abs(v));power+=v*v}
        if(m>.0001)voiced++
        peak=Math.max(peak,m);frames++
      }
      const duration=ac.currentTime-start
      scene.audio(ac,false);scene.dispose()
      await new Promise(r=>setTimeout(r,145))
      analyser.getFloatTimeDomainData(samples)
      const after=Math.max(...samples.map(Math.abs))
      return {s,frames,voiced,duration,peak,rms:Math.sqrt(power/(frames*samples.length)),after}
    }
    window.finish=async()=>{scene?.dispose();await ac?.close()}
  })
  return p
}
async function capture(p,name,cfg,width,s){
  const bytes=await p.locator('canvas').screenshot({animations:'disabled'})
  assert.equal(bytes.readUInt32BE(16),width)
  assert.equal(bytes.readUInt32BE(20),width*9/16)
  const entry={name,config:cfg,width,tick:s.tick,hits:s.hits,combo:s.combo,lives:s.lives,last:s.last,holding:s.holding,sha256:digest(bytes)}
  assert.ok(!report.frames.some(f=>f.name===name),'重复证据名 '+name)
  report.frames.push(entry)
  if(update)await writeFile(new URL(name+'.png',root),bytes)
}
const map={left:'ArrowLeft',right:'ArrowRight',action:'Space'}
async function inputReplay(p,cfg,width){
  const g=createScene(cfg), driver=makeDriver(cfg)
  const init=await p.evaluate(c=>begin(c),cfg)
  const initial=await p.evaluate(()=>frame())
  assert.deepEqual(init,g.snapshot())
  const mobile=width===352, client=mobile?await p.context().newCDPSession(p):null
  const id=cfg.world+'-'+cfg.pattern+'-'+width
  let last=0,s=g.snapshot(),held=null,changes=0
  async function send(key,pressed){
    if(!mobile)return p.keyboard[pressed?'down':'up'](map[key])
    const x=({left:.125,right:.375,action:.625})[key]*width,y=width*9/16+24
    return client.send('Input.dispatchTouchEvent',{type:pressed?'touchStart':'touchEnd',touchPoints:pressed?[{x,y,id:1}]:[]})
  }
  async function flush(){
    const next=await p.evaluate(n=>steps(n),s.tick-last)
    assert.deepEqual(next,s)
    last=s.tick
  }
  await capture(p,id+'-start',cfg,width,s)
  while(s.status==='playing'&&s.tick<1900) {
    const keys=driver(s,s.tick), key=Object.keys(map).find(k=>keys[k])||null
    if(held!==key){
      if(s.tick!==last)await flush()
      if(held)await send(held,false)
      if(key)await send(key,true)
      held=key;changes++
    }
    g.step(1/60,keys);s=g.snapshot()
    const label=s.tick===123?'approach':s.tick===141?'ready':s.tick===155&&s.holding?'hold':
      s.tick===196&&s.holding?'release':s.hits===2&&s.tick===s.lastTick+5?(s.holding?'next-hold':'burst'):null
    if(label){
      await flush()
      await capture(p,id+'-'+label,cfg,width,s)
    }
  }
  await flush()
  if(held)await send(held,false)
  assert.equal(s.status,'won')
  assert.deepEqual(await p.evaluate(()=>restart()),init)
  assert.equal(digest(await p.evaluate(()=>frame())),digest(initial))
  const failed=await p.evaluate(()=>steps(1200))
  assert.equal(failed.status,'lost')
  report.runs.push({config:cfg,mode:mobile?'touch':'keyboard',sound:false,changes,winTick:s.tick,misses:s.misses,idleLostTick:failed.tick,resetPixels:true})
  await client?.detach()
}
const sets=[base,{...base,world:'dusk',pattern:'pulse'},{...base,world:'alpine',pattern:'sweep'},{...base,world:'ink'}]
try {
  for(const w of [960,352]){
    const p=await setup(w)
    for (const cfg of sets) await inputReplay(p,cfg,w)
    await p.evaluate(()=>finish());await p.close()
  }
  if(!process.argv.includes('--silent-only')){
    // 分开浏览器上下文。只开启页面合成，浏览器输出静音。
    for(const cfg of sets.slice(0,3)){
      const p=await setup(960)
      await p.evaluate(c=>begin(c),cfg)
      await p.locator('#sound').click()
      await p.waitForFunction(()=>musicReady(),null,{timeout:4000})
      const result=await p.evaluate(c=>perform(c),cfg)
      const {s,...meter}=result
      const peer=report.runs.find(r=>r.config.world===cfg.world)
      assert.equal(s.status,'won');assert.equal(s.tick,peer.winTick)
      assert.ok(meter.voiced>10 && meter.peak>.005 && meter.peak<1 && meter.rms>.0001 && meter.after<.0001,JSON.stringify(meter))
      report.runs.push({config:cfg,mode:'public-snapshot-driver',sound:true,winTick:s.tick,misses:s.misses,...meter})
      await p.evaluate(()=>finish());await p.close()
    }
  }
  assert.deepEqual(report.issues,[])
  if(update)for(const f of report.frames)assert.equal(digest(await readFile(new URL(f.name+'.png',root))),f.sha256)
  if(update && !process.argv.includes('--silent-only'))await writeFile(new URL('browser.json',root),JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify({frames:report.frames.length,silent:report.runs.filter(r=>!r.sound).length,
    audio:report.runs.filter(r=>r.sound),issues:report.issues}))
} finally {await browser.close()}
