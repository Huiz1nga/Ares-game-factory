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
const config={engine:'settle',seed:73,world:'alpine',feel:'flow',pattern:'sweep',difficulty:'normal',target:7}
const shots=[
  ['alpine','sweep','opening',f=>f.time===0],
  ['dusk','sweep','preview',f=>f.score>=3&&f.preview?.delta>=1&&f.age>.15],
  ['ink','pulse','street',f=>f.score>=4&&f.phase==='map'&&f.age>.17],
  ['neon','switch','network',f=>f.output>=5&&f.phase==='map'&&f.age>.17],
  ['alpine','sweep','town',f=>f.score>=5&&f.phase==='map'&&f.age>.17],
  ['ink','pulse','pond',f=>f.score===3&&f.phase==='map',[ [5,'tree'],[6,'home'],[7,'home'],[2,'pond'] ]],
  ['dusk','switch','islands',f=>f.output===0&&f.networks.length===2,[ [5,'power'],[7,'mine'],[8,'mill'] ]],
  ['neon','switch','cut',f=>f.preview?.delta===-2,[ [5,'power'],[7,'mine'],[8,'mill'],[6,'mill'],[6,'remove',true] ]]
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
  assert.equal((await tap('Space')).phase,'choose')
  assert.equal((await tap('Space')).tiles[7],'water')
  await tap('ArrowRight')
  assert.ok((await tap('Space')).pending)
  assert.equal((await run(Array(20).fill(null))).cursor,8)
  assert.equal((await tap('ArrowDown')).preview.delta,1)
  assert.equal((await tap('Space')).score,1)
  assert.equal((await tap('Space')).phase,'choose')
  assert.equal((await tap('ArrowLeft')).phase,'map')
  assert.deepEqual(await page.evaluate(()=>restart()),first)
  assert.equal(hash(img),hash(await page.screenshot()))
  report.keyboard='键盘建水塔，切换缓冲确认，住宅入住，取消改建，重置首帧像素一致'
  for(const [world,pattern,name,predicate,plans] of shots){
    const cfg={...config,world,pattern}
    const driver=makeDriver(cfg), scene=createScene(cfg), inputs=[]
    let f=scene.snapshot()
    if(plans){
      const tap=k=>{
        for(let n=0;n<23;n++){
          const key=n===0?{[k]:true}:{}
          inputs.push(key);scene.step(1/60,key)
        }
        f=scene.snapshot()
      }
      for(const [tile,kind,preview] of plans){
        const dx=tile%f.cols-f.cursor%f.cols,dy=Math.floor(tile/f.cols)-Math.floor(f.cursor/f.cols)
        for(let i=0;i<Math.abs(dx);i++)tap(dx<0?'left':'right')
        for(let i=0;i<Math.abs(dy);i++)tap(dy<0?'up':'down')
        tap('action')
        for(let i=0;i<4&&f.preview?.kind!==kind;i++)tap('down')
        assert.equal(f.preview?.kind,kind)
        if(!preview)tap('action')
      }
    }else for(let i=0;!predicate(f)&&f.status==='playing'&&i<2500;i++){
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
      report.frames.push({file,hash:hash(bytes),config:cfg,tick:inputs.length,rect,phase:f.phase,hint:f.hint,population:f.population,score:f.score,preview:f.preview,links:f.links})
      console.log(file,inputs.length,f.hint)
    }
  }
  assert.deepEqual(report.errors,[])
  await out('visual.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}


