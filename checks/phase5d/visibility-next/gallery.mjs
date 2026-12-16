import {launch,output} from './lab.mjs'
import assert from 'node:assert/strict'
const save=await output('gallery-'+Date.now())
async function check(i){
  const query=s=>document.querySelector(s)
  document.querySelectorAll('nav button')[i].click()
  await Promise.all([...document.images].map(img=>img.decode()))
  const el=query('#main'),im=el.querySelector('img')
  const width=el.clientWidth,src=im.getAttribute('src')
  if(im.naturalWidth!==960||im.naturalHeight!==1080||document.body.scrollWidth>innerWidth)throw Error('image or width')
  for(const [n,b] of [...document.querySelectorAll('.versions button')].entries()){
    b.click()
    const r=el.getBoundingClientRect()
    if(b.getAttribute('aria-pressed')!=='true'||Math.abs(r.top-im.getBoundingClientRect().top-n*r.height)>1)throw Error('crop mismatch')
  }
  el.click()
  if(el.classList.contains('candidate'))throw Error('switch')
  el.click()
  return {src,width}
}
await launch(async({call,invoke,js,version,errors,outside})=>{
 const nav=await call('Page.navigate',{url:new URL('index.html',import.meta.url).href})
 assert.ok(!nav.errorText)
 for(let i=0;i<50;i++){
   await new Promise(r=>setTimeout(r,50))
   if(await js('!!document.querySelector("#main img[src]")'))break
 }
 const list=[],photos=[]
 for(const [width,height] of [[320,640],[390,844],[1024,600]]){
   await call('Emulation.setDeviceMetricsOverride',{mobile:width<700,deviceScaleFactor:1,width,height})
   const group=[]
   for(const i of [1,3,2,0])group.push(await invoke(check,i))
   list.push({width,height,group})
   await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
   const name='gallery-'+width+'.png'
   photos.push({name,sha256:await save(name,(await call('Page.captureScreenshot',{format:'png'})).data)})
 }
 await save('gallery.json',{version,list,photos,errors,outside})
})
