const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
const folder='review/'+process.argv[2], dest=process.argv[3]||'review/Frontier.mp4'
const frames=JSON.parse(fs.readFileSync(folder+'/timestamps.json')),run=JSON.parse(fs.readFileSync(folder+'/run.json'))
const start=run.audioStart,finish=frames.at(-1)[0]
console.log({clipSeconds:finish-start,frames:frames.length,videoLead:start-frames[0][0]})
const proc=spawn('ffmpeg',['-y','-v','warning','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','-','-i',folder+'/audio.webm','-c:v','libx264','-threads','8','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart','-c:a','aac','-b:a','160k','-shortest',dest],{stdio:['pipe','ignore','inherit']})
proc.on('close',code=>process.exitCode=code)
;(async()=>{
 let j=0
 for(let n=0;n/30<finish-start;n++){
  const t=start+n/30
  while(j+1<frames.length&&frames[j+1][0]<t+.005)j++
  if(!proc.stdin.write(fs.readFileSync(path.join(folder,frames[j][1]))))await once(proc.stdin,'drain')
 }
 proc.stdin.end()
})()
