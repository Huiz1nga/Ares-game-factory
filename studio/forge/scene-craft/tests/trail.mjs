// Isolated art experiment. Use the same native traverse frame, not a
// snapshot spoof: resize the alternate theatre to this perspective sky only.
import {readFile} from 'node:fs/promises'
import {launch,output,hash} from './browser.mjs'
import assert from 'node:assert/strict'
const save=await output('trail')
const source=(await readFile(new URL('../index.mjs',import.meta.url),'utf8'))
 .replace("story=engine==='story'","story=engine==='traverse'")
 .replace('story?315:','story?176:').replace('story?315:','story?176:')
 .replace('camp?1540:960','camp?1540:1180').replace('story?340:540','story?284:540')
 .replace('x< -1540:x!==0','x< -1540:x>0||x< -220')
 .replace('g.scale(1,desk||sea?sky/horizon:1)','g.scale(1,sky/320)')
 .replace('const drift=camp&&moving?', 'const drift=camp&&moving?')
 .replace('if(!low&&story){','if(false){')
await launch(async({invoke,sources,version,errors,outside})=>{
 const got=await invoke(async src=>{
   const test=await import(src)
   let count=0
   window.chooseArt=c=>{
     const a=test.sceneCraft(c)
     return {drawScene(...args){if(a.drawScene(...args))count++}}
   }
   const q=document.createElement('canvas')
   q.width=1216;q.height=1372
   const out=q.getContext('2d')
   out.imageSmoothingQuality='high';out.fillStyle='#152031';out.fillRect(0,0,q.width,q.height)
   for(const [j,w] of ['ink','alpine','dusk','neon'].entries()){
     const c={engine:'traverse',pattern:'sweep',feel:'flow',world:w,target:5,seed:703,difficulty:'normal',look:'clean'}
     for(const [i,decorate] of [standard,variant].entries()){
       const scene=decorate(games.traverse)(c)
       for(let t=0;t<56;t++)scene.step(1/60,{up:true})
       const cv=document.createElement('canvas');cv.width=960;cv.height=540
       scene.draw(cv.getContext('2d'))
       out.drawImage(cv,i*616,j*343,600,337)
     }
   }
   return {count,img:q.toDataURL('image/webp',.96).split(',')[1]}
 },'data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
 assert.equal(got.count,4)
 await save('records.json',{version,sources,trialHash:hash(source),errors,outside,visual:await save('walk.webp',got.img)})
},true)
