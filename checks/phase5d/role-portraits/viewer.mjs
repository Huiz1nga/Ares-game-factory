import {launch,output} from './lab.mjs'
import assert from 'node:assert/strict'
const save=await output('viewer-'+Date.now())
await launch(async({version,call,js,invoke,errors,outside})=>{
 const nav=await call('Page.navigate',{url:new URL('index.html',import.meta.url).href})
 assert.ok(!nav.errorText)
 const delay=ms=>new Promise(r=>setTimeout(r,ms))
 for(let n=0;n<50;n++){
   if(await js('Boolean(document.querySelector("#game option"))'))break
   await delay(60)
 }
 const shots=[]
 for(const [width,height] of [[1376,920],[390,844]]){
   const mobile=width<500
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
   await invoke(v=>{const s=document.getElementById('game');s.value=v;s.dispatchEvent(new Event('change'))},mobile?'deck':'dispatch')
   await js('Promise.all([...document.images].map(i=>i.decode())).then(()=>true)')
   assert.ok(await js('document.body.scrollWidth<=innerWidth'))
   const file='viewer-'+width+'.png'
   shots.push({file,sha256:await save(file,(await call('Page.captureScreenshot',{format:'png'})).data)})
 }
 const n=await invoke(async()=>{
   const el=k=>document.getElementById(k)
   function set(k,v){const x=el(k);x.value=v;x.dispatchEvent(new Event('change'))}
   const check=async sel=>{
     const images=[...document.querySelectorAll(sel+' img')]
     await Promise.all(images.map(i=>i.decode()))
     for(const img of images){
       const b=img.getBoundingClientRect(),p=img.parentElement.getBoundingClientRect()
       if(p.left<b.left-.1||p.top<b.top-.1||p.right>b.right+.1||p.bottom>b.bottom+.1)throw Error('crop')
     }
   }
   let cases=0
   for(const game of el('game').options){
     set('game',game.value)
     for(const mode of el('mode').options){set('mode',mode.value);await check('#trial');cases++}
   }
   for(const game of el('compare').options){
     set('compare',game.value)
     for(const key of el('first').options){set('first',key.value);await check('#pair');cases++}
   }
   return cases
 })
 await save('viewer.json',{version,shots,n,errors,outside})
 console.log('image combinations',n)
})
