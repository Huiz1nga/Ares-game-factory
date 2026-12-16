// Offline browser, public runtime and native frame clock. No scene or clock injection.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {makeDriver} from './replay.mjs'
const dir=new URL('../evidence/',import.meta.url)
await mkdir(dir,{recursive:true})
process.env.TEMP=process.env.TMP=fileURLToPath(dir)
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const [raw,runner,style]=await Promise.all(['../index.mjs','../../../../studio/forge/runtime.mjs','../../../../studio/forge/player.css']
  .map(p=>readFile(new URL(p,import.meta.url),'utf8')))
const data=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64')
const hash=b=>createHash('sha256').update(b).digest('hex')
const result={synthetic:true,human:false,source:hash(raw),runtime:hash(runner),clock:'native',errors:[],runs:[]}
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless:true,args:['--disable-background-networking','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND']})
async function play(pattern,world,feel){
  const page=await browser.newPage({viewport:{width:352,height:460},deviceScaleFactor:1,isMobile:true,hasTouch:true,offline:true,serviceWorkers:'block'})
  page.on('pageerror',e=>result.errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:'))result.errors.push(r.url())})
  await page.setContent(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' data:"><style>body{background:#0b151d;margin:0;color:white}${style}</style>
    <div id="screen"></div><script type="module">
    import {createScene} from "${data(raw)}"
    import {mountPlayer} from "${data(runner)}"
    window.begin=config=>{window.player=mountPlayer(document.getElementById('screen'),createScene,config)}
    </script>`)
  await page.waitForFunction(()=>typeof window.begin==='function',null,{timeout:5500})
  const cfg={engine:'settle',world,pattern,feel,difficulty:'normal',seed:73,target:5}
  const driver=makeDriver(cfg)
  await page.evaluate(c=>begin(c),cfg)
  const read=()=>page.evaluate(()=>window.player.snapshot())
  const buttons=await page.locator('[data-key]').allTextContents()
  assert.equal((await read()).time,0)
  const taps=[],scores=[]
  let previewFrame
  const started=performance.now()
  await page.locator('[data-start]').tap()
  await page.waitForFunction(()=>player.snapshot().mode==='playing')
  for(let n=0;n<80;n++){
    const f=await read()
    if(f.mode==='won'||f.mode==='lost')break
    await page.waitForTimeout(f.phase==='choose'?520:360)
    const current=await read()
    if(current.status!=='playing')break
    const k=Object.entries(driver(current,Math.round(60*current.time))).find(([key,on])=>on)?.[0]
    assert.ok(k,JSON.stringify([pattern,current.time,current.age,current.mode]))
    await page.locator('[data-key="'+k+'"]').tap()
    taps.push(k)
    await page.waitForFunction(([i,n])=>{
      const s=player.snapshot()
      return s.cursor!==i||s.serial>n||s.mode==='lost'
    },[current.cursor,current.serial],{timeout:3000})
    const after=await read()
    if(!previewFrame&&after.phase==='choose'&&after.preview?.delta>0){
      await page.waitForTimeout(120)
      const name=pattern+'-touch.png',bytes=await page.screenshot()
      previewFrame={name,sha256:hash(bytes),hint:after.hint,kind:after.preview.kind}
      if(process.argv.includes('--record'))await writeFile(new URL(name,dir),bytes)
    }
    if(after.score!==f.score)scores.push({score:await page.locator('[data-score]').textContent(),seconds:after.time})
  }
  const elapsed=(performance.now()-started)/1000, end=await read()
  assert.equal(end.mode,'won')
  assert.ok(previewFrame)
  assert.equal(scores.at(-1).score,'5 / 5')
  assert.ok(end.time<=60,'超过60秒 '+end.time)
  await page.locator('[data-start]').tap()
  const fresh=await read()
  assert.equal(fresh.mode,'playing');assert.equal(fresh.score,0)
  assert.equal(fresh.placed,0)
  await page.close()
  console.log(pattern,taps.length,elapsed.toFixed(2)+'s',end.placed,end.population)
  return {cfg,buttons,taps,scores,previewFrame,wallSeconds:elapsed,gameSeconds:end.time,placed:end.placed,
    population:end.population,output:end.output,streets:end.streets,mode:end.mode,reset:fresh.score}
}
try{
  result.runs=await Promise.all([play('pulse','alpine','flow'),play('switch','dusk','weight'),play('sweep','ink','snap')])
  assert.deepEqual(result.errors,[])
  if(process.argv.includes('--record'))await writeFile(new URL('touch.json',dir),JSON.stringify(result,null,2)+'\n')
}finally{await browser.close()}


