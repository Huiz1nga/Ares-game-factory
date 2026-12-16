// Optional reproduction in the production direction-stick player. Only the display clock is controlled.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {mkdir,readFile} from 'node:fs/promises'
import {virtualClock} from '../../phase5c/playback.mjs'
import {gameSource,playerSource} from '../../../studio/forge/embed.mjs'

const path=p=>fileURLToPath(new URL(p,import.meta.url))
const read=p=>readFile(new URL(p,import.meta.url),'utf8')
const json=async p=>JSON.parse(await read(p))
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const {afterLead}=await json('runs.json')
const {goals}=await json('goals.json')
const {config,point,examples}=await json('evidence.json')
const base='../../../studio/forge/'
const sources={
  game:data(await gameSource(await read('../../../production/forge/traverse/index.mjs'),config,read,data)),
  player:data(await playerSource(await read(base+'runtime.mjs'),config,read)),
  baton:data(await read('../../../studio/highlights/portable/baton.mjs')),
  judge:data(await read('judge.mjs'))
}
await mkdir(path('images/'),{recursive:true})
await mkdir(path('tmp/'),{recursive:true})
process.env.TEMP=process.env.TMP=path('tmp/')
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true})
try {
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true})
  const page=await context.newPage()
  const device=await context.newCDPSession(page)
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{background:#18241f;color:white}'+await read(base+'player.css')+'</style><main></main>')
  await page.evaluate(virtualClock)
  const touch=(type,x,y)=>device.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
  const photo=async name=>{
    const clip=await page.evaluate(()=>{
      const {x,y,width,height}=document.querySelector('.zcplay').getBoundingClientRect()
      return {x,y,width,height}
    })
    await page.screenshot({path:path('images/'+name+'.jpg'),type:'jpeg',quality:94,clip})
  }
  for(const name of ['reserve','short']){
    const center=await page.evaluate(async({sources,config,point,goals})=>{
      window.player?.destroy()
      const {createScene}=await import(sources.game)
      const {batonKit}=await import(sources.baton)
      const {watchGoal}=await import(sources.judge)
      const {mountPlayer,createGestures,openingPrompt}=await import(sources.player)
      const {scene,s}=batonKit().open(createScene,config,point)
      const judges=goals.map(g=>watchGoal(g,s))
      window.player=mountPlayer(document.querySelector('main'),()=>scene,config,createGestures,{onStart(){}},openingPrompt)
      const canvas=document.querySelector('canvas[data-steer]')
      const rect=canvas.getBoundingClientRect()
      // A CDP acknowledgement may precede dispatch of a coalesced pointermove.
      // Wait for the actual canvas event before advancing the virtual clock.
      window.moved=null
      canvas.addEventListener('pointermove',e=>{window.moved={x:e.clientX,y:e.clientY}})
      canvas.addEventListener('pointerup',()=>{window.moved=null})
      window.advanceSteps=n=>{
        let state,marks
        for(let k=0;k<n;k++){
          window.advanceDisplay(1000/60)
          state=window.player.snapshot()
          marks=judges.map(judge=>judge(state))
        }
        return {state,marks,hint:document.querySelector('[data-hint]').textContent}
      }
      return {x:rect.left+rect.width*.5,y:rect.top+rect.height*.5}
    },{sources,config,point,goals})
    let held=false,result,tick=360
    for(const [mask,n] of afterLead[name]){
      const {x,y}=center
      if(mask){
        if(!held)await touch('touchStart',x,y)
        const pos={x:x+((mask&2?1:0)-(mask&1?1:0))*37,y:y-(mask&4?37:0)}
        await touch('touchMove',pos.x,pos.y)
        await page.waitForFunction(({x,y})=>window.moved&&Math.hypot(window.moved.x-x,window.moved.y-y)<2,pos,{polling:10,timeout:1500})
      }else{
        await touch('touchEnd')
        await page.waitForFunction(()=>!window.moved,null,{polling:10,timeout:1500})
      }
      held=!!mask
      result=await page.evaluate(count=>window.advanceSteps(count),n)
      if(process.argv.includes('--trace'))console.log(mask,n,result.state.x,result.state.z,result.state.score)
      tick+=n
      assert.equal(result.state.tick,tick)
      if(name==='reserve'&&tick===540)await photo('light')
      if(name==='reserve'&&tick===756)await photo('spring')
    }
    const {state,marks,hint}=result
    assert.equal(state.mode,'playing')
    assert.equal(state.score,2)
    assert.deepEqual(marks.map(m=>({...m,fuel:+m.fuel.toFixed(4)})),examples[name].marks)
    console.log(name,marks.map(m=>[m.tick,m.fuel,m.met]),hint)
    await photo(name)
  }
  console.log('OK 390px touch simulation, Edge',browser.version())
}finally{await browser.close()}
