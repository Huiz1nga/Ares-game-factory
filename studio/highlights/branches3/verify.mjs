// 逐帧重绘、检查同一原片切点，离线并排播放与同秒定位。
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {stories} from './manifest.mjs'
import {ledger,replay} from './replay.mjs'
import {root,hash,sha,work,paths,prepare} from './source.mjs'
const locate=rel=>fileURLToPath(root(rel))
function exec(cmd,args){
  return execFileSync(cmd,args,{windowsHide:true,maxBuffer:6*1024*1024})
}
function probe(path){
  const info=JSON.parse(exec('ffprobe',['-v','error','-threads','3','-show_streams','-show_frames',
    '-show_entries','frame=best_effort_timestamp_time:stream=codec_name,width,height,avg_frame_rate,r_frame_rate,duration,pix_fmt,nb_frames,color_space','-of','json',path]))
  assert.equal(info.streams.length,1)
  const s=info.streams[0]
  assert.deepEqual([s.width,s.height],[1280,720])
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
const pixels=160*90
function grayscale(path){
  return exec('ffmpeg',['-hide_banner','-v','error','-xerror','-nostdin','-threads','3','-filter_threads','1','-i',path,
    '-vf','scale=160:90:flags=area:out_range=full:out_color_matrix=bt709,format=yuv444p,extractplanes=y','-fps_mode','passthrough','-threads','1','-f','rawvideo','pipe:1'])
}
function difference(a,b){
  let sum=0
  for(let j=0;j<a.length;j++)sum+=Math.abs(a[j]-b[j])
  return sum/a.length
}
async function renderReference(page,{config,cut,moduleURL,runs}){
  return page.evaluate(async ({config,cut,moduleURL,runs})=>{
    const {createScene}=await import(moduleURL)
    const game=createScene(config),out=[],canvas=document.createElement('canvas')
    canvas.width=1280;canvas.height=720
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.scale(4/3,4/3)
    const row=new Uint8Array(160*90)
    let tick=0
    for(const [mask,count] of runs){
      const input=Object.fromEntries(['left','right','up','down','action'].map((k,i)=>[k,!!(mask&1<<i)]))
      for(let n=0;n<count;n++){
        game.step(1/60,input)
        if(++tick<cut.firstTick||(tick-cut.firstTick)%cut.stride!==0)continue
        game.draw(ctx)
        const d=ctx.getImageData(0,0,1280,720).data
        let cell=0
        for(let y=0;y<720;y+=8)for(let x=0;x<1280;x+=8){
          let sum=0
          for(let v=0;v<8;v++){
            let k=4*((y+v)*1280+x)
            for(let u=0;u<8;u++,k+=4)sum+=.2126*d[k]+.7152*d[k+1]+.0722*d[k+2]
          }
          row[cell++]=Math.round(sum/64)
        }
        out.push(btoa(String.fromCharCode(...row)))
        if(tick===cut.lastTick)return out
      }
    }
    throw Error('未到片尾')
  },{config,cut,moduleURL,runs})
}


function frameAt(data,i){return data.subarray(i*pixels,(i+1)*pixels)}
function changed(a,b){
  let n=0
  for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>20)n++
  return n/a.length
}
function scan(mp4,poster,p,reference){
  const video=grayscale(mp4),jpg=grayscale(poster)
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
  assert.equal(reference.length,p.frames)
  const posterError=difference(frameAt(video,p.posterFrame),jpg)
  assert.ok(posterError<4,p.id+' 海报不是指定帧 '+posterError)
  let peak=0,dynamic=0,minRange=255
  for(let i=0;i<p.frames;i++){
    const target=Buffer.from(reference[i],'base64')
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
  return {video,jpg,metrics:{posterError,peak,dynamic,minRange,frames:t.length}}
}

async function playPair(page,story,p){
  const files=paths.flatMap(side=>[locate(story[side].video),locate(story[side].poster)])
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
          c.width=1280;c.height=720
          const g=c.getContext('2d',{willReadFrequently:true})
          const get=e=>{g.drawImage(e,0,0);return g.getImageData(0,0,1280,720).data}
          const a=get(video),b=get(image)
          let d=0
          for(let j=0;j<a.length;j++)if(j%4!==3)d+=Math.abs(a[j]-b[j])
          return {first:starts[i],next:next[i],seek:pts[i],duration:video.duration,
            error:d/(1280*720*3),width:video.videoWidth,height:video.videoHeight}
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
    assert.deepEqual([side.width,side.height],[1280,720])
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
  for(const [i,story] of stories.entries()){
    const branch=await replay(story.id)
    const {segment,config,moduleURL,lead}=await prepare(story)
    const {media,...p}=ledger.pairs[i]
    assert.deepEqual(segment,p)
    const cut={firstTick:p.tick,lastTick:p.tick+p.steps,stride:2}
    const old=frameAt(grayscale(locate(p.source.original)),p.frame)
    assert.equal(old.length,pixels)
    const lanes=[]
    for(const side of paths){
      const runs=lead.concat(p.branches[side].runs)
      const reference=await renderReference(page,{config,cut,moduleURL,runs})
      const lane=scan(locate(story[side].video),locate(story[side].poster),p,reference)
      lane.metrics.originalError=difference(old,frameAt(lane.video,0))
      assert.ok(lane.metrics.originalError<4,story.id+' 与原片接手帧不符 '+lane.metrics.originalError)
      lanes.push(lane)
    }
    for(const file of Object.values(media))unique.add(file.sha256)
    const [a,b]=lanes
    const startError=difference(frameAt(a.video,0),frameAt(b.video,0))
    const posterChange=changed(a.jpg,b.jpg)
    assert.ok(startError<2&&posterChange>.005,p.id+' 首帧不符或对照差异过小 '+startError+' '+posterChange)
    let peakChange=0,commonPeak=0
    for(let f=0;f<p.frames;f++){
      const l=frameAt(a.video,f),r=frameAt(b.video,f)
      if(2*f<p.firstDifferentInput)commonPeak=Math.max(commonPeak,difference(l,r))
      else peakChange=Math.max(peakChange,changed(l,r))
    }
    assert.ok(commonPeak<2&&peakChange>.01)
    const playback=await playPair(page,story,p)
    results.push({id:story.id,framesPerSide:p.frames,startError,commonPeak,posterChange,peakChange,
      pictures:lanes.map(l=>l.metrics),playback,branch})
    console.log(p.id,p.frames+'f × 2','source MAE',Math.max(...lanes.map(l=>l.metrics.originalError)).toFixed(2),
      'poster difference',(posterChange*100).toFixed(1)+'%')
  }
  assert.equal(unique.size,stories.length*4)
  assert.deepEqual(errors,[])
  const report={internal:true,humanEvidence:false,browser:browser.version(),externalRequests:0,
    replaysSha256:sha(readFileSync(root('./replays.json'))),manifestHash:hash(stories),
    frames:results.reduce((n,r)=>n+r.framesPerSide*2,0),results}
  if(process.argv.includes('--save'))writeFileSync(root('./checks.json'),JSON.stringify(report,null,2)+'\n')
  console.log('PASS',results.length,'pairs',report.frames,'decoded frames')
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(work,'verify-')))
  rmSync(temp,{recursive:true,force:true,maxRetries:3})
}
