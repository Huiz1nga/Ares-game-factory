// 内部动效证据。三局的首个得分各节选一段，采样间隔均为两个逻辑步。
import {isolated,runtime,data,hash,dir} from './browser.mjs'
import {base,play} from './matrix.mjs'
import {makeDriver} from './replay.mjs'
import {spawn,execFileSync} from 'node:child_process'
import {join} from 'node:path'
import {writeFile,readFile,rename} from 'node:fs/promises'
import {once} from 'node:events'
import assert from 'node:assert/strict'

const report=await isolated(async open=>{
  const slices=[]
  const page=await open(960)
  const tmp=join(process.env.TMP,'show.mp4')
  const ff=spawn('ffmpeg',['-nostdin','-v','error','-filter_threads','1','-f','image2pipe','-threads','1','-c:v','mjpeg',
    '-framerate','30','-i','pipe:0','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-c:v','libx264','-threads','3','-crf','21','-preset','fast','-an','-movflags','+faststart','-colorspace','bt709',
    '-color_primaries','bt709','-color_trc','bt709','-movie_timescale','15360','-video_track_timescale','15360',tmp],
    {stdio:['pipe','ignore','inherit'],windowsHide:true})
  const done=once(ff,'close')
  ff.stdin.on('error',()=>{})
  let frames=0
  try{
    for(const [pattern,world,feel] of [['pulse','ink','flow'],['switch','dusk','snap'],['sweep','neon','weight']]){
      const config={...base,pattern,world,feel}
      const sample=play(config,makeDriver(config),true)
      const stop=sample.points[0][0]+17
      await page.evaluate(async({src,config,runs,stop})=>{
        const {createScene}=await import(src)
        const scene=createScene(config)
        const cv=document.createElement('canvas')
        cv.width=960;cv.height=540
        const ctx=cv.getContext('2d',{willReadFrequently:true})
        const keys=['left','right','up','down','action']
        const commands=runs.flatMap(([mask,n])=>Array(n).fill(Object.fromEntries(keys.map((k,i)=>[k,!!(mask&(1<<i))]))))
        let at=0
        window.capture=()=>{
          const pictures=[]
          for(let j=0;j<4&&at<=stop;j++){
            scene.draw(ctx)
            pictures.push(cv.toDataURL('image/jpeg',.964).split(',')[1])
            for(let k=0;k<2;k++)scene.step(1/60,commands[at++])
          }
          return {pictures,score:scene.snapshot().score,end:at>stop}
        }
      },{src:data(runtime),config,runs:sample.runs,stop})
      const first=frames
      for(;;){
        const batch=await page.evaluate(()=>window.capture())
        for(const pic of batch.pictures){
          await new Promise((resolve,reject)=>ff.stdin.write(Buffer.from(pic,'base64'),e=>e?reject(e):resolve()))
          frames++
        }
        if(batch.end){assert.equal(batch.score,1);break}
      }
      slices.push({config,firstVideoFrame:first,frames:frames-first,awardTick:sample.points[0][0],inputHash:hash(JSON.stringify(sample.runs))})
    }
  }finally{
    ff.stdin.end()
    assert.equal((await done)[0],0)
  }
  await page.close()
  const streams=JSON.parse(execFileSync('ffprobe',['-v','error','-threads','3','-count_frames','-show_entries',
    'stream=width,height,codec_name,avg_frame_rate,nb_read_frames,duration','-of','json',tmp],{windowsHide:true})).streams
  assert.equal(streams.length,1)
  const [v]=streams
  assert.deepEqual([v.width,v.height,v.codec_name,v.avg_frame_rate,Number(v.nb_read_frames)],[960,540,'h264','30/1',frames])
  const sha256=hash(await readFile(tmp))
  await rename(tmp,join(dir,'preview.mp4'))
  return {slices,sha256,video:v}
})
await writeFile(join(dir,'preview.json'),JSON.stringify(report,null,2)+'\n')
console.log(report.video)
