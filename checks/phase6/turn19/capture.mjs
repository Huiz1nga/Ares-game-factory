// Offline render of the production scene. No player shell, overlays or state restoration.
import {readFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {virtualClock} from '../../phase5c/playback.mjs'
import {gameSource,playerSource} from '../../../studio/forge/embed.mjs'

const path=name=>fileURLToPath(new URL(name, import.meta.url))
const read=url=>readFile(new URL(url,import.meta.url),'utf8')
const data=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64')

export async function capture(config,point,choices,expected){
  await mkdir(path('./tmp/'),{recursive:true})
  await mkdir(path('./images/'),{recursive:true})
  process.env.TMP=process.env.TEMP=path('./tmp/')
  const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_DIR||'playwright')
  const sceneModule=data(await gameSource(await read('../../../production/forge/traverse/index.mjs'),config,read,data))
  const batonModule=data(await read('../../../studio/highlights/portable/baton.mjs'))
  const browser=await chromium.launch({channel:'msedge',headless:true})
  try{
    const context=await browser.newContext({viewport:{width:960,height:540},offline:true})
    const page=await context.newPage()
    await page.setContent('<style>body{margin:0}</style><canvas width="960" height="540"></canvas>')
    const frames=['01-handoff','02-stop','03-glide']
    for(const [i,name] of frames.entries()){
      const runs=i===0?[]:choices[i-1].runs
      const result=await page.evaluate(async ({sceneModule,batonModule,config,point,runs})=>{
        const {createScene}=await import(sceneModule)
        const {batonKit}=await import(batonModule)
        const {scene}=batonKit().open(createScene,config,point)
        for(const [m,n] of runs){
          const input={left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}
          for(let k=0;k<n;k++)scene.step(1/60,input)
        }
        scene.draw(document.querySelector('canvas').getContext('2d'))
        return scene.snapshot()
      },{sceneModule,batonModule,config,point,runs})
      check(result,expected[i],name)
      await page.screenshot({path:path('./images/'+name+'.jpg'),type:'jpeg',quality:94})
      console.log(name,result.tick,result.score,result.status)
    }
    await context.close()
    await checkPad(browser,sceneModule,batonModule,config,point,choices,expected)
    console.log('Edge',browser.version())
  }finally{await browser.close()}
}

function check(result,state,name){
  for(const key of ['tick','status','target','score'])assert.equal(result[key],state[key],name+' '+key)
  for(const key of ['x','z','speed','fuel'])assert.ok(Math.abs(result[key]-state[key])<1e-6,name+' '+key)
}

// Use the production transport and direction pad in an isolated mobile viewport.
// Only the display clock is stepped manually, so each tap lasts exactly n ticks.
async function checkPad(browser,sceneModule,batonModule,config,point,choices,expected){
  const runtime=data(await playerSource(await read('../../../studio/forge/runtime.mjs'),config,read))
  const css=await read('../../../studio/forge/player.css')
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true})
  const page=await context.newPage()
  const device=await context.newCDPSession(page)
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><style>body{background:#18241f;color:white}'+css+'</style><main></main>')
  await page.evaluate(virtualClock)
  for(const [i,{runs}] of choices.entries()){
    const target=await page.evaluate(async ({sceneModule,batonModule,config,point,runtime})=>{
      window.player?.destroy()
      const {createScene}=await import(sceneModule)
      const {batonKit}=await import(batonModule)
      const {mountPlayer,createGestures,openingPrompt}=await import(runtime)
      const {scene}=batonKit().open(createScene,config,point)
      window.player=mountPlayer(document.querySelector('main'),()=>scene,config,createGestures,{onStart(){}},openingPrompt)
      const button=document.querySelector('[data-key=right]')
      const b=button.getBoundingClientRect()
      const x=b.left+b.width/2,y=b.top+b.height/2
      if(document.elementFromPoint(x,y)!==button)throw Error('向右按钮被挡住')
      return {x,y}
    },{sceneModule,batonModule,config,point,runtime})
    for(const [m,n] of runs){
      await device.send('Input.dispatchTouchEvent',{type:m?'touchStart':'touchEnd',touchPoints:m?[target]:[]})
      await page.evaluate(n=>{for(let i=0;i<n;i++)window.advanceDisplay(1000/60)},n)
    }
    const result=await page.evaluate(()=>window.player.snapshot())
    assert.equal(result.mode,'playing')
    check(result,expected[i+1],'touch '+i)
    console.log('390px touch',result.tick,result.score,result.mode)
    const clip=await page.evaluate(()=>document.querySelector('.zcplay').getBoundingClientRect().toJSON())
    await page.screenshot({path:path('./images/0'+(4+i)+'-touch.jpg'),type:'jpeg',quality:94,clip:{x:clip.x,y:clip.y,width:clip.width,height:clip.height}})
  }
  await context.close()
}

