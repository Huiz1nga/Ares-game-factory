// 真实时钟，独立离线页面挂载共用外壳。只发送桌面键盘及浏览器多点触控事件。
import {isolated,read,dir,data,runtime,hash,record} from './browser.mjs'
import {makeDriver} from './replay.mjs'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const shell=await read('../../../../studio/forge/runtime.mjs')
const css=await read('../../../../studio/forge/player.css')
const cases=[[960,'ink','sweep','flow'],[352,'alpine','switch','weight'],[352,'neon','pulse','snap']]
const report=await isolated(async open=>{
  const plays=[]
  for(const [width,world,pattern,feel] of cases){
    const page=await open(width),mobile=width===352
    const config={engine:'quest',world,pattern,feel,seed:42,difficulty:'normal',target:5}
    const drive=makeDriver(config)
    await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#141728;color:white}'+css+'</style><main></main>')
    await page.evaluate(async({source,player,c})=>{
      const {createScene}=await import(source)
      const {mountPlayer}=await import(player)
      window.game=mountPlayer(document.querySelector('main'),createScene,c)
    },{source:data(runtime),player:data(shell),c:config})
    const snap=()=>page.evaluate(()=>game.snapshot())
    const click=sel=>mobile?page.locator(sel).tap():page.locator(sel).click()
    const labels=await page.locator('.zcpad').innerText()
    assert.equal((await snap()).mode,'ready')
    assert.equal((await snap()).tick,0)
    await click('[data-start]')
    const started=performance.now()
    const codes={left:'ArrowLeft',right:'ArrowRight',action:'Space'}
    const names=Object.keys(codes),points={}
    const cdp=mobile?await page.context().newCDPSession(page):null
    if(mobile)for(const k of names){
      const {x,y,width:w,height:h}=await page.locator('[data-key="'+k+'"]').boundingBox()
      points[k]={id:names.indexOf(k)+1,x:x+w/2,y:y+h/2}
    }
    let held=[]
    const log=[]
    async function press(keys,s){
      const next=names.filter(k=>keys[k])
      if(next.join()===held.join())return
      if(mobile){
        if(held.some(k=>!next.includes(k))){
          await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
          held=[]
        }
        if(next.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:next.map(k=>points[k])})
      }else{
        for(const k of held)if(!next.includes(k))await page.keyboard.up(codes[k])
        for(const k of next)if(!held.includes(k))await page.keyboard.down(codes[k])
      }
      held=next
      log.push([s.tick,s.phase,s.score,held])
    }
    let last=-1,shot
    while(performance.now()-started<60000){
      const s=await snap()
      if(s.status!=='playing')break
      if(s.tick!==last){
        last=s.tick
        await press(drive(s,s.tick),s)
        if(!shot&&s.phase==='report'&&s.phaseTick<12){
          const b=await page.locator('.zcplay').screenshot()
          const file='live-'+pattern+'-'+width+'.png'
          if(record)await writeFile(join(dir,file),b)
          shot={file,sha256:hash(b)}
        }
      }
      await page.waitForTimeout(22)
    }
    const wallSeconds=(performance.now()-started)/1000
    const final=await snap()
    await press({},final)
    console.log([width,pattern,final.status,final.score,final.reason,wallSeconds.toFixed(2),final.time.toFixed(2),labels].join(' '))
    assert.equal(final.status,'won',JSON.stringify(log.slice(-16)))
    assert.equal(final.score,5)
    assert.ok(wallSeconds<60)
    if(pattern==='pulse')assert.ok(final.history.some(h=>h.skillUses>0))
    await click('[data-reset]')
    const again=await snap()
    assert.equal(again.score,0)
    assert.equal(again.mode,'playing')
    assert.equal(again.levelUps,0)
    assert.deepEqual(again.history,[])
    plays.push({config,width,control:mobile?'multitouch':'keyboard',labels,wallSeconds,log,final,shot,restarted:true})
    await page.close()
  }
  return {plays,shell:hash(shell),css:hash(css)}
})
if(record)await writeFile(join(dir,'live.json'),JSON.stringify(report,null,2)+'\n')
