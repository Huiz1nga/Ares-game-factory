import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const origin=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const batch=JSON.parse(await readFile(new URL('../library/covers/phase4.json',import.meta.url)))
const map=await (await fetch(origin+'/covers/index.json')).json()
for(const [id,r] of Object.entries(batch))assert.equal(map[id],r.source)
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1152,height:700}})
 await page.goto(origin+'/health')
 const cells=await page.evaluate(async rows=>{
  document.body.style='background:#161821;color:white;font:14px system-ui;display:grid;grid-template-columns:repeat(4,1fr);gap:8px'
  return Promise.all(rows.map(async ([id,r])=>{
   const el=document.createElement('div'),im=new Image(),label=document.createElement('div')
   label.textContent=id
   im.style='display:block;width:275px;height:127px;object-fit:contain;background:#1d2330'
   el.append(im,label);document.body.append(el)
   im.src='/covers/'+id+'.jpg'
   try{await im.decode()}catch{}
   return {id,width:im.naturalWidth,height:im.naturalHeight}
  }))
 },Object.entries(batch))
 const out='.local/phase4'
 await mkdir(out,{recursive:true})
 await page.screenshot({path:out+'/official.jpg',fullPage:true,quality:90})
 await writeFile(out+'/official.json',JSON.stringify({total:Object.keys(map).length,cells},null,2)+'\n')
 console.log('mapped',Object.keys(map).length,'checked',cells.length,'failed',cells.filter(c=>!c.width))
}finally{await browser.close()}
