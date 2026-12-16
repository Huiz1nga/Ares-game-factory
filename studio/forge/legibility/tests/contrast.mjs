// Diagnostic only: convert BOTH sides of each same-frame pair to fully
// achromatic images after rendering. The actual mono brush leaves some hue.
import assert from 'node:assert/strict'
import {launch,output} from './browser.mjs'
import {config,patterns,engines} from './scenes.mjs'
const save=await output('contrast')
await launch(async({invoke,sources,version,errors,outside})=>{
 const log=[]
 for(const e of engines){
  const cases=patterns.map((p,i)=>config(e,p,'mono',['ink','dusk','alpine'][i],
    {target:7,difficulty:'hard',seed:[1782,5189,9345][i]}))
  const {img,rows}=await invoke(cases=>{
    const canvas=(width,height)=>{
      const v=document.createElement('canvas');v.width=width;v.height=height
      return v.getContext('2d',{willReadFrequently:true})
    }
    const out=canvas(720,708)
    out.fillStyle='#171717';out.fillRect(0,0,720,708)
    const rows=[]
    for(const [j,c] of cases.entries()){
      const scene=standard(games[c.engine])(c),aid=tools.createSignalAid(c)
      for(let tick=0;tick<72;tick++){
        const key=c.engine==='traverse'?'up':c.engine==='collect'?'right':null
        scene.step(1/60,{up:key==='up',right:key==='right'&&tick===1,action:c.engine==='merge'&&tick===2})
      }
      const s=scene.snapshot()
      const ctx=canvas(960,540),strip=canvas(960,80)
      const info=aid.read(s)
      scene.draw(ctx)
      const {data}=ctx.getImageData(0,0,960,540)
      // Observation only. Whole-image residue is not a test of readability.
      let tint=0
      for(let n=0;n<data.length;n+=4)tint+=Math.max(data[n],data[n+1],data[n+2])-Math.min(data[n],data[n+1],data[n+2])
      out.filter='grayscale(1)'
      out.imageSmoothingQuality='high'
      out.drawImage(ctx.canvas,0,j*236,352,198)
      if(info.inline)aid.draw(ctx,s);else aid.drawStrip(strip,s)
      out.drawImage(ctx.canvas,368,j*236,352,198)
      out.drawImage(strip.canvas,368,j*236+198,352,29)
      rows.push({c,text:info.text,originalMeanRange:+(tint/(960*540)).toFixed(2)})
    }
    const {data}=out.getImageData(0,0,720,708)
    for(let n=0;n<data.length;n+=4)if(data[n]!==data[n+1]||data[n]!==data[n+2])throw Error('colour remains')
    return {img:out.canvas.toDataURL('image/png').split(',')[1],rows}
  },cases)
  assert.equal(rows.length,3)
  log.push({e,rows,hash:await save(e+'.png',img)})
 }
 await save('records.json',{version,sources,errors,outside,log,post:'grayscale(1) on both sides'})
},true)
