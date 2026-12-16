// 真实时钟的本机 Edge 演练，直接按共用外壳按钮。没有覆写游戏循环或帧率。
import {isolated,read,dir,data,runtime,hash,record} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const shell=await read('../../../../studio/forge/runtime.mjs')
const css=await read('../../../../studio/forge/player.css')
const report=await isolated(async open=>{
  const plays=[]
  const cases=[
    [960,'dusk','switch','flow'],[352,'alpine','sweep','weight'],[352,'neon','pulse','snap']
  ]
  for(const [width,world,pattern,feel] of cases){
    const page=await open(width),mobile=width===352
    const config={engine:'duel',world,pattern,feel,difficulty:'normal',target:5,seed:42}
    await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#162032;color:white}'+css+'</style><main></main>')
    await page.evaluate(async({module,player,c})=>{
      const {createScene}=await import(module)
      const {mountPlayer}=await import(player)
      window.game=mountPlayer(document.querySelector('main'),createScene,c)
    },{module:data(runtime),player:data(shell),c:config})
    const snap=()=>page.evaluate(()=>game.snapshot())
    const begin=async key=>{
      const el=page.locator(key)
      if(mobile)await el.tap()
      else await el.click()
    }
    assert.equal((await snap()).mode,'ready')
    assert.equal((await snap()).tick,0)
    const started=performance.now()
    await begin('[data-start]')
    const log=[]
    // 观察到提示后至少反应 14 步，再按左右键。回弹留出真实按键延迟。
    let last='',shot
    while(performance.now()-started<60000){
      const s=await snap()
      if(s.status!=='playing')break
      if(!shot&&s.phase==='cue'&&s.tick>3){
        const bytes=await page.locator('.zcscreen').screenshot()
        const file='live-'+pattern+'-'+width+'.png'
        if(record)await writeFile(join(dir,file),bytes)
        shot={file,sha256:hash(bytes)}
      }
      const token=[s.round,s.phase,s.charge,s.lane].join('-')
      let direction=0,key=''
      if(s.phase==='cue'&&s.phaseTick>=14&&!s.airborne)direction=Math.sign(s.goal-s.lane)
      if(s.phase==='flight'&&s.phaseTick>=14&&s.requiredAim!==s.aim)direction=s.requiredAim
      if(direction)key=direction===1?'right':'left'
      if(s.canReturn&&s.ticksToBeat<=4)key='action'
      if(key&&token!==last){
        last=token
        if(mobile)await begin('[data-key="'+key+'"]')
        else await page.keyboard.press({left:'ArrowLeft',right:'ArrowRight',action:'Space'}[key])
        log.push([s.tick,key,s.phase,s.score])
      }
      await page.waitForTimeout(37)
    }
    const wallSeconds=(performance.now()-started)/1000
    const final=await snap()
    console.log(width,pattern,final.status,final.score,final.reason,wallSeconds.toFixed(2)+'s',final.time+' game seconds',final.misses,'misses')
    assert.equal(final.status,'won',JSON.stringify(log))
    assert.equal(final.score,5)
    assert.ok(wallSeconds<60)
    await begin('[data-reset]')
    const again=await snap()
    assert.equal(again.score,0)
    assert.equal(again.hp,again.maxHp)
    assert.equal(again.mode,'playing')
    plays.push({config,width,control:mobile?'touch':'keyboard',wallSeconds,log,final,shot,restarted:true})
    await page.close()
  }
  return {plays,shell:hash(shell),css:hash(css)}
})
if(record)await writeFile(join(dir,'live.json'),JSON.stringify(report,null,2)+'\n')
