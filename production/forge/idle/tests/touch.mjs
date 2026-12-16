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
  const cfg={engine:'idle',world,pattern,feel,difficulty:'normal',seed:73,target:5}
  const driver=makeDriver(cfg)
  await page.evaluate(c=>begin(c),cfg)
  const read=()=>page.evaluate(()=>window.player.snapshot())
  const buttons=await page.locator('[data-key]').allTextContents()
  assert.equal((await read()).time,0)
  const taps=[],scores=[]
  const started=performance.now()
  await page.locator('[data-start]').tap()
  await page.waitForFunction(()=>player.snapshot().mode==='playing')
  let sample
  await page.waitForTimeout(4000)
  sample=await read()
  assert.ok(sample.passive>0&&sample.mined>0&&sample.score===0)
  const powerTrace=[]
  if(pattern==='switch'){
    for(const [key,expected] of [['up',1],['down',-1],['down',0]]){
      await page.locator('[data-key="'+key+'"]').tap()
      await page.waitForFunction(expected=>player.snapshot().power===expected,expected,{timeout:3000})
      const next=await read()
      powerTrace.push({key,power:next.power,mine:next.mineRate,smelt:next.forgeRate})
      await page.waitForTimeout(180)
    }
    assert.ok(powerTrace[0].mine>powerTrace[2].mine&&powerTrace[1].smelt>powerTrace[2].smelt)
  }
  for(let n=0;n<850;n++){
    const state=await read()
    if(state.mode!=='playing')break
    const k=Object.entries(driver(state,Math.round(60*state.time))).find(([key,on])=>on)?.[0]
    if(!k){await page.waitForTimeout(90);continue}
    await page.locator('[data-key="'+k+'"]').tap()
    taps.push(k)
    await page.waitForFunction(([i,n])=>{
      const s=player.snapshot()
      return s.selected!==i||s.serial>n||s.mode==='lost'
    },[state.selected,state.serial],{timeout:3000})
    const f=await read()
    if(f.score!==state.score)scores.push({score:await page.locator('[data-score]').textContent(),seconds:f.time})
    await page.waitForTimeout(k==='action'&&state.selected===0&&pattern==='pulse'?275:350)
  }
  const elapsed=(performance.now()-started)/1000, end=await read()
  assert.equal(end.mode,'won')
  assert.deepEqual(scores.map(a=>a.score),['1 / 5','2 / 5','3 / 5','4 / 5','5 / 5'])
  assert.ok(end.time<=60,'超过60秒 '+end.time)
  await page.locator('[data-start]').tap()
  const fresh=await read()
  assert.equal(fresh.mode,'playing');assert.equal(fresh.score,0)
  assert.equal(fresh.coins,5);assert.equal(fresh.crystals,0)
  await page.close()
  const {quarry,furnace,bursts,sold,highest,consumed,passive}=end
  console.log(pattern,taps.length,elapsed.toFixed(2)+'s',{quarry,furnace,bursts,sold,highest})
  return {cfg,buttons,taps,powerTrace,scores,wallSeconds:elapsed,gameSeconds:end.time,quarry,furnace,bursts,sold,highest,consumed,passive,
    idleFirst:{time:sample.time,score:sample.score,coins:sample.coins,mined:sample.mined},mode:end.mode,reset:fresh.score}
}
try{
  result.runs=await Promise.all([play('pulse','alpine','flow'),play('switch','dusk','weight'),play('sweep','ink','snap')])
  assert.deepEqual(result.errors,[])
  if(process.argv.includes('--record'))await writeFile(new URL('touch.json',dir),JSON.stringify(result,null,2)+'\n')
}finally{await browser.close()}


