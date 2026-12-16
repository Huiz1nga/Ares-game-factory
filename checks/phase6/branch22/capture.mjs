// Only our own games. Render the exact commands from the downloaded cut via its real scrubber.
// FFmpeg receives decoded frames at the 60 Hz game clock. This is an offline teaser, not a user upload.
import {harness,pathOf,sha} from '../cut21/browser.mjs'
import {readFileSync} from 'node:fs'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.local/p22/web-a'
const {open,report,save,path,close}=await harness(process.argv[3]||'.local/p22/films-a')
let err
try{
  for(const [id,posterTick] of [['traverse',136],['survive',96],['workshop',96]]){
    const file=join(dir,id+'-shared.html')
    const page=await open(pathOf(file),1280,860,false)
    await page.locator('[data-take=watch]').click()
    const range=page.locator('.zc-take[open] input[aria-label="片段进度"]')
    const n=Number(await range.getAttribute('max'))
    assert(n>=60&&n<=360)
    const mp4=path(id+'.mp4')
    const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-crf','19','-threads','3','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',mp4],{stdio:['pipe','ignore','inherit'],windowsHide:true})
    const done=once(proc,'exit')
    const rolling=[]
    try{
      for(let start=0;start<=n;start+=6){
        const pack=await range.evaluate((range,[a,b])=>{
          const cv=range.closest('dialog').querySelector('canvas'),batch=[]
          for(let t=a;t<=b;t++){
            range.value=String(t);range.dispatchEvent(new Event('input',{bubbles:true}))
            batch.push(cv.toDataURL('image/jpeg',.97).split(',')[1])
          }
          return batch
        },[start,Math.min(start+5,n)])
        for(const [i,jpg] of pack.entries()){
          const frame=Buffer.from(jpg,'base64')
          if(i+start===posterTick)save(id+'.jpg',frame)
          rolling.push(sha(frame))
          if(!proc.stdin.write(frame))await once(proc.stdin,'drain')
        }
      }
    }finally{proc.stdin.end()}
    assert.equal((await done)[0],0)
    const media=JSON.parse(execFileSync('ffprobe',['-v','error','-count_frames','-select_streams','v','-show_entries','stream=nb_read_frames,width,height,codec_name,avg_frame_rate','-of','json',mp4],{windowsHide:true})).streams[0]
    assert.equal(media.codec_name,'h264');assert.equal(+media.nb_read_frames,n+1);assert.equal(media.avg_frame_rate,'60/1')
    assert.equal(await page.locator('.zc-take[open]').getAttribute('data-replay'),'ended')
    const distinct=new Set(rolling).size
    assert(distinct>10)
    const rec={id,posterTick,distinct,media,source:sha(readFileSync(file)),video:sha(readFileSync(mp4)),sequence:sha(rolling.join('')),poster:sha(readFileSync(path(id+'.jpg')))}
    report.checks.push(rec);console.log(id,n,distinct,rec.video.slice(0,12))
    await page.close()
  }
}catch(e){err=e}finally{await close(err)}
