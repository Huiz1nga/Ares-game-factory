// 沿用首季 reels/verify.mjs 的媒体检查，增加时间轴全帧复核、接手和真实场景对照。
import {checkTimeline} from './replay.mjs'
import {resolve,keys} from './source.mjs'
import {takeOver} from '../takeover.mjs'
import {posts} from './catalog.mjs'
import {readRecipe} from '../../forge/all.mjs'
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
const recipes=Object.fromEntries(posts.map(post=>{
  const {id,recipe,config}=resolve(post)
  assert.deepEqual(readRecipe(recipe).config,config)
  assert.deepEqual(recipe,{version:1,ids:post.ids,options:post.options})
  return [id,recipe]
}))
const recipeFile=new URL('./recipes.json',import.meta.url)
const originFile=new URL('./origins.json',import.meta.url)
const origins=Object.fromEntries(Object.entries(recipes).map(([id,recipe])=>{
  const {rows,selections}=readRecipe(recipe)
  return [id,selections.map(({key,mode,source,cues,origin,rule,proof,extractor,limit},i)=>{
    if(mode==='custom'){
      assert.ok(!i&&key.startsWith('@')&&rule==='manual-variant'&&!source&&!proof&&!cues.length)
      const ref=rows[0].available[0].find(v=>v.engine===selections[0].engine&&v.proof?.decision==='pass')
      assert.ok(ref?.source&&ref.cues.length)
      return {id:rows[0].id,title:rows[0].title,role:'玩法',key,mode,source:null,cues,origin:'作者改编',rule,
        decision:'manual',extractor:null,issue:null,limit,baseRule:{key:ref.key,cues:ref.cues,decision:ref.proof.decision,source:ref.source}}
    }
    assert.ok(key&&source&&cues.length&&proof.decision==='pass',id+' 参考依据不足')
    return {id:rows[i].id,title:rows[i].title,role:['玩法','画面','手感'][i],
      key,mode,source,cues,origin,rule,decision:proof.decision,extractor:extractor||null,issue:proof.issue||null,limit:limit||null}
  })]
}))
assert.deepEqual(timelineData,Object.fromEntries(expected.map(e=>[e.recipe.id,timelineOf(e)])))
assert.equal(meta.format,'zaochang/reels/1')
assert.deepEqual([meta.clips.length,meta.width,meta.height,meta.hz,meta.fps,meta.synthetic,meta.humanEvidence],[posts.length,1280,720,60,30,true,false])
const report={metadataSha256:sha(bytes),timelineSha256:sha(timeline),synthetic:true,humanEvidence:false,frames:0,videoBytes:0,posterBytes:0,checks:[]}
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
function inspectFrames(mp4,jpg,count,stillPath,stillFrame,playPath,playFrame,live){
  const decoded=grayscale(mp4),poster=grayscale(jpg)
  assert.equal(decoded.length,count*pixels)
  assert.equal(poster.length,pixels)
  const frame=i=>decoded.subarray(i*pixels,(i+1)*pixels)
  const posterError=difference(frame(0),poster)
  const stillError=difference(frame(stillFrame),grayscale(stillPath))
  assert.ok(stillError<4,'实机截图与片中对应帧不符 '+stillError)
  assert.ok(posterError<4,'首帧与封面亮度误差过大 '+posterError)
  const handoffError=difference(frame(playFrame),grayscale(playPath))
  assert.ok(handoffError<4,'接手图与片中对应帧不符 '+handoffError)
  assert.equal(live.length,count)
  let sumError=0,maxError=0,peakFrame=0
  let minimumContrast=255,minimumChange=255,totalChange=0
  for(let i=0;i<count;i++){
    const data=frame(i)
    const source=Buffer.from(live[i],'base64')
    assert.equal(source.length,pixels)
    const deviation=difference(data,source)
    if(deviation>maxError){maxError=deviation;peakFrame=i}
    sumError+=deviation
    let lo=255,hi=0
    for(const value of data){lo=Math.min(lo,value);hi=Math.max(hi,value)}
    minimumContrast=Math.min(minimumContrast,hi-lo)
    if(i>0){
      const change=difference(data,frame(i-1))
      totalChange+=change
      minimumChange=Math.min(minimumChange,change)
    }
  }
  assert.ok(minimumContrast>45&&minimumChange>0&&totalChange/(count-1)>.2,'空帧、重复帧或缺少动态')
  assert.ok(maxError<4,'解码画面与实机偏差过大 '+mp4+' 帧 '+peakFrame+' MAE '+maxError)
  return {posterError,stillError,handoffError,liveCheck:{frames:count,maxError,peakFrame,meanError:sumError/count},minimumContrast,minimumChange,averageChange:totalChange/(count-1)}
}
// 从零另开一局，每一帧分别采样场景和解码视频。两者都降至 160×90 全范围亮度。
async function renderReference(page,{recipe:{config,cut},moduleURL,runs}){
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
async function testVideo(page,path,seconds,item){
  await page.setInputFiles('input',path)
  const info=await page.evaluate(async({moduleURL,config,timeline,handoffTick})=>{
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
        async function compare(index,width,height){
          const fetched=frame()
          player.currentTime=(index+.5)/30
          const seek=await fetched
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
          canvas.width=width;canvas.height=height
          const ctx=canvas.getContext('2d',{willReadFrequently:true})
          ctx.drawImage(player,0,0,width,height)
          const recorded=ctx.getImageData(0,0,width,height).data
          ctx.clearRect(0,0,width,height)
          ctx.scale(width/960,height/540)
          game.draw(ctx)
          const live=ctx.getImageData(0,0,width,height).data
          let diff=0
          for(let i=0;i<recorded.length;i+=4)
            for(let c=0;c<3;c++)diff+=Math.abs(recorded[i+c]-live[i+c])
          const rgbMae=diff/(width*height*3)
          return {seek,currentTime,frameIndex,tick:n,score:game.snapshot().score,rgbMae}
        }
        const random=await compare(Math.floor(timeline.frames*.64),1280,720)
        // 再用播放器与接手画布相同的 960×540 尺寸，定点核对两边的渲染。
        const handoff=await compare((handoffTick-timeline.firstTick)/timeline.stride,960,540)
        return {first,next,...random,handoff,width:player.videoWidth,height:player.videoHeight,duration:player.duration}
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
  assert.equal(info.handoff.tick,item.handoffTick)
  assert.equal(info.handoff.frameIndex,Math.round(info.handoff.seek*30))
  assert.ok(info.handoff.rgbMae<9,'定点接手与 960×540 画面偏差过大 '+info.handoff.rgbMae)
  assert.ok(info.next>info.first&&Math.abs(info.seek-seconds*.64)<.12)
  assert.ok(Math.abs(info.duration-seconds)<.002)
  assert.deepEqual([info.width,info.height],[1280,720])
  return info
}

// 接手后从当前状态重新选择输入，后续操作不再使用时间轴。保留完整按钮摘要供查验。
async function playBranches(post,{seconds,tick,buttons,horizon,control,maxTestedDelayTicks}){
  const p=resolve(post),root='../../../production/forge/'+p.config.engine+'/'
  const {createScene}=await import(expected.find(x=>x.recipe.id===post.id).moduleURL)
  const {makeDriver}=await import(root+'tests/replay.mjs')
  const press=value=>Object.fromEntries(keys.map(key=>[key,value.split(' ').includes(key)]))
  const outcomes=[]
  for(let delay=0;delay<=maxTestedDelayTicks;delay++){
    const {scene}=takeOver(createScene,p,timelineData,seconds)
    const masks=[]
    function send(input){
      masks.push(keys.reduce((m,key,index)=>input[key]?m|(1<<index):m,0))
      scene.step(1/60,input)
    }
    for(let j=-delay;j<horizon;j++)send(press(j<0?control:buttons[j]??''))
    let s=scene.snapshot()
    assert.equal(s.status,'playing')
    const bot=makeDriver(p.config)
    while(s.status==='playing'&&tick+masks.length<3600){
      send(bot(s,tick+masks.length))
      s=scene.snapshot()
    }
    assert.deepEqual([s.status,s.score],['won',p.config.target],post.id+' 新分支未通关，延迟 '+delay)
    outcomes.push({delay,ticks:masks.length,score:s.score,status:s.status,sha256:sha(Buffer.from(masks))})
  }
  return outcomes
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
    const {media,still,handoff,motion,edgeReplay,...record}=meta.clips[i]
    const {id,config,cut,proof}=recipe
    assert.deepEqual(record,recipe,id+' 配方、输入或源码有变化')
    assert.deepEqual(edgeReplay,{ticks:proof.totalTicks,status:'won',scores:proof.scores,externalRequests:0})
    assert.ok(motion.activeTicks>0&&motion.inputEdges>=2)
    assert.equal(motion.scoreChanges,cut.scores.length)
    assert.equal(motion.endScore,cut.scores.at(-1)[1])
    assert.ok(motion.endScore>motion.startScore)
    const playPath=join(output,'..','stills',id+'-play.png')
    const play=await readFile(playPath)
    assert.deepEqual(handoff,{tick:cut.handoffTick,sha256:sha(play),bytes:play.length})
    assert.equal(probe(playPath).s.codec_name,'png')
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
    const live=await renderReference(page,expected[i])
    const picture=inspectFrames(mp4,jpg,t.length,stillPath,(cut.stillTick-cut.firstTick)/cut.stride,
      playPath,(cut.handoffTick-cut.firstTick)/cut.stride,live)
    const playback=await testVideo(page,mp4,cut.seconds,{
      moduleURL:expected[i].moduleURL,config,timeline:timelineData[id],handoffTick:cut.handoffTick})
    const takeover=checkTimeline(recipe,playback.currentTime,playback.seek)
    assert.deepEqual([playback.frameIndex,playback.tick,playback.score],[takeover.frame,takeover.tick,takeover.score])
    const exact=takeOver((await import(expected[i].moduleURL)).createScene,resolve(posts[i]),timelineData,playback.handoff.currentTime)
    assert.deepEqual([playback.handoff.frameIndex,playback.handoff.tick,playback.handoff.score],[exact.frame,exact.tick,exact.scene.snapshot().score])
    report.frames+=t.length
    const newRuns=await playBranches(posts[i],takeover.branch)
    report.checks.push({id,frames:t.length,seconds:Number(s.duration),faststart:true,onlyVideo:true,ptsMatch:true,picture,playback,takeover,newRuns})
    console.log(id,t.length,'frames, peak live MAE',picture.liveCheck.maxError.toFixed(3),'Edge seek',playback.seek.toFixed(3),'RGB MAE',playback.rgbMae.toFixed(2))
  }
  assert.deepEqual(problems,[])
  assert.equal(new Set(meta.clips.map(c=>c.media[c.id+'.mp4'].sha256)).size,posts.length)
  assert.equal(new Set(meta.clips.map(c=>c.media[c.id+'.jpg'].sha256)).size,posts.length)
  report.externalRequests=0
  if(process.argv.includes('--save')){
    if(!process.argv.includes('--dispatch')){
      await writeFile(recipeFile,JSON.stringify(recipes,null,2)+'\n')
      await writeFile(originFile,JSON.stringify(origins,null,2)+'\n')
    }
    await writeFile(join(output,'checks.json'),JSON.stringify(report,null,2)+'\n')
  }
  assert.deepEqual(JSON.parse(await readFile(recipeFile)),recipes)
  assert.deepEqual(JSON.parse(await readFile(originFile)),origins)
  console.log('PASS',report.checks.length,'clips',report.frames,'frames',report.videoBytes,'MP4 bytes',report.posterBytes,'JPG bytes',
    report.checks.flatMap(c=>c.newRuns).length,'new branch wins')
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(work,'verify-')))
  await rm(temp,{recursive:true,force:true,maxRetries:3})
}
