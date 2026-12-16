// 第一列只解码原片，第二、三列使用成片海报，标题与结果取自同一份页面清单。
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {work,root,hash,sha} from './source.mjs'
import {ledger} from './replay.mjs'
import {stories} from './manifest.mjs'

const proof=JSON.parse(readFileSync(root('./checks.json')))
assert.equal(proof.manifestHash,hash(stories))
assert.equal(proof.replaysSha256,sha(readFileSync(root('./replays.json'))))
const cells=stories.map(({id,prompt,a,b},i)=>{
  const p=ledger.pairs[i]
  assert.equal(id,p.id)
  const original=execFileSync('ffmpeg',['-nostdin','-hide_banner','-v','error','-threads','2','-i',fileURLToPath(root(p.source.original)),
    '-filter_threads','1','-vf','select=eq(n\\,'+p.frame+')','-frames:v','1','-q:v','2','-f','image2pipe','-c:v','mjpeg','pipe:1'],
    {windowsHide:true,maxBuffer:1500000})
  const posters=[a,b].map(s=>{
    const file=readFileSync(root(s.poster))
    assert.equal(sha(file),p.media[s.poster.split('/').pop()].sha256)
    return file
  })
  return {id,prompt,a,b,frame:p.frame,tick:p.tick,duration:p.duration.toFixed(2),posterFrame:p.posterFrame,
    images:[original,...posters].map(x=>x.toString('base64'))}
})
mkdirSync(work,{recursive:true})
process.env.TMPDIR=process.env.TEMP=process.env.TMP=work
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  for(let part=0;part<2;part++){
    const data=await page.evaluate(async({part,items})=>{
      const c=document.createElement('canvas'),g=c.getContext('2d')
      const w=352,h=198,gap=16,margin=30,row=292
      c.width=margin*2+w*3+gap*2;c.height=92+row*items.length
      g.fillStyle='#101720';g.fillRect(0,0,c.width,c.height)
      const ink='#F5F7FB',paper='#AEBBD1',aqua='#78E4C5',sun='#FFCF7C'
      function label(value,x,y,color,size,weight=500,max=600){
        g.font=weight+' '+size+'px "Microsoft YaHei",sans-serif'
        while(size>13&&g.measureText(value).width>max)g.font=weight+' '+(--size)+'px "Microsoft YaHei",sans-serif'
        if(g.measureText(value).width>max)throw Error('文字过长 '+value)
        g.fillStyle=color
        g.fillText(value,x,y)
      }
      label('造场出品    /    这一步，换你会怎么选？',margin,46,ink,28,700)
      label('左图为原片接手帧     ·     右侧两图为同一时刻的实机分支',598,45,paper,17,400,448)
      label((part+1)+' / 2',1060,46,aqua,20,700)
      for(const [i,s] of items.entries()){
        const y=75+i*row
        g.fillStyle='#2D3C4D';g.fillRect(margin,y,3*w+2*gap,1)
        label(s.id.slice(-2),margin,y+33,paper,19,700)
        label(s.prompt,margin+36,y+33,ink,19,700,w-36)
        for(let j=0;j<3;j++){
          const img=new Image()
          img.src='data:image/jpeg;base64,'+s.images[j]
          await img.decode()
          const x=margin+(w+gap)*j
          g.drawImage(img,x,y+48,w,h)
          if(!j){
            label('原片  F'+s.frame+'    /    对照  '+s.duration+' 秒    /    海报  F'+s.posterFrame,x,y+275,paper,15,500,w)
            continue
          }
          const side=j===1?s.a:s.b
          label((j===1?'A':'B')+'     '+side.title,x,y+33,j===1?aqua:sun,19,700,w)
          label(side.outcome,x,y+275,ink,16,500,w)
        }
      }
      return c.toDataURL('image/jpeg',.95).split(',')[1]
    },{items:cells.slice(part*7,(part+1)*7),part})
    writeFileSync(root('./compare-'+(part+1)+'.jpg'),Buffer.from(data,'base64'))
  }
}finally{await browser.close()}
