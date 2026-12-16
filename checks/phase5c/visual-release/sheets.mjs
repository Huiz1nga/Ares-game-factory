// Local review boards are assembled from screenshots, without loading the workshop again.
import {createRequire} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const label=process.argv[2]||'reviewed'
assert.match(label,/^[\w-]+$/)
const dir=new URL('../../../.local/visual-release/'+label+'/',import.meta.url)
const report=JSON.parse(await readFile(new URL('review.json',dir)))
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true,args:['--disable-background-networking']})
try{
 const page=await browser.newPage()
 for(const size of report.sizes)for(const mode of ['ready','run']){
  const rows=report.cases.filter(c=>c.width===size)
  if(!rows.length)continue
  const images=await Promise.all(rows.map(async r=>({
    tile:r.engine+' · '+r.title,src:'data:image/png;base64,'+(await readFile(new URL(r[mode].frame,dir))).toString('base64')
  })))
  const jpg=await page.evaluate(async rows=>{
    const frames=await Promise.all(rows.map(async r=>{
      const i=new Image();i.src=r.src;await i.decode();return i
    }))
    const c=document.createElement('canvas')
    const w=350,h=Math.ceil(Math.max(...frames.map(i=>Math.min(1,w/i.width)*i.height)))+30
    c.width=(w+8)*3;c.height=h*Math.ceil(frames.length/3)
    const ctx=c.getContext('2d')
    ctx.fillStyle='#1e292e';ctx.fillRect(0,0,c.width,c.height)
    ctx.font='bold 15px "Microsoft YaHei UI",sans-serif'
    ctx.fillStyle='#e2e8e9'
    ctx.imageSmoothingQuality='high'
    frames.forEach((img,n)=>{
      const x=4+(w+8)*(n%3),y=Math.floor(n/3)*h,d=Math.min(1,w/img.width)
      ctx.fillText(rows[n].tile,x+2,y+18)
      ctx.drawImage(img,x+(w-img.width*d)/2,y+24,img.width*d,img.height*d)
    })
    return c.toDataURL('image/jpeg',.94).split(',')[1]
  },images)
  await writeFile(new URL(size+'-'+mode+'.jpg',dir),Buffer.from(jpg,'base64'))
 }
}finally{await browser.close()}


