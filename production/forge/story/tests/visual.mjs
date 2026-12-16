// 用现有外壳隔离加载本目录的运行时。只通过外壳键盘和触摸交互，不设置游戏状态。
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {makeDriver} from './replay.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const dir=fileURLToPath(new URL('../evidence/',import.meta.url))
await mkdir(dir,{recursive:true})
const scratch=await mkdtemp(join(dir,'.test-profile-'))
process.env.TMP=process.env.TEMP=process.env.TMPDIR=scratch
const record=process.argv.includes('--record')
const short=process.argv.includes('--first')
const read=file=>readFile(new URL(file,import.meta.url),'utf8')
const source=await read('../index.mjs')
const runtime=await read('../../../../studio/forge/runtime.mjs')
const css=await read('../../../../studio/forge/player.css')
const data=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64')
const hash=b=>createHash('sha256').update(b).digest('hex')
const log={synthetic:true,humanEvidence:false,source:hash(source),shell:hash(runtime),style:hash(css),shots:[],plays:[]}
const errors=[]
const cases=[['ink','sweep','flow'],['alpine','pulse','weight'],['dusk','switch','snap'],['neon','sweep','snap']]
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  log.browser=browser.version()
  for(const mobile of [false,true]){
    const width=mobile?352:960
    const page=await browser.newPage({viewport:{width,height:mobile?500:720},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,offline:true,serviceWorkers:'block'})
    page.setDefaultTimeout(4300)
    page.on('request',r=>{if(!r.url().startsWith('data:'))errors.push('external request')})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,130))})
    await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#162032;color:#fff}'+css+'</style><main></main>')
    await page.evaluate(async({scene,shell})=>{
      const {createScene}=await import(scene)
      const {mountPlayer}=await import(shell)
      window.launch=config=>{
        window.player?.destroy()
        window.player=mountPlayer(document.querySelector('main'),createScene,config)
      }
    },{scene:data(source),shell:data(runtime)})
    const click=async label=>{
      const handle=page.locator(label)
      if(mobile)await handle.tap()
      else await handle.click()
    }
    const snap=()=>page.evaluate(()=>player.snapshot())
    const wait=async predicate=>page.waitForFunction(predicate)
    const button=async key=>{
      const before=await snap()
      if(mobile)await click('[data-key="'+key+'"]')
      else await page.keyboard.press({left:'ArrowLeft',right:'ArrowRight',action:'Space'}[key])
      await page.waitForFunction(({selected,serial})=>{
        const s=player.snapshot()
        return s.serial!==serial||s.selected!==selected
      },before)
      await wait(()=>!player.snapshot().held||player.snapshot().status!=='playing')
    }
    const capture=async label=>{
      await wait(()=>player.snapshot().age>.31&&player.snapshot().settling===0)
      const file=label+'-'+width+'.png'
      const bytes=await page.locator('.zcscreen').screenshot()
      assert.equal(bytes.readUInt32BE(16),width)
      assert.equal(bytes.readUInt32BE(20),width*9/16)
      if(record)await writeFile(join(dir,file),bytes)
      const {status,phase,prompt,context,score,selected,stock}=await snap()
      log.shots.push({file,sha256:hash(bytes),status,phase,prompt,context,score,selected,stock})
    }
    for(const [world,pattern,feel] of cases){
      const config={engine:'story',world,pattern,feel,seed:42,difficulty:pattern==='switch'?'hard':'normal',target:5}
      const driver=makeDriver(config)
      await page.evaluate(c=>launch(c),config)
      await click('[data-start]')
      await wait(()=>player.snapshot().mode==='playing')
      await capture(world)
      if(short)continue
      const choose=async(invert=false)=>{
        const s=await snap()
        const direction=driver(s,1)
        const right=direction.right||(!direction.left&&s.selected===1)
        const dest=Number(invert?!right:right)
        if(dest!==s.selected)await button(dest?'right':'left')
        await button('action')
      }
      if(pattern==='switch'){
        await choose(true)
        assert.equal((await snap()).ending.won,false)
        await capture('wrong')
        await button('action')
        assert.equal((await snap()).status,'lost')
        await click('[data-reset]')
        await wait(()=>player.snapshot().mode==='playing')
        assert.equal((await snap()).score,0)
        assert.equal((await snap()).memory,null)
      }
      if(world==='ink'){
        const initial=await snap()
        await button('action')
        await capture('reply')
        await button('left')
        await button('action')
        const undone=await snap()
        assert.deepEqual(undone.stock,initial.stock)
        assert.equal(undone.revisions,initial.revisions-1)
        assert.equal(undone.phase,'choice')
      }
      for(let round=0;round<config.target;round++){
        assert.equal((await snap()).score,round)
        if(pattern==='pulse'&&round===2){
          const before=await snap()
          await capture('bulk')
          const risky=before.options.findIndex(o=>o.warning)
          assert.ok(risky>=0&&before.options.some(o=>!o.warning))
          if(before.selected!==risky)await button(risky?'right':'left')
          await button('action')
          const warning=await snap()
          assert.equal(warning.ending.won,false)
          assert.deepEqual(warning.committed,before.stock)
          await capture('shortage')
          await button('left')
          await button('action')
          const corrected=await snap()
          assert.equal(corrected.phase,'choice')
          assert.deepEqual(corrected.stock,before.stock)
          assert.equal(corrected.revisions,before.revisions-1)
        }
        await choose()
        assert.equal((await snap()).phase,'reply')
        if(pattern==='pulse'&&round===0)await capture('exchange')
        if(round===config.target-1&&world==='neon')await capture('ending')
        await button('action')
      }
      const {status,score,ending}=await snap()
      assert.equal(status,'won')
      assert.equal(score,config.target)
      log.plays.push({width,config,controls:mobile?'touch':'keyboard',score,status,ending:ending.id})
      console.log(width,world,score,status)
    }
    await page.close()
  }
  assert.deepEqual(errors,[])
  if(record&&!short)await writeFile(join(dir,'visual.json'),JSON.stringify({...log,errors},null,2)+'\n')
  console.log('OK',log.shots.length,'pictures',log.plays.length,'plays')
}finally{
  await browser?.close()
  await rm(scratch,{recursive:true,force:true,maxRetries:3})
}
