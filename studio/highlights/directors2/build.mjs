import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdtempSync,mkdirSync,rmSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {dir,film,exec,evidence,group,digest} from './sources.mjs'
import {chapters,total,fps,outro,width,height,locate} from './timeline.mjs'
import {initArt} from './art.mjs'

const record=process.argv.includes('--record')
const data=await evidence()
mkdirSync(dir,{recursive:true})
const temp=mkdtempSync(join(dir,'make-'))
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
function pngs(path,first,last){
  const raw=exec('ffmpeg',['-loglevel','error','-xerror','-nostdin','-filter_threads','2','-threads','2','-i',path,
    '-vf','trim=start_frame='+first+':end_frame='+(last+1)+',scale=960:540:flags=lanczos:in_color_matrix=bt709:out_range=full,format=rgb24',
    '-an','-fps_mode','passthrough','-threads','2','-compression_level','1','-c:v','png','-f','image2pipe','pipe:1'])
  const frames=[]
  for(let n=0;n<raw.length;){
    assert.equal(raw.readUInt32BE(n),0x89504e47)
    const start=n
    n+=8
    for(;;){
      const len=raw.readUInt32BE(n),type=raw.toString('ascii',n+4,n+8)
      n+=12+len
      if(type==='IEND')break
    }
    frames.push(raw.toString('base64',start,n))
  }
  assert.equal(frames.length,last-first+1)
  return frames
}
function encode(out){
  return spawn('ffmpeg',['-hide_banner','-loglevel','error','-xerror','-nostdin','-n',
    '-filter_threads','2','-f','image2pipe','-framerate',String(fps),'-threads','3','-c:v','png','-i','pipe:0',
    '-an','-dn','-sn','-map_metadata','-1','-vf','scale=out_range=tv:out_color_matrix=bt709,format=yuv420p',
    '-c:v','libx264','-profile:v','high','-level','4.1','-preset','fast','-threads','4','-crf','17',
    '-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','60',
    '-force_key_frames',chapters.map(c=>[c.start/fps,c.play/fps]).flat().concat(outro/fps).join(','),
    '-movie_timescale','15360','-video_track_timescale','15360','-movflags','+faststart',out],{windowsHide:true,stdio:['pipe','ignore','inherit']})
}
let browser,encoder,done
const preview=chapters.flatMap(c=>[c.start,c.start+46,c.play-1,c.play,c.answer-1,c.answer,c.stop,c.next-1]).concat(outro,total-1)
const all=Array.from({length:total},(_,n)=>n)
const out=join(temp,'final.mp4')
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-gpu']})
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width,height}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(!r.url().startsWith('data:'))errors.push(r.url().slice(0,100))})
  await page.evaluate(initArt,{width,height,chapters,total,outro})
  if(record){encoder=encode(out);done=once(encoder,'close');encoder.stdin.on('error',e=>errors.push(e.message))}
  let active=-1,raw
  const sources=[]
  for(const frame of record?all:preview){
    const pos=locate(frame),c=chapters[pos.i]
    if(c&&pos.i!==active){
      const files=group(c)
      raw={question:pngs(files.original,c.quiz,c.quiz)[0],ab:[files.top,files.bottom].map(f=>pngs(f,c.first,c.hero))}
      sources.push(raw.ab[c.better].slice(-60))
      active=pos.i
      console.log(c.id,c.start+'..'+(c.next-1),c.question.join(''))
    }
    const images=!c?sources.map(stream=>stream[Math.min(59,pos.elapsed)]):
      pos.phase==='vote'?[raw.question]:raw.ab.map(stream=>stream[pos.source-c.first])
    const changedImages=frame===c?.start||!record||!(pos.phase==='vote'||pos.phase==='hold'||(pos.phase==='outro'&&pos.elapsed>59))
    const shot=()=>page.evaluate(v=>window.renderArt(v),{frame,pos,images:changedImages?images:null})
    const base64=await shot(),png=Buffer.from(base64,'base64')
    if(preview.includes(frame)){
      const again=await shot()
      if(base64!==again){
        writeFileSync(join(dir,'first.png'),png)
        writeFileSync(join(dir,'second.png'),Buffer.from(again,'base64'))
        throw Error('同一帧两次绘制不一致 '+frame)
      }
      if(!record)writeFileSync(join(dir,'f'+frame+'.png'),png)
    }
    if(record)await new Promise((resolve,reject)=>encoder.stdin.write(png,e=>e?reject(e):resolve()))
  }
  if(record){
    encoder.stdin.end()
    assert.equal((await done)[0],0)
    assert.deepEqual(await evidence(),data)
  }
  assert.deepEqual(errors,[])
  const result={browser:browser.version(),metrics:await page.evaluate(()=>window.metrics),preview,externalRequests:0}
  if(record){
    renameSync(out,film)
    result.videoSha256=digest(film)
    writeFileSync(new URL('./evidence.json',import.meta.url),JSON.stringify(data,null,2)+'\n')
  }
  writeFileSync(join(dir,record?'render.json':'preview.json'),JSON.stringify(result,null,2)+'\n')
  console.log(record?'Rendered '+total+' frames':'Checked '+preview.length+' stills',dir)
}finally{
  if(encoder&&!encoder.stdin.writableEnded)encoder.stdin.end()
  if(done)await done
  await browser?.close()
  assert.ok(temp.startsWith(join(dir,'make-')))
  rmSync(temp,{recursive:true,force:true,maxRetries:3})
}
