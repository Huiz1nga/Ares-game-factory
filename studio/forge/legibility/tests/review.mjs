import assert from 'node:assert/strict'
import {access,readFile} from 'node:fs/promises'
import {output,launch,hash} from './browser.mjs'
const save=await output('page')
const url=new URL('../review.html',import.meta.url)
const markup=await readFile(url,'utf8')
for(const [,name] of markup.matchAll(/(?:src|href)="([^"#]+)"/g)){
  if(!/^(?:evidence\/[\w./-]+|RESULT\.md)$/.test(name))throw Error('unexpected asset '+name)
  await access(new URL(name,url))
}
await launch(async({call,js,version,errors,outside})=>{
 const rows=[]
 await call('Page.navigate',{url:url.href})
 for(let i=0;i<100;i++){
  if(await js('document.readyState==="complete" && !!document.querySelector("#gray")'))break
  await new Promise(done=>setTimeout(done,50))
 }
 for(const width of [1152,368]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:840,mobile:width===368,deviceScaleFactor:1})
  const page=await js(`(async()=>{
    for(const el of document.querySelectorAll('details'))el.open=true
    for(const img of document.images){img.loading='eager';await img.decode()}
    const img=document.querySelector('figure img')
    return {title:document.title,imgs:document.images.length,width:innerWidth,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
      pairWidth:img.getBoundingClientRect().width,visible:img.parentElement.parentElement.clientWidth}
  })()`)
  assert.equal(page.overflow,0);assert.equal(page.imgs,18)
  const {data}=await call('Page.captureScreenshot',{format:'webp',quality:94})
  rows.push({...page,hash:await save('page-'+width+'.webp',data)})
 }
 console.log(rows)
 await save('review.json',{version,rows,errors,outside,html:hash(markup)})
})
