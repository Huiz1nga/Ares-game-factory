// 审片用并排对照，每条左侧为原首帧封面，右侧为录制过程的画布直出。
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {posts} from './catalog.mjs'
import {work,output,sha} from './source.mjs'
import {plan} from '../../forge/extended.mjs'

const {clips}=JSON.parse(readFileSync(join(output,'metadata.json')))
const cells=posts.map(({id,ids,options,caption},i)=>{
  const {cut,media,still}=clips[i]
  const a=readFileSync(join(output,id+'.jpg')), b=readFileSync(new URL('./stills/'+id+'.png',import.meta.url))
  assert.equal(sha(a),media[id+'.jpg'].sha256)
  assert.equal(sha(b),still.sha256)
  return {id,title:plan(ids,options).title,caption,duration:cut.seconds.toFixed(2),
    time:((still.tick-cut.firstTick)/60).toFixed(2),a:a.toString('base64'),b:b.toString('base64')}
})
mkdirSync(work,{recursive:true})
process.env.TMPDIR=process.env.TEMP=process.env.TMP=work
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  const jpeg=await page.evaluate(async cells=>{
    const c=document.createElement('canvas'),g=c.getContext('2d')
    c.width=1728;c.height=1390
    const text=(s,x,y,size,color,bold=400,align='left')=>{
      g.font=bold+' '+size+'px "Microsoft YaHei",sans-serif'
      g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y)
    }
    const white='#F5F5F2',muted='#ADB9CA',warm='#FFBF61',cool='#68DCD8'
    g.fillStyle='#0D141C';g.fillRect(0,0,c.width,c.height)
    text('造场出品    /    实机短片第二季',40,58,32,white,700)
    text('每组左图为开场，右图为转折    ·    内部合成回放    /    30 帧每秒',1688,57,19,muted,400,'right')
    for(const [i,o] of cells.entries()){
      const x=40+840*(i%2),y=96+Math.floor(i/2)*320
      const color=i%2?warm:cool
      text(o.id.slice(-2)+'    '+o.title,x,y+21,20,color,700)
      text(o.caption,x+165,y+21,22,white,700)
      for(const [j,uri] of ['jpeg;base64,'+o.a,'png;base64,'+o.b].entries()){
        const img=new Image()
        img.src='data:image/'+uri
        await img.decode()
        g.drawImage(img,x+408*j,y+38,400,225)
      }
      text('成片  '+o.duration+' 秒',x,y+289,17,muted)
      text('片内  '+o.time+' 秒',x+408,y+289,17,muted)
    }
    return c.toDataURL('image/jpeg',.93).split(',')[1]
  },cells)
  writeFileSync(new URL('./contact.jpg',import.meta.url),Buffer.from(jpeg,'base64'))
}finally{await browser.close()}
