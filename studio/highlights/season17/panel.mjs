// 从原组件重放试看关键动作。上下为主线与反选，按键和正式片源相同。
import {isolated} from './browser.mjs'
import {art} from './art.mjs'
import {bits,base,play,hash} from './choreography.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const ticks=[[182,270,362,470,546],[128,254,390,456,480],[100,216,300,404,426]]
await isolated(async({evaluate})=>{
  const input=[]
  for(const [i,list] of ticks.entries()){
    const a=await play(i),b=await play(i,true)
    const src=readFileSync(base('../../../'+a.modulePath))
    assert.equal(hash(src),a.moduleHash)
    input.push({config:a.config,src:src.toString('base64'),list,paths:[a.inputs,b.inputs]})
  }
  const sheet=await evaluate(async ({input,bits,art})=>{
    const {decorate}=await import(art)
    const cv=document.createElement('canvas')
    cv.width=5*320;cv.height=6*180
    const ctx=cv.getContext('2d')
    ctx.imageSmoothingQuality='high'
    for(const [i,{config,src,list,paths}] of input.entries()){
      const {createScene}=await import('data:text/javascript;base64,'+src)
      for(const [row,keys] of paths.entries()){
        const view=document.createElement('canvas');view.width=960;view.height=540
        const scene=decorate(createScene,true)(config)
        let n=0
        for(const [column,tick] of list.entries()){
          while(n<Math.min(tick,keys.length)){
            const k=keys[n++]
            scene.step(1/60,Object.fromEntries(bits.map((b,i)=>[b,!!(k&1<<i)])))
          }
          scene.draw(view.getContext('2d',{alpha:false}))
          ctx.drawImage(view,320*column,(2*i+row)*180,320,180)
        }
      }
    }
    return cv.toDataURL('image/jpeg',.88).split(',')[1]
  },{input,bits,art})
  const data=Buffer.from(sheet,'base64')
  if(process.argv.includes('--record'))writeFileSync(base('panel.jpg'),data)
  else assert.ok(data.equals(readFileSync(base('panel.jpg'))))
})
