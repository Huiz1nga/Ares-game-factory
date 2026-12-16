import {launch,output,hash} from './browser.mjs'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const save=await output('review')
const file=new URL('../review.html',import.meta.url)
await launch(async({version,invoke,call,js,errors,outside})=>{
 await call('Page.navigate',{url:file.href})
 for(let i=0;i<100;i++){
   if(await js('document.readyState==="complete"&&document.querySelector("#caption")?.textContent.length>0'))break
   await new Promise(done=>setTimeout(done,60))
 }
 const pages=[]
 for(const width of [1120,368]){
   await call('Emulation.setDeviceMetricsOverride',{width,height:850,mobile:width===368,deviceScaleFactor:1})
   const info=await invoke(async narrow=>{
     const fit=()=>document.documentElement.scrollWidth-document.documentElement.clientWidth
     const q=s=>document.querySelector(s)
     const ready=async()=>{
       for(let i=0;i<100&&!q('#caption').textContent;i++)await new Promise(ok=>setTimeout(ok,15))
       if(q('#caption').textContent.length<5||q('#caption').textContent.startsWith('请'))throw Error('asset failed')
     }
     const assets=new Set()
     let count=0
     for(const e of document.querySelectorAll('#engines button')){
       e.click()
       for(let i=0;i<4;i++)for(let j=0;j<2;j++){
         q('#world').selectedIndex=i;q('#paint').selectedIndex=j
         q('#caption').textContent=''
         q('#paint').dispatchEvent(new Event('change'))
         await ready()
         assets.add(q('#phone').href);assets.add(q('#pc').href)
         if(fit()>0)throw Error('horizontal overflow')
         count++
       }
     }
     for(const u of assets){const m=new Image();m.src=u;await m.decode()}
     for(const i of document.images){i.loading='eager';await i.decode()}
     q('#world').selectedIndex=narrow?2:0;q('#paint').selectedIndex=0
     q('#caption').textContent=''
     document.querySelectorAll('#engines button')[narrow?2:0].click()
     await ready()
     for(const b of document.querySelectorAll('[data-pct]')){
       b.click()
       if(q('input').value!==b.dataset.pct)throw Error('wrong side')
     }
     return {count,mobile:narrow,overflow:fit(),width:q('#view').clientWidth,caption:q('#caption').textContent}
   },width===368)
   assert.equal(info.count,32);assert.equal(info.overflow,0)
   const hit=await call('Page.captureScreenshot',{format:'webp',quality:94})
   pages.push({...info,hash:await save(width+'.webp',hit.data)})
 }
 console.log(pages)
 await save('records.json',{version,html:hash(await readFile(file)),pages,errors,outside})
})
