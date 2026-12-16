// 离线装载现有运行壳。检查原场景绘制一致性与键盘重来，不依赖站点、端口或已有浏览器。
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {normal,load,play,engines,patterns} from './compare.mjs'
import {goalsFor} from '../index.mjs'
import {makeDriver} from './replay.mjs'

const workspace=new URL('../../../.local/goals/',import.meta.url)
await mkdir(workspace,{recursive:true})
const tmp=await mkdtemp(fileURLToPath(new URL('edge-',workspace)))
const moduleURL=async relative=>'data:text/javascript;base64,'+
  (await readFile(new URL(relative,import.meta.url))).toString('base64')
let browser
try{
  for(const k of ['TEMP','TMP','TMPDIR'])process.env[k]=tmp
  const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
  browser=await chromium.launch({headless:true,channel:'msedge',args:['--disable-background-networking','--disable-sync','--disable-accelerated-2d-canvas','--disable-gpu']})
  const page=await browser.newPage({offline:true,serviceWorkers:'block',reducedMotion:'reduce',viewport:{width:960,height:750}})
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const goals=await moduleURL('../index.mjs')
  const sceneURL=e=>moduleURL('../../forge/'+e+'/index.mjs')
  const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  let count=0,storyRuns
  for(const engine of engines){
    const scene=await sceneURL(engine)
    const {createScene}=await load(engine)
    for(const pattern of patterns){
      const c={...normal,engine,pattern}
      if(!goalsFor(c))continue
      const {runs}=play(createScene,c,makeDriver(c),{capture:true})
      if(engine==='story')storyRuns=runs
      const result=await page.evaluate(async({c,scene,goals,runs})=>{
        const {createScene}=await import(scene),{wrapGoal}=await import(goals)
        const games=[createScene(c),wrapGoal(createScene)({...c,challenge:'decision'})]
        const views=games.map(()=>{
          const canvas=document.createElement('canvas')
          canvas.width=960;canvas.height=540
          return canvas.getContext('2d',{willReadFrequently:true,alpha:false})
        })
        const equal=()=>{
          const [a,b]=games.map((g,i)=>{g.draw(views[i]);return views[i].getImageData(0,0,960,540).data})
          let mismatch=0,peak=0
          for(let i=0;i<a.length;i++)if(a[i]!==b[i]){mismatch++;peak=Math.max(peak,Math.abs(a[i]-b[i]))}
          return mismatch?{mismatch,peak}:true
        }
        const same=[equal()]
        for(const [index,[mask,n]] of runs.entries()){
          const input={left:!!(mask&1),right:!!(mask&2),up:!!(mask&4),down:!!(mask&8),action:!!(mask&16)}
          for(let i=0;i<n;i++)for(const g of games)g.step(1/60,input)
          if(index===Math.floor(runs.length/2))same.push(equal())
        }
        same.push(equal())
        return {same,status:games.map(g=>g.snapshot().status)}
      },{c,scene,goals,runs})
      assert.deepEqual(result,{same:[true,true,true],status:['won','won']},engine+'.'+pattern)
      count+=result.same.length
    }
  }
  console.log('Edge',browser.version(),'原局与进阶绘制相同',count,'帧对')
  assert.equal(count,33)
  const shell=await moduleURL('../../../studio/forge/runtime.mjs'),scene=await sceneURL('story')
  const css=await readFile(new URL('../../../studio/forge/player.css',import.meta.url),'utf8')
  const time=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(time)})
  await page.clock.pauseAt(new Date(time+1024))
  await page.setContent('<style>body{margin:0}'+css+'</style><main></main>')
  const config={...normal,engine:'story',pattern:'sweep',challenge:'decision'}
  await page.evaluate(async({goals,shell,scene,config})=>{
    const {createScene}=await import(scene),{wrapGoal}=await import(goals),{mountPlayer}=await import(shell)
    window.game=mountPlayer(document.querySelector('main'),wrapGoal(createScene),config)
  },{goals,shell,scene,config})
  const read=()=>page.evaluate(()=>window.game.snapshot())
  const start=async()=>{await page.locator('[data-start]').focus();await page.keyboard.press('Enter')}
  await start()
  let ms=0
  for(let i=1;i<=10;i++){
    await page.keyboard.press('Space')
    const next=Math.ceil(i*32*1000/60/16)*16
    await page.clock.runFor(next-ms);ms=next
  }
  const missed=await read()
  assert.equal(missed.mode,'lost')
  assert.equal(missed.goal.baseStatus,'won')
  assert.equal(missed.score,5)
  assert.match(missed.hint,/请重试/)
  console.log('同伴未交接',missed.score,missed.mode,missed.hint)
  await start()
  const fresh=await read()
  assert.equal(fresh.mode,'playing')
  assert.equal(fresh.score,0)
  assert.equal(fresh.goal.complete,false)
  ms=0
  let ticks=0
  for(const [mask,n] of storyRuns){
    const held=keys.filter((k,i)=>mask&(1<<i))
    for(const k of held)await page.keyboard.down(k)
    ticks+=n
    const next=Math.ceil(ticks*1000/60/16)*16
    await page.clock.runFor(next-ms);ms=next
    for(const k of held)await page.keyboard.up(k)
  }
  const win=await read()
  assert.equal(win.mode,'won')
  assert.equal(win.score,5)
  assert.equal(win.goal.complete,true)
  assert.deepEqual(errors,[])
  console.log('原壳按键重来',win.score,win.mode,win.goal.progress)
}finally{
  await browser?.close()
  await rm(tmp,{recursive:true,force:true})
}
