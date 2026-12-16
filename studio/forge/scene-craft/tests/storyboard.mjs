import assert from 'node:assert/strict'
import {launch,output} from './browser.mjs'
const save=await output('sheets')
await launch(async({invoke,sources,version,errors,outside})=>{
 const log=[]
 for(const page of ['paint','progress','three-modes']){
   const {image,rows}=await invoke(page=>{
     const cols=page==='progress'?2:3
     const draw=(w,h)=>{
       const q=document.createElement('canvas');q.width=w;q.height=h;return q.getContext('2d')
     }
     const out=draw(cols*496-16,1116),art=draw(960,540)
     out.fillStyle='#122532';out.fillRect(0,0,out.canvas.width,out.canvas.height)
     out.imageSmoothingQuality='high'
     const rows=[]
     for(const [j,engine] of ['story','quest','collect','expedition'].entries()){
       for(let i=0;i<cols;i++){
         const c={engine,seed:703,world:['ink','neon','dusk','alpine'][j],feel:'flow',difficulty:'normal',target:5,
           pattern:page==='three-modes'?['sweep','switch','pulse'][i]:'sweep',look:page==='paint'?['clean','paper','deep'][i]:'clean'}
         const g=games[engine](c)
         const t=page==='progress'&&i===0?0:120
         for(let k=0;k<t;k++)g.step(1/60,{
           right:engine==='quest'&&k>5,down:engine==='expedition'&&k<31,
           action:engine!=='expedition'&&(k===2||engine==='story'&&(k===38||k===67||k===102))
         })
         const layer=tools.sceneCraft(c)
         const ok=layer.drawScene(art,g,.6)
         out.drawImage(art.canvas,i*496,j*282,480,270)
         const {score,turns,phase,atCamp,x,y}=g.snapshot()
         rows.push({c,steps:t,ok,score,turns,phase,atCamp,x,y})
       }
     }
     return {image:out.canvas.toDataURL('image/webp',.96).split(',')[1],rows}
   },page)
   assert.ok(rows.every(r=>r.ok))
   log.push({page,rows,hash:await save(page+'.webp',image)})
 }
 await save('records.json',{version,sources,log,errors,outside,mode:'raw layer before finishing, constant art time 0.6s'})
},true)
