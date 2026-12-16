import {browser} from './driver.mjs'
import {scenes,flight,deck} from './cases.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const record=process.argv.includes('--record')
const results={scope:'internal synthetic',frames:{},timings:[]}
const save=(name,data)=>writeFile(new URL('../evidence/'+name,import.meta.url),data)
const frames=new Map()
await browser(async({read,size,send,product})=>{
  results.browser=product
  const call=(name,...args)=>read('checks.'+name+'(...'+JSON.stringify(args)+')')
  await size(1380,900,false)
  for(const plan of flight) {
    const timing=await call('timing',plan)
    results.timings.push(timing)
    console.log(plan.params.pace,'首分',timing.elapsedMs,'ms')
  }
  assert.ok(results.timings[0].elapsedMs<results.timings[1].elapsedMs,'调速未生效')
  for(const mobile of [false,true]) {
    const id=mobile?'mobile':'desktop'
    const width=mobile?390:1380,height=mobile?844:900
    const w=mobile?350:650,h=mobile?510:500
    await size(width,height,mobile)
    const sample=results.frames[id]={viewport:[width,height],comparisons:[]}
    for(const plan of scenes.slice(0,-1))sample.comparisons.push(await call('compare',plan,w,h))
    const [v1,v2,neon]=sample.comparisons
    assert.equal(v1.hash,v2.hash,'只调节奏不得改变静态首帧')
    assert.notEqual(v1.hash,neon.hash,'墨线和霓虹首帧相同')
    assert.notEqual(v1.description,v2.description)
    sample.deck=await call('checkDeck',deck,w,Math.round(w*9/16))
    sample.lifecycle=await call('lifecycle',[flight[0],neon,deck])
    console.log(id,'5/5 正式画布逐像素相同，组牌同版，自动尺寸和清理通过',sample.lifecycle)
  }
  for(const mobile of [false,true]) {
    const width=mobile?390:1380
    await size(width,mobile?844:800,mobile)
    const height=await call('sheet',scenes,mobile)
    const {data}=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height,scale:1}})
    frames.set((mobile?'mobile':'desktop')+'.png',Buffer.from(data,'base64'))
  }
})
if(record) {
  for(const [name,buffer] of frames)await save(name,buffer)
  await save('results.json',JSON.stringify(results,null,2)+'\n')
}
console.log('PASS · 2 live scores · 10 frame comparisons · 2 deck snapshots · 2 lifecycle checks')
