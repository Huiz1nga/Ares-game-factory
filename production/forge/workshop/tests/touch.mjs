// Load unmodified local runner bytes via a data URL. Real rAF, synthetic touch.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=new URL('../evidence/',import.meta.url)
await mkdir(dir,{recursive:true})
process.env.TEMP=process.env.TMP=fileURLToPath(dir)
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const [raw,runner,style]=await Promise.all(['../index.mjs','../../../../studio/forge/runtime.mjs','../../../../studio/forge/player.css']
  .map(p=>readFile(new URL(p,import.meta.url),'utf8')))
const data=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64')
const hash=b=>createHash('sha256').update(b).digest('hex')
const result={synthetic:true,human:false,source:hash(raw),runtime:hash(runner),nativeClock:true,errors:[],runs:[]}
const browser=await chromium.launch({executablePath:process.env.GAME_CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless:true,args:['--disable-background-networking','--disable-gpu','--host-resolver-rules=MAP * ~NOTFOUND']})
try{
  const page=await browser.newPage({viewport:{width:352,height:460},deviceScaleFactor:1,isMobile:true,hasTouch:true,offline:true,serviceWorkers:'block'})
  page.on('pageerror',e=>result.errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:'))result.errors.push(r.url())})
  await page.setContent(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline' data:"><style>body{background:#0b151d;margin:0;color:white}${style}</style>
    <div id="screen"></div><script type="module">
    import {createScene} from "${data(raw)}"
    import {mountPlayer} from "${data(runner)}"
    window.begin=config=>{window.player?.destroy()
      window.player=mountPlayer(document.getElementById('screen'),createScene,config)}
    </script>`)
  await page.waitForFunction(()=>window.begin!==undefined,null,{timeout:4500})
  const read=()=>page.evaluate(()=>window.player.snapshot())
  const until=async(fn,n)=>{await page.waitForFunction(fn,n,{timeout:4500})}
  for(const [pattern,feel] of [['pulse','weight'],['switch','snap'],['sweep','flow']]){
    const cfg={engine:'workshop',world:'dusk',pattern,feel,seed:73,target:3,difficulty:'normal'}
    await page.evaluate(config=>begin(config),cfg)
    const buttons=await page.locator('[data-key]').allTextContents()
    const taps=[],scores=[]
    await page.locator('[data-start]').tap()
    const tap=async k=>{await page.locator('[data-key="'+k+'"]').tap();taps.push(k)}
    await until(()=>player.snapshot().mode==='playing')
    for(let turns=0;turns<50;turns++){
      const f=await read()
      if(f.mode!=='playing')break
      const dest=f.order.blocked?(f.raw>=2?3:0):f.goods?2:f.raw>=f.recipe?1:0
      if(dest!==f.selected){
        await tap((dest-f.selected+4)%4===3?'left':'right')
        await until(i=>player.snapshot().selected!==i&&!player.snapshot().move,f.selected)
        continue
      }
      if(f.regrow&&dest===0)await until(()=>!player.snapshot().regrow)
      await tap('action')
      await until(n=>player.snapshot().serial>n,f.serial)
      const next=await read()
      assert.notEqual(next.event,'blocked',next.error)
      if(next.score!==f.score)scores.push(await page.locator('[data-score]').textContent())
      await page.waitForTimeout(65)
    }
    const won=await read()
    assert.equal(won.mode,'won')
    assert.deepEqual(scores,['1 / 3','2 / 3','3 / 3'])
    await page.locator('[data-start]').tap()
    const first=await read()
    assert.equal(first.mode,'playing');assert.equal(first.score,0)
    assert.equal(first.coins,5)
    const trace={cfg,buttons,taps,scores,level:won.level,restart:first.score}
    result.runs.push(trace)
    console.log(pattern,buttons,taps.length,scores,won.level)
  }
  assert.deepEqual(result.errors,[])
  if(process.argv.includes('--record'))await writeFile(new URL('touch.json',dir),JSON.stringify(result,null,2)+'\n')
}finally{await browser.close()}
