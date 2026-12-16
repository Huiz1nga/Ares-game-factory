import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {readFile,mkdir,mkdtemp,writeFile,rename,rm} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {produce,root,work,sha,hz,fps,paths} from './replay.mjs'
import {tastings} from './manifest.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const ffmpeg=execFileSync('ffmpeg',['-version'],{encoding:'utf8',windowsHide:true}).split(/\r?\n/)[0]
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


// 每条视频直接来自配套离线 HTML 原始画布。只提供墙钟和键盘事件，不接触游戏状态。
function deterministicFrames(){
  let wall=0,mask=0,next=0
  const queue=new Map(),keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  performance.now=()=>wall*1000/60
  window.requestAnimationFrame=fn=>{queue.set(++next,fn);return next}
  window.cancelAnimationFrame=id=>queue.delete(id)
  window.capture=(target,inputs)=>{
    if(!wall)document.querySelector('[data-start]').click()
    if(wall!==target*2)throw Error('时间轴不连续')
    const canvas=document.querySelector('canvas'),batch=[]
    for(let i=0;i<inputs.length;i++){
      if(i%2===0)batch.push(canvas.toDataURL('image/jpeg',.975).split(',')[1])
      const m=inputs[i]
      for(const down of [false,true])keys.forEach((code,k)=>{
        if(!!(mask&1<<k)!==!!(m&1<<k)&&!!(m&1<<k)===down)
          window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true,cancelable:true}))
      })
      mask=m;wall++
      const callbacks=[...queue.values()]
      queue.clear()
      for(const fn of callbacks)fn(performance.now())
    }
    if(inputs.length%2)throw Error('需要整帧')
    if(!inputs.length)batch.push(canvas.toDataURL('image/jpeg',.975).split(',')[1])
    return {batch,score:Number.parseInt(document.querySelector('[data-score]').textContent),state:document.querySelector('.zcplay').dataset.state}
  }
}
async function capture(browser,item,key,video,lane,media){
  const side=item[key],doc=join(temp,side.game)
  await writeFile(doc,lane.html)
  await writeFile(join(temp,side.recipe),JSON.stringify(lane.recipe,null,2)+'\n')
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1060,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==pathToFileURL(doc).href)errors.push('非本地模块 '+r.url().slice(0,100))})
  const e=ff(join(temp,side.video))
  e.stderr.on('data',d=>errors.push(d.toString().slice(0,800)))
  e.stdin.on('error',err=>errors.push(err.message))
  const done=once(e,'close')
  try{
    await page.addInitScript(deterministicFrames)
    await page.goto(pathToFileURL(doc).href)
    await page.waitForSelector('.zcplay[data-state="ready"]',{timeout:8000})
    let f=0
    while(f<item.frames){
      const inputs=video.raw.slice(2*f,2*(f+4))
      const {batch,score,state}=await page.evaluate(([f,inputs])=>window.capture(f,inputs),[f,inputs])
      assert.equal(state,'playing')
      assert.equal(score,video.states[2*f+inputs.length].score,item.id+' 实机 HUD 分数偏离，帧 '+f)
      assert.ok(batch.length)
      for(const data of batch){
        const bytes=Buffer.from(data,'base64')
        if(f===item.posterFrame)await writeFile(join(temp,side.poster),bytes)
        await new Promise((resolve,reject)=>e.stdin.write(bytes,err=>err?reject(err):resolve()))
        f++
      }
    }
    assert.equal(f,item.frames)
    e.stdin.end()
    assert.equal((await done)[0],0,errors.join(' '))
    assert.deepEqual(errors,[])
    for(const file of [side.video,side.poster]){
      const b=await readFile(join(temp,file))
      media[file]={sha256:sha(b),bytes:b.length}
    }
  }finally{
    if(!e.stdin.writableEnded)e.stdin.end()
    await done
    await page.close()
  }
}

let browser
try{
  for(const dir of ['games','reels'])await mkdir(join(temp,dir))
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  const pairs=[],selected=process.argv.slice(2)
  assert.ok(selected.every(id=>tastings.some(p=>p.id===id)))
  const prior=selected.length?JSON.parse(await readFile(root('./replays.json'),'utf8')):null
  if(prior)assert.deepEqual([prior.browser,prior.ffmpeg],['Edge '+browser.version(),ffmpeg])
  const shouldRecord=item=>!selected.length||selected.includes(item.id)
  for(const item of tastings){
    if(!shouldRecord(item)){
      const saved=prior.pairs.find(x=>x.id===item.id)
      assert.ok(saved)
      await produce(item,saved)
      for(const [path,info] of Object.entries(saved.media))assert.equal(sha(await readFile(root(path))),info.sha256)
      pairs.push(saved)
      continue
    }
    const {segment,lanes,videos}=await produce(item)
    const media={}
    for(const [i,key] of paths.entries())await capture(browser,item,key,videos[i],lanes[i],media)
    pairs.push({...segment,media})
    console.log(item.id,item.frames+'f x 2',segment.changed.join('+'),segment.takes.map(t=>t.video.score).join(' / '))
  }
  const ledger={format:'zaochang/tasting/1',synthetic:true,humanEvidence:false,hz,fps,
    browser:'Edge '+browser.version(),ffmpeg,width:960,height:540,codec:'h264',audio:false,pairs}
  await writeFile(join(temp,'replays.json'),JSON.stringify(ledger,null,2)+'\n')
  for(const dir of ['games','reels'])await mkdir(root('./'+dir),{recursive:true})
  for(const item of tastings.filter(shouldRecord))for(const key of paths)for(const k of ['video','poster','game','recipe']){
    const file=item[key][k]
    await rename(join(temp,file),root(file))
  }
  await rename(join(temp,'replays.json'),root('./replays.json'))
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(work,'capture-')))
  await rm(temp,{recursive:true,force:true,maxRetries:3})
}
