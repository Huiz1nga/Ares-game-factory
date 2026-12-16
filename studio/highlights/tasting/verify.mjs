// 离线检查每个 MP4 显示时间与 RGB 画面，再并排播放和定位海报帧。
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {tastings} from './manifest.mjs'
import {replay,root,sha,work,paths} from './replay.mjs'
import {gameSource} from '../../forge/embed.mjs'
const locate=rel=>fileURLToPath(root(rel))
function exec(cmd,args){
  return execFileSync(cmd,args,{windowsHide:true,maxBuffer:16*1024*1024})
}
function probe(path){
  const info=JSON.parse(exec('ffprobe',['-v','error','-threads','3','-show_streams','-show_frames',
    '-show_entries','frame=best_effort_timestamp_time:stream=codec_name,width,height,avg_frame_rate,r_frame_rate,duration,pix_fmt,nb_frames,color_space','-of','json',path]))
  assert.equal(info.streams.length,1)
  const s=info.streams[0]
  assert.deepEqual([s.width,s.height],[960,540])
  return {s,t:info.frames.map(f=>Number(f.best_effort_timestamp_time))}
}
function faststart(data){
  const boxes=[]
  for(let i=0;i<data.length;){
    const size=data.readUInt32BE(i)
    assert.ok(size>=8&&i+size<=data.length)
    boxes.push(data.toString('ascii',i+4,i+8))
    i+=size
  }
  assert.ok(boxes.includes('moov')&&boxes.indexOf('moov')<boxes.indexOf('mdat'))
}
const pixels=160*90*3
function rgb(path){
  return exec('ffmpeg',['-hide_banner','-v','error','-xerror','-nostdin','-threads','3','-filter_threads','1','-i',path,
    '-vf','format=rgb24,scale=160:90:flags=area,format=rgb24','-fps_mode','passthrough','-threads','1','-f','rawvideo','pipe:1'])
}
function difference(a,b){
  let sum=0
  for(let j=0;j<a.length;j++)sum+=Math.abs(a[j]-b[j])
  return sum/a.length
}
// 读工作台的独立模块，不从录制用 HTML 或 MP4 取验证画面。
async function renderReference(page,config,timeline,posterFrame){
  const read=u=>readFileSync(u,'utf8'),data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
  const src=read(root('../../../production/forge/'+config.engine+'/index.mjs'))
  const url=data(await gameSource(src,config,read,data))
  const {logical,steps}=timeline
  return page.evaluate(async({config,url,logical,steps,posterFrame})=>{
    const {createScene}=await import(url)
    const actions=logical.map(m=>Object.fromEntries(['left','right','up','down','action'].map((k,i)=>[k,!!(m&1<<i)])))
    function scene(c){
      const game=createScene(c),canvas=document.createElement('canvas')
      canvas.width=960;canvas.height=540
      const ctx=canvas.getContext('2d',{willReadFrequently:true,alpha:false})
      let n=0
      return frame=>{
        while(n<steps[frame*2])game.step(1/60,actions[n++])
        game.draw(ctx)
        const d=ctx.getImageData(0,0,960,540).data
        const row=new Uint8Array(160*90*3)
        let cell=0
        for(let y=0;y<540;y+=6)for(let x=0;x<960;x+=6){
          let r=0,g=0,b=0
          for(let v=0;v<6;v++){
            let k=4*((y+v)*960+x)
            for(let u=0;u<6;u++,k+=4){r+=d[k];g+=d[k+1];b+=d[k+2]}
          }
          row[cell++]=Math.round(r/36);row[cell++]=Math.round(g/36);row[cell++]=Math.round(b/36)
        }
        return btoa(String.fromCharCode(...row))
      }
    }
    const draw=scene(config),rows=[]
    for(let f=0;f*2<steps.length;f++)rows.push(draw(f))
    if(!config.grade)return {rows}
    // 仅作证据，去掉取色或去掉全部画法的帧不会送入成片。
    const {grade,...plain}=config
    const {look,...base}=plain
    return {rows,ungraded:scene(plain)(posterFrame),unpainted:scene(base)(posterFrame)}
  },{config,url,logical,steps,posterFrame})
}

function frameAt(data,i){return data.subarray(i*pixels,(i+1)*pixels)}
function changed(a,b){
  let n=0
  for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>20)n++
  return n/a.length
}
function scan(mp4,poster,p,reference){
  const video=rgb(mp4),jpg=rgb(poster)
  faststart(readFileSync(mp4))
  assert.equal(probe(poster).s.codec_name,'mjpeg')
  const {s,t}=probe(mp4)
  assert.deepEqual([s.codec_name,s.pix_fmt,s.color_space,s.avg_frame_rate,s.r_frame_rate],['h264','yuv420p','bt709','30/1','30/1'])
  assert.equal(Number(s.nb_frames),p.frames)
  assert.equal(t.length,p.frames)
  assert.ok(Math.abs(Number(s.duration)-p.frames/30)<.00001)
  assert.ok(t.every((pt,j)=>Math.abs(pt-j/30)<.00001))
  assert.equal(video.length,pixels*p.frames)
  assert.equal(jpg.length,pixels)
  assert.equal(reference.rows.length,p.frames)
  const posterError=difference(frameAt(video,p.posterFrame),jpg)
  assert.ok(posterError<4,p.id+' 海报不是指定帧 '+posterError)
  let peak=0,dynamic=0,minRange=255
  for(let i=0;i<p.frames;i++){
    const target=Buffer.from(reference.rows[i],'base64')
    const actual=frameAt(video,i)
    assert.equal(target.length,pixels)
    peak=Math.max(peak,difference(actual,target))
    let lo=255,hi=0
    for(const v of actual){if(v<lo)lo=v;if(v>hi)hi=v}
    minRange=Math.min(minRange,hi-lo)
    if(i>0&&difference(actual,frameAt(video,i-1))>.05)dynamic++
  }
  assert.ok(peak<4,p.id+' 独立重绘误差 '+peak)
  assert.ok(minRange>45&&dynamic>12,p.id+' 缺少动态')
  const metrics={posterError,peak,dynamic,minRange,frames:t.length}
  if(reference.ungraded){
    const raw=Buffer.from(reference.rows[p.posterFrame],'base64')
    metrics.gradeContribution=difference(raw,Buffer.from(reference.ungraded,'base64'))
    assert.ok(metrics.gradeContribution>1.5,p.id+' 画法不变，取色作用过小 '+metrics.gradeContribution)
    metrics.brushContribution=difference(Buffer.from(reference.ungraded,'base64'),Buffer.from(reference.unpainted,'base64'))
    assert.ok(metrics.brushContribution>1.5,p.id+' 画法作用过小 '+metrics.brushContribution)
  }
  return {video,jpg,metrics}
}

async function playPair(page,item,p){
  const files=paths.flatMap(side=>[locate(item[side].video),locate(item[side].poster)])
  await page.setInputFiles('input',files)
  const data=await page.evaluate(async({time})=>{
    const urls=Array.from(document.querySelector('input').files,f=>URL.createObjectURL(f))
    const lanes=[0,2].map(i=>{
      const video=document.createElement('video'),image=new Image()
      video.width=320;video.height=180;video.muted=true;video.playsInline=true
      video.src=urls[i];image.src=urls[i+1]
      document.body.append(video)
      const frame=()=>new Promise(r=>video.requestVideoFrameCallback((_,m)=>r(m.mediaTime)))
      return {video,image,frame}
    })
    let timer
    try{
      const test=async()=>{
        const first=lanes.map(l=>l.frame())
        await Promise.all(lanes.map(l=>l.video.play()))
        const starts=await Promise.all(first)
        const next=await Promise.all(lanes.map(l=>l.frame()))
        lanes.forEach(l=>l.video.pause())
        const seek=lanes.map(l=>l.frame())
        lanes.forEach(l=>{l.video.currentTime=time})
        const pts=await Promise.all(seek)
        return Promise.all(lanes.map(async({video,image},i)=>{
          await image.decode()
          const c=document.createElement('canvas')
          c.width=960;c.height=540
          const g=c.getContext('2d',{willReadFrequently:true})
          const get=e=>{g.drawImage(e,0,0);return g.getImageData(0,0,960,540).data}
          const a=get(video),b=get(image)
          let d=0
          for(let j=0;j<a.length;j++)if(j%4!==3)d+=Math.abs(a[j]-b[j])
          return {first:starts[i],next:next[i],seek:pts[i],duration:video.duration,
            error:d/(960*540*3),width:video.videoWidth,height:video.videoHeight}
        }))
      }
      return await Promise.race([test(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('并排播放超时')),9000)})])
    }finally{
      clearTimeout(timer)
      for(const {video} of lanes){video.pause();video.removeAttribute('src');video.load();video.remove()}
      urls.forEach(url=>URL.revokeObjectURL(url))
    }
  // 在帧显示区间中点定位，避免容器微秒舍入落入前一帧。下方仍核对实际呈现帧号。
  },{time:(p.posterFrame+.5)/30})
  for(const side of data){
    assert.deepEqual([side.width,side.height],[960,540])
    assert.ok(side.next>side.first&&Math.abs(side.duration-p.duration)<.002)
    assert.equal(Math.round(side.seek*30),p.posterFrame)
    assert.ok(side.error<9,p.id+' 并排定位帧与海报颜色差异过大 '+side.error)
  }
  return data
}

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
mkdirSync(work,{recursive:true})
const temp=mkdtempSync(join(work,'verify-'))
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
const results=[],errors=[],unique=new Set()
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!/^(blob:|data:)/.test(r.url()))errors.push('意外请求')})
  await page.setContent('<input type="file" multiple>')
  const verified=await replay()
  for(const [i,item] of tastings.entries()){
    const {segment:p,lanes,videos}=verified[i]
    const scans=[]
    for(const [j,k] of paths.entries()){
      const reference=await renderReference(page,lanes[j].config,videos[j],p.posterFrame)
      scans.push(scan(locate(item[k].video),locate(item[k].poster),p,reference))
      for(const f of [item[k].video,item[k].poster])unique.add(sha(readFileSync(root(f))))
    }
    const [a,b]=scans
    const startDifference=difference(frameAt(a.video,0),frameAt(b.video,0))
    const posterChange=changed(a.jpg,b.jpg)
    let peakChange=0
    for(let f=0;f<p.frames;f++)peakChange=Math.max(peakChange,changed(frameAt(a.video,f),frameAt(b.video,f)))
    if(item.kind==='feel')assert.ok(startDifference<2)
    if(item.index===1)assert.ok(startDifference>3)
    assert.ok(posterChange>.01&&peakChange>.02,item.id+' 画面差异过小 '+posterChange+' '+peakChange)
    const playback=await playPair(page,item,p)
    results.push({id:item.id,framesPerSide:p.frames,startDifference,posterChange,peakChange,pictures:scans.map(l=>l.metrics),playback})
    console.log(p.id,p.frames+'f × 2','max RGB error',Math.max(...scans.map(l=>l.metrics.peak)).toFixed(2),
      'poster difference',(posterChange*100).toFixed(1)+'%')
  }
  assert.equal(unique.size,tastings.length*4)
  assert.deepEqual(errors,[])
  const report={internal:true,humanEvidence:false,browser:browser.version(),externalRequests:0,
    replaysSha256:sha(readFileSync(root('./replays.json'))),manifestHash:sha(JSON.stringify(tastings)),
    frames:results.reduce((n,r)=>n+r.framesPerSide*2,0),results}
  if(process.argv.includes('--save'))writeFileSync(root('./checks.json'),JSON.stringify(report,null,2)+'\n')
  console.log('PASS',results.length,'pairs',report.frames,'decoded frames')
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(work,'verify-')))
  rmSync(temp,{recursive:true,force:true,maxRetries:3})
}
