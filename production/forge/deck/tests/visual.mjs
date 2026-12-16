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
const config={engine:'deck',seed:73,world:'alpine',feel:'flow',pattern:'pulse',difficulty:'normal',target:5}
const shots=[
  ['alpine','pulse','opening',f=>f.time===0],
  ['ink','pulse','chain',f=>f.chain===2&&f.age>.42],
  ['dusk','switch','draft',f=>f.phase==='draft'&&f.age>.42],
  ['neon','switch','deck',f=>f.swaps>0&&f.age>.42&&f.event==='swap'],
  ['dusk','sweep','refund',f=>f.last?.refund&&f.age>.42]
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
  const charged=await tap('Space')
  assert.equal(charged.energy,first.energy+2)
  assert.equal(charged.plays,1)
  await tap('ArrowRight')
  assert.ok((await tap('Space')).pending)
  assert.equal((await run(Array(20).fill(null))).plays,2)
  assert.deepEqual(await page.evaluate(()=>restart()),first)
  assert.equal(hash(img),hash(await page.screenshot()))
  report.keyboard='按键出牌，切换缓冲确认，重置首帧像素一致'
  for(const [world,pattern,name,predicate] of shots){
    const cfg={...config,world,pattern}
    const driver=makeDriver(cfg), scene=createScene(cfg), inputs=[]
    let f=scene.snapshot()
    for(let i=0;!predicate(f)&&f.status==='playing'&&i<2500;i++){
      const key=driver(f,i);scene.step(1/60,key);inputs.push(key);f=scene.snapshot()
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
      report.frames.push({file,hash:hash(bytes),config:cfg,tick:inputs.length,rect,phase:f.phase,hint:f.hint})
      console.log(file,inputs.length,f.hint)
    }
  }
  assert.deepEqual(report.errors,[])
  await out('visual.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
