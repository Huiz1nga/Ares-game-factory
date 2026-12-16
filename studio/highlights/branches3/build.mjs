// 沿用首季 reels/build.mjs 的离屏画布和编码参数。从同一局面开两次，第一帧先绘制再接受新输入。
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {readFile,mkdir,mkdtemp,writeFile,rename,rm} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {sources,output,work,sha,hz,fps,paths,hash} from './source.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const ffmpeg=execFileSync('ffmpeg',['-version'],{encoding:'utf8',windowsHide:true}).split(/\r?\n/)[0]
const items=await sources()
const onlyDispatch=process.argv.includes('--dispatch')
const selected=p=>!onlyDispatch||p.source.config.engine==='dispatch'
const previous=onlyDispatch?JSON.parse(await readFile(new URL('./replays.json',import.meta.url))).pairs:[]
await mkdir(work,{recursive:true})
const temp=await mkdtemp(join(work,'capture-'))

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


async function stage({moduleURL,lead,config,segment}){
  const {createScene}=await import(moduleURL)
  const expand=runs=>runs.flatMap(([m,n])=>Array(n).fill(Object.fromEntries(
    ['left','right','up','down','action'].map((k,i)=>[k,Boolean(m&1<<i)]))))
  const prefix=expand(lead)
  if(prefix.length!==segment.tick)throw Error('接手前缀长度不符')
  const lanes=['a','b'].map(side=>{
    const game=createScene(config),canvas=document.createElement('canvas')
    canvas.width=1280;canvas.height=720
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.scale(4/3,4/3)
    for(const input of prefix)game.step(1/60,input)
    const start=game.snapshot(),inputs=expand(segment.branches[side].runs)
    if(start.status!=='playing'||inputs.length!==segment.steps)throw Error('接手状态无效')
    const changes=[]
    let n=0,prev=start
    return {
      start,
      draw(f){
        while(n<2*f){
          game.step(1/60,inputs[n++])
          const s=game.snapshot()
          if(s.status!=='playing')throw Error('提前终局')
          if(prev.score!==s.score)changes.push([n,s.score])
          prev=s
        }
        game.draw(ctx)
        return canvas.toDataURL('image/jpeg',.975).split(',')[1]
      },
      end:()=>({score:prev.score,ticks:n,changes})
    }
  })
  let f=0
  window.framesOfPair=()=>{
    const out=[]
    for(let n=0;n<3&&f<segment.frames;n++,f++){
      const pair=lanes.map(lane=>lane.draw(f))
      // 两块 Canvas 单独栅格化相同场景的 JPEG 字节可能不同。
      // 同一输入前缀共用一次实机画面，从首个差异按键起分别输出。
      if(2*f<segment.firstDifferentInput)pair[1]=pair[0]
      out.push(pair)
    }
    return out
  }
  window.finalOfPair=()=>lanes.map(lane=>lane.end())
  return lanes.map(l=>l.start)
}

async function capture(browser,item){
  const {segment}=item
  const {id,posterFrame,frames,branches,steps}=segment
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:'))errors.push('非本地模块')})
  const files=paths.map(side=>id+'-'+side)
  const enc=files.map(file=>{
    const e=ff(join(temp,file+'.mp4'))
    e.stderr.on('data',d=>errors.push(d.toString().slice(0,800)))
    e.stdin.on('error',err=>errors.push(err.message))
    return {e,done:once(e,'close')}
  })
  const media={}
  try{
    const [a,b]=await page.evaluate(stage,item)
    assert.deepEqual(a,b,id)
    assert.equal(a.score,segment.score)
    let f=0
    while(f<frames){
      const batch=await page.evaluate(()=>window.framesOfPair())
      assert.ok(batch.length)
      for(const pair of batch){
        if(!f)assert.equal(sha(pair[0]),sha(pair[1]),id+' 接手首帧不同')
        await Promise.all(pair.map(async(data,i)=>{
          const bytes=Buffer.from(data,'base64')
          if(f===posterFrame)await writeFile(join(temp,files[i]+'.jpg'),bytes)
          await new Promise((resolve,reject)=>enc[i].e.stdin.write(bytes,e=>e?reject(e):resolve()))
        }))
        f++
      }
    }
    assert.equal(f,frames)
    for(const {e} of enc)e.stdin.end()
    const end=await page.evaluate(()=>window.finalOfPair())
    for(const [i,side] of paths.entries()){
      assert.equal((await enc[i].done)[0],0,errors.join(' '))
      assert.deepEqual(end[i],{score:branches[side].endScore,ticks:steps,changes:branches[side].scoreChanges})
      for(const ext of ['.mp4','.jpg']){
        const file=files[i]+ext,b=await readFile(join(temp,file))
        media[file]={sha256:sha(b),bytes:b.length}
      }
    }
    assert.deepEqual(errors,[])
    console.log(id,'F'+segment.frame,frames+'f x 2',segment.score+' -> '+end.map(e=>e.score).join(' / '))
    return {...segment,media}
  }finally{
    for(const {e} of enc)if(!e.stdin.writableEnded)e.stdin.end()
    await Promise.all(enc.map(e=>e.done))
    await page.close()
  }
}
let browser
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  const pairs=[]
  for(const item of items){
    if(selected(item.segment))pairs.push(await capture(browser,item))
    else{
      const saved=previous.find(p=>p.id===item.segment.id)
      const {media,...proof}=saved
      assert.deepEqual(proof,item.segment)
      pairs.push(saved)
    }
  }
  const after=await sources()
  for(const [i,item] of after.entries()){
    assert.equal(hash(item.segment),hash(items[i].segment),item.segment.id+' 录制期间原片、配方或源码发生变化')
  }
  const manifest={format:'zaochang/branches/1',synthetic:true,humanEvidence:false,hz,fps,
    browser:'Edge '+browser.version(),ffmpeg,width:1280,height:720,codec:'h264',audio:false,pairs}
  await writeFile(join(temp,'replays.json'),JSON.stringify(manifest,null,2)+'\n')
  await mkdir(output,{recursive:true})
  for(const p of pairs.filter(selected))for(const file of Object.keys(p.media))await rename(join(temp,file),join(output,file))
  await rename(join(temp,'replays.json'),new URL('./replays.json',import.meta.url))
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(work,'capture-')))
  await rm(temp,{recursive:true,force:true,maxRetries:3})
}
