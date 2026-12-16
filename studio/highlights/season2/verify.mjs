// 沿用首季 reels/verify.mjs 的媒体检查，增加时间轴全帧复核、接手和真实场景对照。
import {checkTimeline} from './replay.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile,writeFile,mkdir,mkdtemp,rm} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {sources,output,work,sha,hz,fps,timelineOf} from './source.mjs'

const bytes=await readFile(join(output,'metadata.json'))
const meta=JSON.parse(bytes)
const timeline=await readFile(new URL('./timeline.json',import.meta.url))
const timelineData=JSON.parse(timeline)
const expected=await sources()
assert.deepEqual(timelineData,Object.fromEntries(expected.map(e=>[e.recipe.id,timelineOf(e)])))
assert.equal(meta.format,'zaochang/reels/1')
assert.deepEqual([meta.clips.length,meta.width,meta.height,meta.hz,meta.fps,meta.synthetic,meta.humanEvidence],[8,960,540,60,30,true,false])
const report={metadataSha256:sha(bytes),timelineSha256:sha(timeline),synthetic:true,humanEvidence:false,frames:0,videoBytes:0,posterBytes:0,checks:[]}
function exec(cmd,args){
  return execFileSync(cmd,args,{windowsHide:true,maxBuffer:6*1024*1024})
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
const pixels=160*90
function grayscale(path){
  return exec('ffmpeg',['-hide_banner','-v','error','-xerror','-nostdin','-threads','3','-filter_threads','1','-i',path,
    '-vf','scale=160:90:flags=area:out_range=full,format=gray','-fps_mode','passthrough','-threads','1','-f','rawvideo','pipe:1'])
}
function difference(a,b){
  let sum=0
  for(let j=0;j<a.length;j++)sum+=Math.abs(a[j]-b[j])
  return sum/a.length
}
function inspectFrames(mp4,jpg,count,stillPath,stillFrame){
  const decoded=grayscale(mp4),poster=grayscale(jpg)
  assert.equal(decoded.length,count*pixels)
  assert.equal(poster.length,pixels)
  const frame=i=>decoded.subarray(i*pixels,(i+1)*pixels)
  const posterError=difference(frame(0),poster)
  const stillError=difference(frame(stillFrame),grayscale(stillPath))
  assert.ok(stillError<4,'实机截图与片中对应帧不符 '+stillError)
  assert.ok(posterError<4,'首帧与封面亮度误差过大 '+posterError)
  let minimumContrast=255,minimumChange=255,totalChange=0
  for(let i=0;i<count;i++){
    const data=frame(i)
    let lo=255,hi=0
    for(const value of data){lo=Math.min(lo,value);hi=Math.max(hi,value)}
    minimumContrast=Math.min(minimumContrast,hi-lo)
    if(i>0){
      const change=difference(data,frame(i-1))
      totalChange+=change
      minimumChange=Math.min(minimumChange,change)
    }
  }
  assert.ok(minimumContrast>45&&minimumChange>0&&totalChange/count>.35,'空帧、重复帧或缺少动态')
  return {posterError,stillError,minimumContrast,minimumChange,averageChange:totalChange/(count-1)}
}
async function testVideo(page,path,seconds,item){
  await page.setInputFiles('input',path)
  const info=await page.evaluate(async({moduleURL,config,timeline})=>{
    const player=document.createElement('video')
    player.muted=true
    player.playsInline=true
    const url=URL.createObjectURL(document.querySelector('input').files[0])
    player.src=url
    document.body.append(player)
    let timer
    try{
      const frame=()=>new Promise(resolve=>player.requestVideoFrameCallback((_,x)=>resolve(x.mediaTime)))
      const check=async()=>{
        const start=frame()
        await player.play()
        const first=await start
        const next=await frame()
        player.pause()
        player.currentTime=player.duration*.64
        const seek=await frame()
        // 用播放器的实际秒数定位，再用生产场景在空白画布复演，逐像素比对 RGB。
        const currentTime=player.currentTime
        const frameIndex=Math.min(timeline.frames-1,Math.floor(currentTime*30+.00001))
        const target=timeline.firstTick+frameIndex*timeline.stride
        const {createScene}=await import(moduleURL)
        const game=createScene(config)
        let n=0
        for(const [mask,count] of timeline.runs){
          const input=Object.fromEntries(['left','right','up','down','action'].map((k,i)=>[k,!!(mask&1<<i)]))
          for(let j=0;j<count&&n<target;j++,n++)game.step(1/60,input)
          if(n===target)break
        }
        const canvas=document.createElement('canvas')
        canvas.width=960;canvas.height=540
        const ctx=canvas.getContext('2d',{willReadFrequently:true})
        ctx.drawImage(player,0,0)
        const recorded=ctx.getImageData(0,0,960,540).data
        ctx.clearRect(0,0,960,540)
        game.draw(ctx)
        const live=ctx.getImageData(0,0,960,540).data
        let diff=0
        for(let i=0;i<recorded.length;i+=4)
          for(let c=0;c<3;c++)diff+=Math.abs(recorded[i+c]-live[i+c])
        const rgbMae=diff/(960*540*3)
        return {first,next,seek,currentTime,frameIndex,tick:n,score:game.snapshot().score,rgbMae,
          width:player.videoWidth,height:player.videoHeight,duration:player.duration}
      }
      return await Promise.race([check(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('本地播放超时')),8000)})])
    }finally{
      clearTimeout(timer)
      player.pause()
      player.removeAttribute('src')
      player.load()
      player.remove()
      URL.revokeObjectURL(url)
    }
  },item)
  assert.ok(info.rgbMae<9,'定位帧与实机画面的 RGB 平均绝对误差过大 '+info.rgbMae)
  assert.equal(info.frameIndex,Math.round(info.seek*30))
  assert.ok(info.next>info.first&&Math.abs(info.seek-seconds*.64)<.12)
  assert.ok(Math.abs(info.duration-seconds)<.002)
  assert.deepEqual([info.width,info.height],[960,540])
  return info
}

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
await mkdir(work,{recursive:true})
const temp=await mkdtemp(join(work,'verify-'))
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  report.browser='Edge '+browser.version()
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  const problems=[]
  page.on('pageerror',error=>problems.push(error.message))
  page.on('request',r=>{if(!/^(?:blob|data):/.test(r.url()))problems.push('意外外部请求')})
  await page.setContent('<input type="file">')
  for(const [i,{recipe}] of expected.entries()){
    const {media,still,motion,edgeReplay,...record}=meta.clips[i]
    const {id,config,cut,proof}=recipe
    assert.deepEqual(record,recipe,id+' 配方、输入或源码有变化')
    assert.deepEqual(edgeReplay,{ticks:proof.totalTicks,status:'won',scores:proof.scores,externalRequests:0})
    assert.equal(motion.endScore-motion.startScore,cut.scores.length)
    assert.ok(motion.dashTicks>0)
    if(config.engine==='traverse')assert.ok(motion.refills>0&&motion.lowestFuel>0)
    if(config.engine==='survive')assert.ok(motion.minHp>0&&motion.dodges>0)
    const stillPath=join(output,'..','stills',id+'.png')
    const png=await readFile(stillPath)
    assert.deepEqual(still,{tick:cut.stillTick,sha256:sha(png),bytes:png.length})
    assert.equal(probe(stillPath).s.codec_name,'png')
    for(const ext of ['mp4','jpg']){
      const name=id+'.'+ext
      const file=await readFile(join(output,name))
      assert.deepEqual(media[name],{sha256:sha(file),bytes:file.length})
      if(ext==='mp4'){faststart(file);report.videoBytes+=file.length}
      else report.posterBytes+=file.length
    }
    const mp4=join(output,id+'.mp4'),jpg=join(output,id+'.jpg')
    assert.equal(probe(jpg).s.codec_name,'mjpeg')
    const {s,t}=probe(mp4)
    assert.deepEqual([s.codec_name,s.pix_fmt,s.color_space,s.avg_frame_rate,s.r_frame_rate],['h264','yuv420p','bt709','30/1','30/1'])
    assert.equal(Number(s.nb_frames),cut.frames)
    assert.equal(t.length,cut.frames)
    assert.ok(Math.abs(Number(s.duration)-cut.frames/fps)<.00001)
    assert.ok(t.every((pt,j)=>Math.abs(pt-j*cut.stride/hz)<.00001))
    const picture=inspectFrames(mp4,jpg,t.length,stillPath,(cut.stillTick-cut.firstTick)/cut.stride)
    const playback=await testVideo(page,mp4,cut.seconds,{
      moduleURL:expected[i].moduleURL,config,timeline:timelineData[id]})
    const takeover=checkTimeline(recipe,playback.currentTime,playback.seek)
    assert.deepEqual([playback.frameIndex,playback.tick,playback.score],[takeover.frame,takeover.tick,takeover.score])
    report.frames+=t.length
    report.checks.push({id,frames:t.length,seconds:Number(s.duration),faststart:true,onlyVideo:true,ptsMatch:true,picture,playback,takeover})
    console.log(id,t.length,'frames, poster MAE',picture.posterError.toFixed(3),'Edge seek',playback.seek.toFixed(3),'RGB MAE',playback.rgbMae.toFixed(2))
  }
  assert.deepEqual(problems,[])
  assert.equal(new Set(meta.clips.map(c=>c.media[c.id+'.mp4'].sha256)).size,8)
  assert.equal(new Set(meta.clips.map(c=>c.media[c.id+'.jpg'].sha256)).size,8)
  report.externalRequests=0
  if(process.argv.includes('--save'))await writeFile(join(output,'checks.json'),JSON.stringify(report,null,2)+'\n')
  console.log('PASS',report.checks.length,'clips',report.frames,'frames',report.videoBytes,'MP4 bytes',report.posterBytes,'JPG bytes')
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(work,'verify-')))
  await rm(temp,{recursive:true,force:true,maxRetries:3})
}
