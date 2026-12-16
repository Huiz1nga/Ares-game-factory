import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

const dir=new URL('../evidence/',import.meta.url)
await mkdir(dir,{recursive:true})
process.env.TMP=process.env.TEMP=fileURLToPath(dir)
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const src=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
const css=await readFile(new URL('../../../../studio/forge/player.css',import.meta.url),'utf8')
const inline='data:text/javascript;base64,'+Buffer.from(src).toString('base64')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const out=(file,bytes)=>process.argv.includes('--record')&&writeFile(new URL(file,dir),bytes)
const config={engine:'idle',seed:73,world:'alpine',feel:'flow',pattern:'sweep',difficulty:'normal',target:7}
const shots=[
  ['alpine','sweep','opening',f=>f.time===0],
  ['alpine','sweep','waiting',f=>f.time>11.999],
  ['alpine','sweep','grown',f=>f.score===6&&f.double&&f.age>1.2],
  ['ink','switch','cargo',f=>f.score>0&&f.cargo.some(c=>c.type==='crystal'&&c.progress>.28&&c.progress<.7)],
  ['dusk','sweep','town',f=>f.score===6&&f.double&&f.age>.9],
  ['neon','pulse','burst',f=>f.boost>=4&&f.score>=2&&f.cargo.length>=2],
  ['alpine','switch','sale',f=>f.event==='sell'&&f.age>.19]
]
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND']})
const report={synthetic:true,human:false,source:hash(src),browser:browser.version(),errors:[],frames:[]}
try {
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1,serviceWorkers:'block',offline:true})
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:'))report.errors.push(r.url())})
  await page.setContent(`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline'"><style>body{margin:0;color:white}${css}</style>
    <div class="zcplay" data-state="playing"><div class="zcscreen"><canvas width="960" height="540"></canvas>
      <div class="zchud"><b></b><span></span></div></div></div><script type="module">
    import {createScene} from "${inline}"
    const ctx=document.querySelector('canvas').getContext('2d',{alpha:false,willReadFrequently:true})
    const held={},keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'action'}
    addEventListener('keydown',e=>held[keys[e.code]]=true)
    addEventListener('keyup',e=>held[keys[e.code]]=false)
    let scene
    window.start=config=>{scene=createScene(config);return renderScene()}
    window.run=rows=>{for(const k of rows)scene.step(1/60,k||held);return renderScene()}
    window.restart=()=>{scene.reset();return renderScene()}
    function renderScene(){
      const f=scene.snapshot()
      const state=ctx.getTransform()
      scene.draw(ctx)
      if(JSON.stringify(scene.snapshot())!==JSON.stringify(f))throw Error('draw changed snapshot')
      if(!state.isIdentity||!ctx.getTransform().isIdentity)throw Error('unbalanced context')
      document.querySelector('b').textContent=f.score+' / '+f.target
      document.querySelector('span').textContent=f.hint
      return f
    }
    </script>`)
  await page.waitForFunction(()=>typeof window.start==='function',null,{timeout:5000})
  const init=cfg=>page.evaluate(c=>start(c),cfg)
  const run=rows=>page.evaluate(q=>run(q),rows)
  const tap=async k=>{
    await page.keyboard.down(k);await run([null])
    await page.keyboard.up(k);return run([null])
  }
  const first=await init(config)
  const img=await page.screenshot()
  const bought=await tap('Space')
  assert.equal(bought.quarry,1);assert.equal(bought.coins,2)
  await tap('ArrowRight')
  assert.ok((await tap('Space')).pending)
  assert.equal((await run(Array(20).fill(null))).event,'blocked')
  const waited=await run(Array(420).fill(null))
  assert.ok(waited.passive>0&&waited.crystals>0&&waited.score===0)
  assert.equal((await tap('Space')).furnace,1)
  assert.deepEqual(await page.evaluate(()=>restart()),first)
  assert.equal(hash(img),hash(await page.screenshot()))
  report.keyboard='升矿、切换途中确认、拒绝透支、闲置后升炉，重置像素一致'
  for(const [world,pattern,name,predicate] of shots){
    const cfg={...config,world,pattern}
    const driver=makeDriver(cfg), scene=createScene(cfg), inputs=[]
    let f=scene.snapshot()
    for(let i=0;!predicate(f)&&f.status==='playing'&&i<5100;i++){
      const key=name==='waiting'?{}:driver(f,i);scene.step(1/60,key);inputs.push(key);f=scene.snapshot()
    }
    assert.ok(predicate(f),name)
    await init(cfg)
    assert.deepEqual(await run(inputs),f)
    for(const width of [960,352]){
      const height=width*9/16
      await page.setViewportSize({width,height})
      const rect=await page.evaluate(()=>({hintBottom:document.querySelector('span').getBoundingClientRect().bottom,
        scoreBottom:document.querySelector('b').getBoundingClientRect().bottom,scroll:document.documentElement.scrollWidth}))
      assert.equal(rect.scroll,width)
      assert.ok(Math.max(rect.hintBottom,rect.scoreBottom)<=height*94/540+1,JSON.stringify(rect))
      const file=world+'-'+name+'-'+width+'.png',bytes=await page.screenshot()
      await out(file,bytes)
      report.frames.push({file,hash:hash(bytes),config:cfg,tick:inputs.length,rect,score:f.score,coins:f.coins,passive:f.passive,ore:f.ore,crystals:f.crystals,cargo:f.cargo,hint:f.hint})
      console.log(file,inputs.length,f.hint)
    }
  }
  assert.deepEqual(report.errors,[])
  await out('visual.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}


