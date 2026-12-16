import {launch} from './browser.mjs'
import {prepare,draw} from './samples.mjs'
import {createHash} from 'node:crypto'
const {seed,cases}=draw()
const {save,folder}=await prepare('layouts')
const dims=[[390,844],[360,740],[844,390],[1366,768]]
const c=cases.find(r=>r.engine==='workshop'&&r.pattern==='pulse')
const report={seed,recipe:c.recipe.ids,layouts:[]}
function position(){
  const dialog=document.querySelector('#compare-dialog')
  const r=dialog.getBoundingClientRect()
  const boxes={}
  for(const sel of ['[data-compare-slot="1"]','[data-compare-slot="2"]','select','figure:first-child canvas','figure:last-child canvas','[data-observation]','[data-adopt]','[data-toggle]']){
    const e=dialog.querySelector(sel),b=e.getBoundingClientRect()
    boxes[sel]={x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.width),h:Math.round(b.height),fully:b.top>=r.y&&b.bottom<=r.bottom&&b.left>=r.x&&b.right<=r.right,hidden:b.top>=r.bottom||b.bottom<=r.top}
  }
  return {viewport:[innerWidth,innerHeight],moreY:dialog.scrollHeight-dialog.clientHeight,moreX:dialog.scrollWidth-dialog.clientWidth,scrollY:dialog.scrollTop,boxes}
}
await launch(async({js,invoke,open,call,wait,delay,version,errors,outside})=>{
 report.version=version;report.errors=errors;report.outside=outside
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
 await open('?ids='+encodeURIComponent(c.recipe.ids.join(',')))
 for(const [width,height] of dims){
   const mobile=width<1000
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
   await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
   await delay(120)
   await js('document.querySelector("#compare").click()')
   await wait('document.querySelector("#compare-dialog").open && document.querySelectorAll("[data-duet] canvas").length===2')
   await delay(150)
   const row=await invoke(position)
   const bytes=Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64')
   row.image='initial-'+width+'.png'
   row.sha256=createHash('sha256').update(bytes).digest('hex')
   await save(row.image,bytes)
   console.log(width,height,row.moreX,row.moreY,row.boxes['[data-toggle]'])
   report.layouts.push(row)
   await js('document.querySelector("#compare-dialog [data-close]").click()')
   await wait('document.querySelectorAll("[data-duet] canvas").length===0')
 }
 await save('layouts.json',report)
 console.log(folder)
})
