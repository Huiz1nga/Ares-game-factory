// 审片用并排对照，封面为录制首帧，转折和可接手状态均从录制画布直出。
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {posts} from './catalog.mjs'
import {work,output,sha} from './source.mjs'
import {plan} from '../../forge/all.mjs'

const {clips}=JSON.parse(readFileSync(join(output,'metadata.json')))
const cells=posts.map(({id,ids,options,caption},i)=>{
  const {cut,media,still,handoff,motion}=clips[i]
  const a=readFileSync(join(output,id+'.jpg')), b=readFileSync(new URL('./stills/'+id+'.png',import.meta.url))
  const play=readFileSync(new URL('./stills/'+id+'-play.png',import.meta.url))
  assert.equal(sha(play),handoff.sha256)
  assert.equal(sha(a),media[id+'.jpg'].sha256)
  assert.equal(sha(b),still.sha256)
  const tickOffset=t=>(Math.ceil((t-cut.firstTick)*100/60)/100).toFixed(2)
  return {id,manual:options.picks[0].startsWith('@'),title:plan(ids,options).title,caption,duration:cut.seconds.toFixed(2),
    seconds:tickOffset(handoff.tick),heroFrame:(still.tick-cut.firstTick)/2,playFrame:(handoff.tick-cut.firstTick)/2,
    from:motion.startScore,to:motion.endScore,play:play.toString('base64'),a:a.toString('base64'),b:b.toString('base64')}
})
mkdirSync(work,{recursive:true})
process.env.TMPDIR=process.env.TEMP=process.env.TMP=work
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  const jpeg=await page.evaluate(async cells=>{
    const c=document.createElement('canvas'),g=c.getContext('2d')
    const w=384,h=216,gap=14,margin=36,step=300
    c.width=2*margin+3*w+2*gap;c.height=118+cells.length*step
    const text=(s,x,y,size,color,bold=400,align='left')=>{
      g.font=bold+' '+size+'px "Microsoft YaHei",sans-serif'
      g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y)
    }
    const white='#FAFAF7',muted='#ACB7CB',warm='#FFCB7B',cool='#74E0C5'
    g.fillStyle='#101721';g.fillRect(0,0,c.width,c.height)
    text('造场出品   /   实机短片第六季',margin,53,31,white,700)
    text('内部合成回放    ·    1280 × 720    /    30 帧每秒',c.width-margin,49,18,muted,400,'right')
    for(const [i,title] of ['开场封面','转折画面','可接手画面'].entries()){
      const x=margin+(w+gap)*i
      g.fillStyle=[muted,warm,cool][i]
      g.fillRect(x,83,4,16)
      text(title,x+12,98,17,g.fillStyle,700)
    }
    for(const [i,o] of cells.entries()){
      const y=118+i*step,x=margin
      text(o.id.slice(-2)+'   '+o.title,x,y+23,20,cool,700)
      text(o.caption,x+221,y+23,22,white,700)
      if(o.manual)text('作者改编',x+2*(w+gap),y+23,17,warm,700)
      text(o.from+' 分 → '+o.to+' 分',c.width-margin,y+23,18,white,400,'right')
      for(const [j,uri] of ['jpeg;base64,'+o.a,'png;base64,'+o.b,'png;base64,'+o.play].entries()){
        const img=new Image()
        img.src='data:image/'+uri
        await img.decode()
        g.drawImage(img,x+(w+gap)*j,y+36,w,h)
      }
      text('成片  '+o.duration+' 秒',x,y+277,17,muted)
      text('转折  F'+o.heroFrame+'    /    '+(Math.ceil(o.heroFrame*100/30)/100).toFixed(2)+' 秒',x+w+gap,y+277,17,warm)
      text('接手  F'+o.playFrame+'    /    '+o.seconds+' 秒',x+2*(w+gap),y+277,17,cool)
    }
    return c.toDataURL('image/jpeg',.93).split(',')[1]
  },cells)
  writeFileSync(new URL('./contact.jpg',import.meta.url),Buffer.from(jpeg,'base64'))
}finally{await browser.close()}
