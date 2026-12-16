// 沿用首季 reels/build.mjs 的离屏画布和编码参数。独立输出到 season6。
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {readFile,mkdir,mkdtemp,writeFile,rename,rm} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {sources,output,work,sha,hz,fps,timelineOf} from './source.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const ffmpeg=execFileSync('ffmpeg',['-version'],{encoding:'utf8',windowsHide:true}).split(/\r?\n/)[0]
const items=await sources()
const onlyDispatch=process.argv.includes('--dispatch')
const selected=x=>!onlyDispatch||x.config.engine==='dispatch'
const previous=onlyDispatch?JSON.parse(await readFile(join(output,'metadata.json'))).clips:[]
await mkdir(work,{recursive:true})
const temp=await mkdtemp(join(work,'capture-'))
const stills=new URL('./stills/',import.meta.url)
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
const ff=(file)=>spawn('ffmpeg',[
  '-hide_banner','-nostdin','-v','error','-n','-filter_threads','1','-filter_complex_threads','1',
  '-threads','1','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',
  '-map','0:v:0','-map_metadata','-1','-an','-sn','-dn',
  '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
  '-c:v','libx264','-threads','3','-x264-params','threads=3:lookahead_threads=1',
  '-profile:v','high','-level','3.1','-preset','veryfast','-crf','18','-g','60',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-color_range','tv',
  // 让容器时间基准也能整除 30 帧，避免毫秒舍入缩短最后一帧。
  '-movflags','+faststart','-movie_timescale','15360','-video_track_timescale','15360',file
],{stdio:['pipe','ignore','pipe'],windowsHide:true})

// 每次只转移三张帧，写入管道时等待背压。固定步长下按真实游戏时间采样。
async function prepare({recipe,moduleURL,runs,hz}){
  const {createScene}=await import(moduleURL)
  const {config,cut}=recipe, game=createScene(config)
  const canvas=document.createElement('canvas')
  canvas.width=1280
  canvas.height=720
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.scale(4/3,4/3)
  const keys=['left','right','up','down','action']
  const stream=runs.flatMap(([mask,n])=>{
    const input=Object.fromEntries(keys.map((key,i)=>[key,Boolean(mask&(1<<i))]))
    return Array(n).fill(input)
  })
  const scores=[]
  let tick=0,state=game.snapshot(),captured=0
  const motion={startScore:null,endScore:null,activeTicks:0,inputEdges:0,actionPresses:0,scoreChanges:0}
  let still,handoff
  function advance(){
    const prev=state
    game.step(1/hz,stream[tick++])
    state=game.snapshot()
    if(state.status!==prev.status||state.score!==prev.score)scores.push([tick,state.score,state.status])
    if(tick<cut.firstTick||tick>cut.lastTick)return
    motion.startScore??=state.score
    motion.endScore=state.score
    if(state.status!=='playing')throw Error('录制时已经结束')
    if(Object.values(stream[tick-1]).some(Boolean))motion.activeTicks++
    if(keys.some(k=>stream[tick-1][k]&&!stream[tick-2]?.[k]))motion.inputEdges++
    if(stream[tick-1].action&&!stream[tick-2]?.action)motion.actionPresses++
    if(state.score!==prev.score&&tick>cut.firstTick)motion.scoreChanges++
  }
  window.batch=()=>{
    const frames=[]
    for(let j=0;j<3&&captured<cut.frames;j++){
      const at=cut.firstTick+captured*cut.stride
      while(tick<at)advance()
      game.draw(ctx)
      if(tick===cut.stillTick)still=canvas.toDataURL('image/png').split(',')[1]
      if(tick===cut.handoffTick)handoff=canvas.toDataURL('image/png').split(',')[1]
      const url=canvas.toDataURL('image/jpeg',.975)
      if(!url.startsWith('data:image/jpeg;base64,'))throw Error('未得到 JPEG')
      frames.push(url.slice(url.indexOf(',')+1))
      captured++
    }
    return frames
  }
  window.finish=()=>{
    while(tick<stream.length)advance()
    return {tick,captured,scores,status:state.status,motion,still,handoff}
  }
}

async function capture(browser,item){
  const {id,cut,proof}=item.recipe
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1280,height:720}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:'))errors.push('非本地模块请求')})
  const video=id+'.mp4',poster=id+'.jpg'
  const mp4=join(temp,video), jpg=join(temp,poster)
  const encoder=ff(mp4)
  let stderr=''
  encoder.stderr.on('data',s=>{stderr=(stderr+s).slice(-2000)})
  encoder.stdin.on('error',e=>errors.push(e.message))
  const done=once(encoder,'close')
  try{
    await page.evaluate(prepare,{...item,hz})
    let n=0
    while(n<cut.frames){
      const batch=await page.evaluate(()=>window.batch())
      assert.ok(batch.length>0)
      for(const data of batch){
        const frame=Buffer.from(data,'base64')
        if(n===0)await writeFile(jpg,frame)
        await new Promise((resolve,reject)=>encoder.stdin.write(frame,e=>e?reject(e):resolve()))
        n++
      }
    }
    encoder.stdin.end()
    const actual=await page.evaluate(()=>window.finish())
    assert.equal((await done)[0],0,stderr)
    assert.deepEqual(errors,[])
    assert.equal(actual.captured,cut.frames)
    assert.equal(actual.status,'won')
    assert.equal(actual.tick,proof.totalTicks)
    assert.deepEqual(actual.scores,proof.scores)
    const png=Buffer.from(actual.still,'base64')
    const still={tick:cut.stillTick,sha256:sha(png),bytes:png.length}
    await writeFile(join(temp,id+'.png'),png)
    const hand=Buffer.from(actual.handoff,'base64')
    const handoff={tick:cut.handoffTick,sha256:sha(hand),bytes:hand.length}
    await writeFile(join(temp,id+'-play.png'),hand)
    const media={}
    for(const file of [poster,video]){
      const b=await readFile(join(temp,file))
      media[file]={sha256:sha(b),bytes:b.length}
    }
    console.log(id,item.recipe.config.engine,cut.frames+'f',cut.seconds.toFixed(2)+'s',cut.scores.length+' scores',media[video].bytes+' bytes')
    return {...item.recipe,media,still,handoff,motion:actual.motion,edgeReplay:{ticks:actual.tick,status:actual.status,scores:actual.scores,externalRequests:0}}
  }finally{
    if(!encoder.stdin.writableEnded)encoder.stdin.end()
    await done
    await page.close()
  }
}

let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  const clips=[]
  for(const item of items){
    if(selected(item.recipe))clips.push(await capture(browser,item))
    else{
      const saved=previous.find(x=>x.id===item.recipe.id)
      for(const [k,v] of Object.entries(item.recipe))assert.deepEqual(saved[k],v,saved.id+' 保留项发生变化')
      clips.push(saved)
    }
  }
  assert.deepEqual((await sources()).map(x=>x.recipe),items.map(x=>x.recipe),'录制期间源配方或生产模块发生变化')
  const meta={format:'zaochang/reels/1',synthetic:true,humanEvidence:false,
    browser:'Edge '+browser.version(),ffmpeg,hz,fps,width:1280,height:720,
    codec:'h264',audio:false,faststart:true,poster:'first-sampled-frame',
    controller:'studio/highlights/season6/performance.mjs',clips}
  await writeFile(join(temp,'metadata.json'),JSON.stringify(meta,null,2)+'\n')
  const timeline=Object.fromEntries(items.map(item=>[item.recipe.id,timelineOf(item)]))
  await writeFile(join(temp,'timeline.json'),JSON.stringify(timeline)+'\n')
  await mkdir(output,{recursive:true})
  await mkdir(stills,{recursive:true})
  if(onlyDispatch)assert.deepEqual(timeline,JSON.parse(await readFile(new URL('./timeline.json',import.meta.url))))
  for(const item of clips.filter(selected)){
    for(const file of Object.keys(item.media))await rename(join(temp,file),join(output,file))
    for(const ext of ['.png','-play.png'])await rename(join(temp,item.id+ext),new URL(item.id+ext,stills))
  }
  if(!onlyDispatch)await rename(join(temp,'timeline.json'),new URL('./timeline.json',import.meta.url))
  await rename(join(temp,'metadata.json'),join(output,'metadata.json'))
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(work,'capture-')))
  await rm(temp,{recursive:true,force:true,maxRetries:3})
}
