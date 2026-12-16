// 首做后重做。青豆线在所在分岔独立接手，用两个触点控制方向和跳跃。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {isolated} from './browser.mjs'
import {base,read} from './choreography.mjs'
import {clips} from './manifest.mjs'
const [again]=read('./reprise.json')
const keyboard={1:['ArrowLeft',37],2:['ArrowRight',39],4:['ArrowUp',38],8:['ArrowDown',40],16:['Space',32]}
const results=[]
await isolated(async({open,evaluate,request,product})=>{
  await request('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1})
  await request('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
  await open(again.id)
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
  const choose=button=>evaluate(button=>document.querySelector('#'+button).click(),button)
  const step=n=>evaluate(n=>window.advance(n),n)
  const check=()=>evaluate(()=>window.readFrame())
  const suspended=()=>evaluate(()=>document.querySelector('#redoes').hidden)
  const c=clips.find(x=>x.id===again.id)
  const prev=read('./choices.json').find(x=>x.id===again.id)
  assert.equal(await suspended(),true)
  await choose('other')
  await step(prev.alternate.tick-c.handoff.tick)
  const missed=await check()
  assert.equal(missed.status,'lost')
  assert.equal(await suspended(),false)
  await choose('late')
  await step(again.tick-again.start)
  const demo=await check()
  assert.deepEqual([demo.status,demo.tick,demo.score,demo.hint],[again.status,again.tick,again.score,again.hint])
  await choose('redo')
  const start=await check()
  assert.equal(start.tick,again.start)
  await choose('clock')
  let last=0,t=0
  for(const [mask,n] of again.runs){
    t+=n
    if(t<=again.start)continue
    if(mask!==last)await key(mask^last,!!(mask&(mask^last)))
    await step(Math.min(n,t-again.start))
    last=mask
  }
  const exact=await check()
  assert.deepEqual(exact,demo)
  await choose('redo')
  assert.deepEqual(await check(),start)
  const point=bit=>evaluate(bit=>{
    const el=document.querySelector('[data-bit="'+bit+'"]')
    const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    if(document.elementFromPoint(x,y)!==el)throw Error('触控键不可见')
    return {x,y,id:bit}
  },bit)
  const right=await point(2),jump=await point(16)
  const touch=(...touchPoints)=>request('Input.dispatchTouchEvent',{type:touchPoints.length?'touchStart':'touchEnd',touchPoints})
  await touch(right)
  await step(again.newJump-again.start-1)
  await touch(right,jump)
  await step(3)
  const simultaneous=await evaluate(()=>[...document.querySelectorAll('.pad .held')].map(b=>+b.dataset.bit))
  assert.deepEqual(simultaneous,[2,16])
  // 同时松开两指后重新按右。这里检查实际到站结果，不宣称后续每一步与演示完全相同。
  await touch()
  await step(3)
  await touch(right)
  await step(again.tick-again.newJump-5)
  await touch()
  const afterTouch=await check()
  assert.deepEqual([afterTouch.status,afterTouch.score,afterTouch.hint],[again.status,again.score,again.hint])
  const report={product,id:c.id,screen:[390,844],hardware:false,controlledHz:60,missed,start,demo,exact,simultaneous,afterTouch}
  if(process.argv.includes('--record'))writeFileSync(base('./retry-test.json'),JSON.stringify(report,null,2)+'\n')
  else assert.deepEqual(report,read('retry-test.json'))
  console.log(c.id,'青豆线，首试失星→晚跳 0.3 秒，键盘画面一致、模拟双指成功到站')
})
