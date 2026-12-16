// 可选审片。独立离屏绘制建议交接帧，任何旧片或封面都不会被写入。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'

const read=p=>readFileSync(new URL(p,import.meta.url))
const {rows}=JSON.parse(read('./comparison.json'))
const lines=JSON.parse(read('./proposed.json'))
const sources={}
for(const {engine,sourceSHA256} of rows){
  assert.ok(['drive','jump','fly','survive','traverse'].includes(engine))
  const bytes=read('../../../production/forge/'+engine+'/index.mjs')
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sourceSHA256)
  sources[engine]='data:text/javascript;base64,'+bytes.toString('base64')
}
const temp=fileURLToPath(new URL('./.local/',import.meta.url))
mkdirSync(temp,{recursive:true})
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  const requests=[]
  page.on('request',r=>{if(!r.url().startsWith('data:'))requests.push(r.url())})
  const jpeg=await page.evaluate(async ({rows,lines,sources})=>{
    const sheet=document.createElement('canvas'),c=document.createElement('canvas')
    sheet.width=1720;sheet.height=1550;c.width=960;c.height=540
    const g=sheet.getContext('2d'),ctx=c.getContext('2d')
    const text=(s,x,y,size,color,bold=400,align='left')=>{
      g.font=bold+' '+size+'px "Microsoft YaHei",sans-serif'
      g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y)
    }
    const white='#F5F5F2',muted='#ADB9CA',warm='#FFBF61',cool='#68DCD8'
    g.fillStyle='#0D141C';g.fillRect(0,0,sheet.width,sheet.height)
    text('造场出品    /    自动选段 · 建议接手帧',36,58,33,white,700)
    text('按推荐顺序排列    /    新片段内时间    ·    造场内部合成回放',1684,57,19,muted,400,'right')
    for(const {id,suggested:{position,takeover}} of rows){
      const {sig,runs,firstTick,stride}=lines[id]
      const [engine,world,feel,pattern,difficulty,seed,target]=sig.split('/')
      const {createScene}=await import(sources[engine])
      const scene=createScene({engine,world,feel,pattern,difficulty,seed:+seed,target:+target})
      let t=0
      const tick=firstTick+stride*Math.floor(takeover.seconds*30+.00001)
      for(const [mask,n] of runs){
        const key=Object.fromEntries(['left','right','up','down','action'].map((k,i)=>[k,!!(mask&1<<i)]))
        for(let j=0;j<n&&t<tick;j++,t++)scene.step(1/60,key)
        if(t===tick)break
      }
      if(t!==takeover.tick||scene.snapshot().score!==takeover.score||scene.snapshot().status!=='playing')throw Error(id)
      ctx.clearRect(0,0,960,540)
      scene.draw(ctx)
      const i=position-1,x=36+i%4*416,y=94+Math.floor(i/4)*290
      const title={drive:'驾驶',jump:'跳跃',fly:'滑翔',survive:'生存',traverse:'巡灯'}[engine]
      g.drawImage(c,x,y,400,225)
      text(String(position).padStart(2,'0')+'   '+title,x,y+255,19,cool,700)
      text(id,x+112,y+255,17,muted)
      text(takeover.seconds.toFixed(2)+' 秒     '+takeover.score+' 分',x+398,y+255,18,warm,600,'right')
    }
    return sheet.toDataURL('image/jpeg',.93).split(',')[1]
  },{rows,lines,sources})
  assert.deepEqual(requests,[])
  writeFileSync(new URL('./handoffs.jpg',import.meta.url),Buffer.from(jpeg,'base64'))
  console.log('离屏验证通过',rows.length,'帧，外部页面请求',requests.length)
}finally{await browser.close()}
