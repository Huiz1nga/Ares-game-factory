// Runs only against the existing local workbench server. No port is opened.
import {launch,output,worlds,patterns} from './lab.mjs'
import assert from 'node:assert/strict'
const save=await output('page-'+Date.now())
const configs=[['story','neon'],['workshop','dusk'],['idle','ink'],['settle','alpine'],
  ['circuit','dusk'],['tactics','ink'],['deck','neon'],['merge','alpine']]
function choose(values,t){
  const q=s=>document.getElementById(s)
  for(const [id,v] of Object.entries(values))q(id).value=v
  q('engine').dispatchEvent(new Event('change'))
  q('timeline').value=Math.floor(t*q('timeline').max)
  q('timeline').dispatchEvent(new Event('input'))
  const text=q('feedback').textContent
  if(!text.startsWith('两版当前读数相同'))throw Error(text)
  return {text,tick:+q('timeline').value,label:q('label').textContent}
}
function imagePair(){
  const e=document.createElement('canvas')
  e.width=960;e.height=1080
  const c=e.getContext('2d')
  for(const [j,k] of ['old','candidate'].entries())c.drawImage(document.getElementById(k),0,j*540)
  return e.toDataURL('image/png').split(',')[1]
}
function panel(engine,worlds,patterns){
  const e=document.createElement('canvas'),rows=[]
  e.width=1408;e.height=808
  const c=e.getContext('2d')
  for(const [j,pattern] of [...patterns,'switch'].entries())for(const [i,world] of worlds.entries()){
    const look=j===3?['paper','pixel','noir','paper'][i]:'base'
    const state=window.setTrial({engine,pattern,world,look},j===3?.47:.73)
    rows.push({pattern,world,look,...state})
    c.drawImage(document.getElementById('candidate'),i*352,j*202,352,198)
  }
  return {rows,photo:e.toDataURL('image/jpeg',.95).split(',')[1]}
}
await launch(async({version,call,invoke,js,errors,outside})=>{
 const delay=ms=>new Promise(r=>setTimeout(r,ms))
 const pages=[],renders=[]
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 const nav=await call('Page.navigate',{url:'http://127.0.0.1:47361/studio/forge/landmarks/'})
 assert.ok(!nav.errorText)
 for(let i=0;i<160;i++){
   if(await js('document.getElementById("feedback")?.textContent?.length>0'))break
   await delay(50)
 }
 assert.match(await js('document.querySelector("#feedback").textContent'),/两版当前读数相同/)
 for(const [width,height,engine,world] of [[390,844,'story','neon'],[844,390,'settle','ink'],[1440,900,'circuit','dusk']]){
   const mobile=width<1000
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
   await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
   await invoke(choose,{engine,world,pattern:'switch',look:'base'},0)
   const data=await js('(()=>{const b=document.getElementById("play").getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2,xOverflow:document.body.scrollWidth-innerWidth,width:innerWidth,height:innerHeight}})()')
   assert.equal(data.xOverflow,0);assert.ok(data.y<height)
   if(mobile){
     await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:data.x,y:data.y}]})
     await delay(30);await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }else await js('document.getElementById("play").click()')
   for(let i=0;i<180;i++){
     if(await js('document.getElementById("play").textContent==="重播"'))break
     await delay(50)
   }
   assert.equal(await js('document.getElementById("play").textContent'),'重播')
   const image='page-'+width+'.png'
   pages.push({engine,world,data,image,sha256:await save(image,(await call('Page.captureScreenshot',{format:'png'})).data)})
 }
 await js('window.setTrial='+choose.toString())
 for(const [engine,world] of configs){
   const pattern=engine==='circuit'?'switch':engine==='tactics'?'pulse':'sweep'
   const info=await invoke(choose,{engine,world,pattern,look:'base'},.73)
   const full=engine+'-'+world+'.png'
   const sha256=await save(full,await invoke(imagePair))
   const {rows,photo}=await invoke(panel,engine,worlds,patterns)
   const all=engine+'.jpg'
   renders.push({engine,world,pattern,info,full,sha256,all,allSha256:await save(all,photo),rows})
   console.log(engine,world,rows.length)
 }
 await save('page.json',{version,pages,renders,errors,outside})
},{page:true})
