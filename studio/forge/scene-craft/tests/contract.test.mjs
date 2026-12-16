import test from 'node:test'
import assert from 'node:assert/strict'
import {sceneCraft} from '../index.mjs'
import {readFile} from 'node:fs/promises'
const c={engine:'story',world:'ink',pattern:'pulse',target:5}
test('source can travel in an inline bundle. No browser features means no layer',async()=>{
  const source=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.equal(source.match(/\bexport\b/g).length,1)
  assert.doesNotMatch(source,/\b(import|eval|fetch|document|window|Math\.random|Date\.now)\b/)
  const m=await import('data:text/javascript;base64,'+Buffer.from('export '+sceneCraft.toString()).toString('base64'))
  assert.equal(m.sceneCraft(c),null)
})
test('only known engines and geometry pass. Allocation failure draws the original once per call',()=>{
  const previous=[globalThis.OffscreenCanvas,globalThis.Path2D]
  let objects=0
  globalThis.OffscreenCanvas=class {constructor(){objects++}getContext(){return null}}
  globalThis.Path2D=class {}
  try{
    for(const invalid of [null,{},...['traverse','fly','drive','tactics','deck'].map(engine=>({...c,engine})),{...c,world:'oops'},{...c,pattern:'x'},{...c,target:8}])assert.equal(sceneCraft(invalid),null)
    assert.equal(sceneCraft(c,{quality:'off'}),null)
    const stamp=sceneCraft(c)
    const events=[]
    const g={drawImage(image,x){events.push([image.width,x])}}
    const scene={snapshot:()=>({score:0,target:5}),draw(ctx){ctx.drawImage({width:960,height:338},0,0)}}
    assert.equal(stamp.drawScene(g,scene),false)
    assert.equal(objects,0)
    scene.draw=ctx=>ctx.drawImage({width:960,height:340},0,0)
    for(let i=0;i<3;i++)assert.equal(stamp.drawScene(g,scene),false)
    assert.equal(objects,1)
    assert.equal(events.length,4)
    const fish=sceneCraft({...c,engine:'expedition'})
    const fills=[]
    fish.drawScene({fillRect(...a){fills.push(a)}},{...scene,draw(ctx){
      ctx.fillRect(0,118,960,422);ctx.fillRect(0,0,960,124)
    }})
    assert.equal(objects,1);assert.equal(fills.length,2)
  }finally{
    for(const [i,prop] of ['OffscreenCanvas','Path2D'].entries()){
      if(previous[i]===undefined)delete globalThis[prop]
      else globalThis[prop]=previous[i]
    }
  }
})
