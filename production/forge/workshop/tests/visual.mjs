// No server. One blank sandbox page with the local canvas and the public HUD CSS.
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
const raw=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
const css=await readFile(new URL('../../../../studio/forge/player.css',import.meta.url),'utf8')
const data='data:text/javascript;base64,'+Buffer.from(raw).toString('base64')
const hash=b=>createHash('sha256').update(b).digest('hex')
const record=process.argv.includes('--record')
const samples=[
  ['alpine','pulse',0,'',0],
  ['dusk','pulse',0,'made',1],
  ['ink','sweep',1,'expanded',1],
  ['neon','switch',1,'sold',2],
  ['dusk','sweep',2,'expanded',2]
]
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless:true,args:['--disable-background-networking','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND']})
const report={synthetic:true,human:false,source:hash(raw),browser:browser.version(),errors:[],frames:[]}
const write=(name,bytes)=>record&&writeFile(new URL(name,dir),bytes)
const base={engine:'workshop',world:'dusk',pattern:'pulse',feel:'flow',seed:73,target:7,difficulty:'normal'}
try{
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1,serviceWorkers:'block',offline:true})
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:'))report.errors.push(r.url())})
  await page.setContent(`<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' data:"><style>body{margin:0;color:white}${css}</style>
    <div class="zcplay" data-state="playing"><div class="zcscreen">
    <canvas width="960" height="540"></canvas><div class="zchud"><b></b><span></span></div></div></div>
    <script type="module">
    import {createScene} from "${data}"
    const ctx=document.querySelector('canvas').getContext('2d',{alpha:false,willReadFrequently:true})
    const held={},keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Space:'action'}
    addEventListener('keydown',e=>held[keys[e.code]]=true)
    addEventListener('keyup',e=>held[keys[e.code]]=false)
    let scene
    window.start=config=>{scene=createScene(config);return paint()}
    window.run=entries=>{for(const key of entries)scene.step(1/60,key||held);return paint()}
    window.paint=()=>{
      const f=scene.snapshot()
      ctx.save()
      scene.draw(ctx)
      ctx.restore()
      if(JSON.stringify(f)!==JSON.stringify(scene.snapshot()))throw Error('draw mutated state')
      document.querySelector('b').textContent=f.score+' / '+f.target
      document.querySelector('span').textContent=f.hint
      return f
    }
    window.restart=()=>{scene.reset();return paint()}
    </script>`)
  await page.waitForFunction(()=>typeof window.start==='function',null,{timeout:4500})
  const replay=keys=>page.evaluate(rows=>run(rows),keys)
  const init=cfg=>page.evaluate(config=>start(config),cfg)
  const tap=async k=>{
    await page.keyboard.down(k)
    const f=await replay([null])
    await page.keyboard.up(k)
    await replay([null])
    return f
  }
  const initial=await init(base)
  const before=await page.screenshot()
  assert.equal((await tap('Space')).raw,initial.crop)
  const moved=await tap('ArrowRight')
  assert.equal(moved.selected,1)
  assert.equal((await tap('Space')).pending,true)
  assert.equal((await replay(Array(20).fill(null))).goods,1)
  await tap('ArrowRight');await replay(Array(20).fill(null))
  assert.equal((await tap('Space')).score,1)
  assert.deepEqual(await page.evaluate(()=>restart()),initial)
  assert.equal(hash(before),hash(await page.screenshot()))
  report.keyboard='采果、切换途中确认、榨汁、交单、重置画面一致'
  for(const [world,pattern,level,event,serial] of samples){
    const cfg={...base,world,pattern},g=createScene(cfg),drive=makeDriver(cfg)
    const keys=[]
    let match=0,wait=-1
    for(let i=0;i<3600&&event;i++){
      const f=g.snapshot(),input=drive(f,i)
      keys.push(input);g.step(1/60,input)
      const after=g.snapshot()
      if(after.serial!==f.serial&&after.event===event&&++match===serial)wait=event==='expanded'?14:9
      if(wait>=0&&wait--===0)break
    }
    await init(cfg)
    const f=await replay(keys)
    assert.equal(f.event,event)
    assert.equal(f.level,level)
    assert.deepEqual(f,g.snapshot())
    for(const width of [960,352]){
      const height=width*9/16
      await page.setViewportSize({width,height})
      const metrics=await page.evaluate(()=>{
        const rect=document.querySelector('span').getBoundingClientRect()
        return {hintBottom:rect.bottom,scroll:document.documentElement.scrollWidth}
      })
      assert.equal(metrics.scroll,width)
      assert.ok(metrics.hintBottom<height*0.18,JSON.stringify({metrics,width,hint:f.hint}))
      const name=[world,pattern,level,width].join('-')+'.png'
      const pic=await page.screenshot()
      await write(name,pic)
      report.frames.push({name,config:cfg,tick:keys.length,sha256:hash(pic),hint:f.hint,score:f.score,level:f.level,metrics})
      console.log(name,keys.length,f.hint)
    }
  }
  assert.deepEqual(report.errors,[])
  await write('visual.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser.close()}
