// 直接解码本季 MP4，按 320 像素宽检查每条至少两组动作前后画面。无外部资源或服务。
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {output,work,sha} from './source.mjs'

const pairs={
  'clip-31':[['左侧回球被接住',397,477],['改打右侧空当',655,739]],
  'clip-32':[['添炉',173,191],['一炉两块糕',219,245]],
  'clip-33':[['光里现形，退回原处',250,264],['到达左侧信箱，投递',450,506]],
  'clip-34':[['敲错轨，能量减一',263,285],['接上第三、四拍，回能',423,473]],
  'clip-35':[['敲西窗，走错了',190,260],['改敲东窗，拿到线索',354,428]],
  'clip-36':[['第一球进右侧',130,210],['第二球进左侧',390,470]],
  'clip-37':[['换入森冠',214,242],['打星焰，完成三连',322,360]],
  'clip-38':[['选双收术出发',418,446],['起跳施放，星果同收',464,502]],
  'clip-39':[['建成第四座楼',1181,1221],['花八枚币开双产',1301,1341]],
  'clip-40':[['收三颗青梨',50,62],['蓝莓连五颗，多拿一分',218,230]],
  'clip-41':[['第二栋住宅入住',184,240],['补公园，入住人数翻倍',308,326]],
  'clip-42':[['穿上门，踩二号',211,247],['过下门，踩三号',315,389]],
}
const {clips}=JSON.parse(readFileSync(join(output,'metadata.json')))
assert.deepEqual(Object.keys(pairs),clips.map(r=>r.id))
const w=320,h=180,bytes=w*h*3
const sheets=[],results=[]
for(const {id,media,cut} of clips){
  const path=join(output,id+'.mp4'),hash=sha(readFileSync(path))
  assert.equal(hash,media[id+'.mp4'].sha256)
  const frames=pairs[id].flatMap(([,a,b])=>[a,b]).map(t=>(t-cut.firstTick)/cut.stride)
  assert.ok(frames.length===4&&frames.every((f,i)=>Number.isInteger(f)&&f>=0&&f<cut.frames&&(!i||f>frames[i-1])))
  const filter=frames.map(f=>'eq(n\\,'+f+')').join('+')
  const data=execFileSync('ffmpeg',['-hide_banner','-nostdin','-v','error','-xerror','-threads','2','-filter_threads','1','-i',path,
    '-vf','select='+filter+',scale=320:180:flags=area:in_color_matrix=bt709,format=rgb24',
    '-fps_mode','passthrough','-threads','1','-f','rawvideo','pipe:1'],{windowsHide:true,maxBuffer:4*bytes+16384})
  assert.equal(data.length,bytes*4)
  const shots=frames.map((_,i)=>data.subarray(i*bytes,(i+1)*bytes))
  const actions=pairs[id].map(([name],i)=>{
    const [a,b]=shots.slice(i*2,i*2+2)
    let n=0
    for(let j=0;j<bytes;j+=3){
      const d=Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])
      if(d>3*24)n++
    }
    // 只筛出几乎相同的画面，动作含义另由整局快照和人工审片核对。
    const fraction=n/(w*h)
    assert.ok(fraction>.005,id+' 变化过小 '+name+' '+fraction)
    return {name,fromFrame:frames[2*i],toFrame:frames[2*i+1],changedFraction:fraction}
  })
  results.push({id,sha256:hash,actions})
  sheets.push({id,actions,images:shots.map(a=>a.toString('base64'))})
}
mkdirSync(work,{recursive:true})
process.env.TMPDIR=process.env.TEMP=process.env.TMP=work
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  const files={}
  for(let n=0;n<2;n++){
    const jpeg=await page.evaluate(({w,h,n,items})=>{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
      canvas.width=1384;canvas.height=1450
      ctx.fillStyle='#101721';ctx.fillRect(0,0,canvas.width,canvas.height)
      function text(s,x,y,size,color='#EEF1F5',weight=500){
        ctx.fillStyle=color
        ctx.font=weight+' '+size+'px "Microsoft YaHei",sans-serif'
        ctx.fillText(s,x,y)
      }
      text('造场出品    /    第四季手机尺寸审片    '+(n+1)+' / 2',28,44,25,'#FFFFFF',700)
      text('每组从左到右为动作前后    ·    视频解码画面 320 × 180',894,44,18,'#B8C5D8')
      for(const [i,o] of items.entries()){
        const top=70+i*229
        for(const [j,a] of o.actions.entries()){
          const x=28+j*680
          text(o.id.slice(-2)+(j?' B':' A'),x,top+25,17,j?'#FAC875':'#74E0C5',700)
          text(a.name,x+62,top+25,18,'#F6F8FC',700)
          text('F'+a.fromFrame+'  →  F'+a.toFrame,x+500,top+25,16,'#A9B7CC')
        }
        for(const [j,image] of o.images.entries()){
          const data=ctx.createImageData(w,h),binary=atob(image)
          for(let src=0,k=0;src<binary.length;src+=3,k+=4){
            data.data[k]=binary.charCodeAt(src)
            data.data[k+1]=binary.charCodeAt(src+1)
            data.data[k+2]=binary.charCodeAt(src+2)
            data.data[k+3]=255
          }
          ctx.putImageData(data,28+680*Math.floor(j/2)+(j%2)*328,top+36)
        }
      }
      return canvas.toDataURL('image/jpeg',.95).split(',')[1]
    },{w,h,n,items:sheets.slice(6*n,6*n+6)})
    const path='mobile-'+(n+1)+'.jpg',bitmap=Buffer.from(jpeg,'base64')
    files[path]=sha(bitmap)
    writeFileSync(new URL('./'+path,import.meta.url),bitmap)
  }
  writeFileSync(new URL('./mobile.json',import.meta.url),JSON.stringify({
    width:w,height:h,deviceTest:false,files,results
  },null,2)+'\n')
  console.log('PASS',results.length*2,'action pairs, width',w)
}finally{await browser.close()}
