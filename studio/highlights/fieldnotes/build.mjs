import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {dir,isolated} from './browser.mjs'
import {all,raw,read,sha,hash} from './sources.mjs'
import {author,width,height,pane,chapters,total,fps} from './timeline.mjs'
import {caption} from './copy.mjs'
import {install} from './art.mjs'
import {pcm,rate,cues} from './sound.mjs'
const mode=process.argv[2]||'--preview'
assert.ok(['--preview','--film'].includes(mode))
const rows=await all()
const routes=read(new URL('./return.json',import.meta.url))
const trace=[]
for(const [i,row] of rows.entries()){
  const {takes,...metadata}=row
  const paths={}
  for(const [route,take] of Object.entries(takes)){
    const {states,...evidence}=take
    paths[route]=evidence
  }
  for(const s of chapters[i].spans){
    const hashes=Array.from({length:s.count},(_,j)=>sha(readFileSync(raw(row.id,s.route,j))))
    const check=routes[i].takes.find(v=>v.route===s.route)
    assert.deepEqual([hash(hashes),takes[s.route].events],[check.rawHash,check.events])
  }
  trace.push({...metadata,paths})
}
const sample=[0,63,96,170,222,242,291,328,378,455,480,495,568,610,628,680,701,749]
let video,encoded
if(mode==='--film'){
  writeFileSync(join(dir,'receipt.pcm'),pcm())
  video=spawn('ffmpeg',['-v','error','-y','-threads','1','-filter_threads','1','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0',
    '-f','s16le','-ar',String(rate),'-ac','1','-i',join(dir,'receipt.pcm'),'-map','0:v','-map','1:a','-c:a','aac','-b:a','96k','-vf','scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_range','tv','-colorspace','bt709',
    '-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','2','-preset','fast','-crf','17','-maxrate','3300k','-bufsize','4300k',
    '-g','60','-movflags','+faststart',join(dir,'fieldnotes.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  encoded=once(video,'exit')
}
try{
  await isolated(async({go,evaluate})=>{
    await go('/render.html')
    await evaluate(install,{width,height,pane,author})
    let last='',since=0,stamped=false
    for(let f=0;f<total;f++){
      const frame=caption(rows,f)
      if(!frame.stamp||!stamped)since=f
      frame.since=f-since
      stamped=frame.stamp
      if(!video&&!sample.includes(f))continue
      const file=raw(rows[frame.i].id,frame.route,frame.source)
      const picture=file===last?null:readFileSync(file).toString('base64')
      last=file
      const b=Buffer.from(await evaluate(arg=>window.compose(arg),{frame,picture,quality:.982}),'base64')
      if(video){
        if(!video.stdin.write(b))await once(video.stdin,'drain')
        if(f%180===0)console.log(f,'/',total)
      }else writeFileSync(join(dir,'frame-'+f+'.jpg'),b)
    }
  })
  if(video){
    video.stdin.end()
    assert.equal((await encoded)[0],0)
    writeFileSync(new URL('./evidence.json',import.meta.url),JSON.stringify({traces:trace,audio:{rate,cues,pcmHash:sha(pcm())}},null,2)+'\n')
  }else{
    writeFileSync(join(dir,'samples.txt'),sample.map(f=>'file frame-'+f+'.jpg\n').join(''))
    execFileSync('ffmpeg',['-v','error','-y','-threads','1','-filter_threads','1','-f','concat','-safe','0','-i','samples.txt',
      '-vf','scale=270:480:flags=lanczos,tile=6x3:padding=4:color=white','-frames:v','1','-q:v','2','-threads','1','preview.jpg'],{cwd:dir,windowsHide:true})
  }
}finally{
  if(video?.exitCode===null)video.kill()
}
