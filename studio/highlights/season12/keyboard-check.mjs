// 只在本次测试页中按 60 Hz 推进动画时钟。真实键盘事件经过播放器原有按键队列。
// 对照同一浏览器、同一时钟下按演示按钮生成的结果，逐像素比较最后一张画布。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {isolated} from './browser.mjs'
import {base,read} from './choreography.mjs'
import {clips} from './manifest.mjs'
const rows=read('./choices.json')
const keyboard={1:['ArrowLeft',37],2:['ArrowRight',39],4:['ArrowUp',38],8:['ArrowDown',40],16:['Space',32]}
const results=[]
await isolated(async({open,evaluate,request,product})=>{
  await request('Emulation.setDeviceMetricsOverride',{width:1366,height:840,mobile:false,deviceScaleFactor:1})
  await open(clips[0].id)
  for(let n=0;n<100;n++){
    if(await evaluate(()=>document.querySelectorAll('nav button').length===3))break
    await new Promise(r=>setTimeout(r,50))
  }
  await evaluate(()=>{
    let time=0,serial=0
    const waiting=new Map()
    window.requestAnimationFrame=fn=>{waiting.set(++serial,fn);return serial}
    window.cancelAnimationFrame=id=>waiting.delete(id)
    Object.defineProperty(performance,'now',{value:()=>time})
    window.advance=n=>{
      let left=n
      while(left>0){
        const count=Math.min(left,5)
        left-=count
        time+=count*1000/60+.001
        const ready=[...waiting.values()]
        waiting.clear()
        if(ready.length!==1)throw Error('动画时钟未运行或重复计时')
        ready[0](time)
      }
      const canvas=document.querySelector('canvas')
      return +canvas.dataset.tick
    }
    window.readFrame=async()=>{
      const cv=document.querySelector('canvas')
      const rgba=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data
      const digest=await crypto.subtle.digest('SHA-256',rgba)
      return {tick:+cv.dataset.tick,score:+cv.dataset.score,status:cv.dataset.status,
        hint:document.querySelector('#hint').textContent,rgbaSha256:[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('')}
    }
  })
  async function key(mask,down){
    const [code,windowsVirtualKeyCode]=keyboard[mask]
    await request('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code==='Space'?' ':code,windowsVirtualKeyCode})
  }
  for(const [i,c] of clips.entries()){
    const q=rows[i]
    await evaluate(i=>document.querySelectorAll('nav button')[i].click(),i)
    const outputs=[]
    const visible=await evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
    assert.ok(visible)
    for(const [button,runs,expected] of [['main',q.afterRuns,q.after],['other',q.alternateRuns,q.alternate]]){
      const demo=await evaluate(async({button,ticks})=>{
        document.querySelector('#'+button).click()
        window.advance(ticks)
        return await window.readFrame()
      },{button,ticks:expected.tick-c.handoff.tick})
      assert.deepEqual([demo.tick,demo.score,demo.status,demo.hint],[expected.tick,expected.score,expected.status,expected.hint])
      const start=await evaluate(()=>{
        document.querySelector('#try').click()
        document.querySelector('#clock').click()
        return +document.querySelector('canvas').dataset.tick
      })
      assert.equal(start,c.handoff.tick)
      let tick=start
      const presses=[]
      let held=0
      for(const [mask,n] of runs){
        const delta=held^mask
        assert.ok(delta&&(delta&(delta-1))===0||!held&&!mask)
        if(delta){
          presses.push([tick+1,keyboard[delta][0],mask&delta?'down':'up'])
          await key(delta,!!(mask&delta))
        }
        held=mask
        tick+=n
        assert.equal(await evaluate(steps=>window.advance(steps),n),tick)
      }
      for(const bit of [1,2,4,8,16])if(held&bit)await key(bit,false)
      const result=await evaluate(()=>window.readFrame())
      assert.deepEqual(result,demo,c.id+' '+button+' 按键与演示不同')
      outputs.push({button,presses,...result})
    }
    results.push({id:c.id,handoff:c.handoff.tick,outputs})
    console.log(c.id,'键盘双路与演示画布一致')
  }
  const report={product,clock:'controlled-60hz',screen:[1366,840],input:'Chrome Input.dispatchKeyEvent',humanEvidence:false,results}
  if(process.argv.includes('--record'))writeFileSync(base('./keyboard.json'),JSON.stringify(report,null,2)+'\n')
  else assert.deepEqual(results,read('./keyboard.json').results)
})
