// 不依赖绘制器。独立解码成片，与原片和真实按键分支逐帧比对。
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {dir,digest,exec,probe,film,evidence,group} from './sources.mjs'
import {chapters,fps,width,height,total,outro} from './timeline.mjs'
const render=JSON.parse(readFileSync(join(dir,'render.json')))
const truth=await evidence()
assert.deepEqual(truth,JSON.parse(readFileSync(new URL('./evidence.json',import.meta.url))))
assert.equal(render.videoSha256,digest(film))
const streams=probe(film)
assert.equal(streams.length,1)
const s=streams[0]
assert.deepEqual([s.codec_type,s.codec_name,s.pix_fmt,s.width,s.height,s.color_space,s.avg_frame_rate,+s.nb_frames],
  ['video','h264','yuv420p',width,height,'bt709','30/1',total])
assert.equal(+s.duration,total/fps)
const times=JSON.parse(exec('ffprobe',['-v','error','-show_frames','-select_streams','v','-show_entries',
  'frame=best_effort_timestamp_time','-of','json',film])).frames
assert.equal(times.length,total)
assert.ok(times.every((f,i)=>Math.abs(+f.best_effort_timestamp_time-i/fps)<.000001))
const content=readFileSync(film)
const atoms=[]
for(let p=0;p<content.length;){
  const n=content.readUInt32BE(p)
  assert.ok(n>=8&&p+n<=content.length)
  atoms.push(content.toString('ascii',p+4,p+8))
  p+=n
}
assert.ok(atoms.includes('moov')&&atoms.indexOf('moov')<atoms.indexOf('mdat'))
const report={sha256:digest(film),bytes:statSync(film).size,streams,faststart:true,pts:times.length,
  frames:total,screen:{width:360,height:640,deviceTest:false},checks:[],minTextPx:Math.min(...Object.values(render.metrics).map(x=>x.minSize))}

const px=160*90
function decode(path,filters='',count=px,w=160,h=90){
  const buf=exec('ffmpeg',['-hide_banner','-v','error','-xerror','-nostdin','-threads','3','-filter_threads','1','-i',path,
    '-vf',filters+'scale='+w+':'+h+':flags=area:out_range=full:out_color_matrix=bt709,format=yuv444p,extractplanes=y',
    '-fps_mode','passthrough','-threads','1','-f','rawvideo','pipe:1'])
  assert.equal(buf.length%count,0)
  return Array.from({length:buf.length/count},(_,i)=>buf.subarray(i*count,(i+1)*count))
}
function err(a,b){
  assert.ok(a&&b&&a.length===b.length)
  let d=0
  for(let j=0;j<a.length;j++)d+=Math.abs(a[j]-b[j])
  return d/a.length
}
const full=decode(film,'',90*160,90,160)
assert.equal(full.length,total)
const contrast=full.map(f=>{
  let lo=255,hi=0,n=0
  for(const p of f){lo=Math.min(lo,p);hi=Math.max(hi,p);if(p>46)n++}
  return [hi-lo,n/f.length]
})
report.lowestContrast=Math.min(...contrast.map(x=>x[0]))
report.lowestLitFraction=Math.min(...contrast.map(x=>x[1]))
assert.ok(report.lowestContrast>150&&report.lowestLitFraction>.075)
const jump=full.map((f,i)=>i?err(f,full[i-1]):0)
const cuts=chapters.flatMap(c=>[c.start,c.play]).concat(outro)
const noncuts=jump.filter((_,i)=>!cuts.includes(i))
report.largestMotionWithoutCuts=Math.max(...noncuts)
report.cutChanges=cuts.slice(1).map(i=>[i,jump[i]])
report.editorialHolds=chapters.flatMap(c=>[[c.start,c.play-1],[c.stop,c.next-1]]).concat([[outro+59,total-1]])
report.lowMotion=[]
for(let i=1;i<total;){
  if(jump[i]>.15){i++;continue}
  let j=i
  while(j<total&&jump[j]<=.15)j++
  if(j-i>=15)report.lowMotion.push([i,j-1])
  i=j
}
const crop=y=>decode(film,'crop=960:540:60:'+y+',')
const orig=crop(588),top=crop(326),bottom=crop(1034)
for(const [i,c] of chapters.entries()){
  const files=group(c),a=decode(files.top),b=decode(files.bottom),o=decode(files.original)
  const compare=(name,count,fn,limit=4)=>{
    const values=Array.from({length:count},(_,j)=>fn(j))
    const max=Math.max(...values)
    assert.ok(max<limit,c.id+' '+name+' 亮度误差过大 '+max)
    return {count,max,mean:values.reduce((a,b)=>a+b,0)/count,peakFrame:values.indexOf(max)}
  }
  const first=[a,b].map(path=>err(path[0],o[c.frame]))
  const quiz=[a,b].map(path=>err(path[c.quiz-c.frame],o[c.quiz]))
  assert.ok(Math.max(...first,...quiz)<2)
  const voteCheck=compare('题面',c.ask,j=>err(orig[c.start+j],o[c.quiz]))
  const paths=[top,bottom].map((stream,k)=>compare('实机'+k,c.next-c.play,j=>
    err(stream[c.play+j],[a,b][k][Math.min(c.first+j,c.hero)])))
  // 上、下两张尾卡起点为奇数行。4:2:0 默认把裁切框向上取整到偶数行，须保留精确亮度坐标。
  const summary=decode(film,'trim=start_frame='+outro+',crop=544:306:60:'+(485+i*369)+':exact=1,')
  const endCheck=compare('尾卡',total-outro,j=>err(summary[j],[a,b][c.better][c.hero-59+Math.min(59,j)]),6)
  const differ=err(top[c.stop],bottom[c.stop])
  assert.ok(differ>1,c.id+' 对照不明显')
  assert.ok(c.result.every(t=>render.metrics[t].first===c.answer&&render.metrics[t].last===c.next-1))
  assert.deepEqual([render.metrics[c.line].first,render.metrics[c.line].last],[c.answer,c.next-1])
  assert.ok(c.next-c.answer>=60)
  assert.ok(c.tips.every(t=>render.metrics[t].first<=c.start))
  const row={id:c.id,sourceToBranches:first,quizToBranches:quiz,voteCheck,paths,differ,endCheck,
    resultDuration:(c.next-c.answer)/fps,guessDuration:c.ask/fps}
  report.checks.push(row)
  console.log(c.id,'原片定格',voteCheck.count,'双路各',paths[0].count,'三联屏',endCheck.count,
    '最大亮度误差',Math.max(voteCheck.max,...paths.map(x=>x.max),endCheck.max).toFixed(3))
}
report.phoneMinType=report.minTextPx/3
report.windowsChecked=report.checks.reduce((n,x)=>n+x.voteCheck.count+x.endCheck.count+x.paths[0].count*2,0)
assert.ok(report.minTextPx>=40)
const stills=[['poster',0],...chapters.map(c=>[c.id,c.stop+12]),['return',total-5]]
const ff=(f,out)=>exec('ffmpeg',['-hide_banner','-v','error','-nostdin','-xerror','-y','-threads','3','-filter_threads','2','-i',film,
  '-vf',f,'-frames:v','1','-threads','2','-q:v','2',join(dir,out)])
report.stills=[]
for(const [name,frame] of stills){
  const path=name+'.jpg'
  ff('select=eq(n\\,'+frame+'),scale=in_color_matrix=bt709:out_color_matrix=bt601:out_range=full,format=yuvj444p',path)
  report.stills.push({path,frame,sha256:digest(join(dir,path))})
}
function sheet(name,list,w,cols){
  ff('select='+list.map(x=>'eq(n\\,'+x+')').join('+')+',scale='+w+':-2:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601:out_range=full,format=yuvj444p,tile='+cols+'x'+Math.ceil(list.length/cols)+':padding=4:color=0x444444',name)
}
sheet('phone.jpg',chapters.flatMap(c=>[c.start,c.play+4,c.stop+11]).concat([outro+68]),360,5)
sheet('motion.jpg',chapters.flatMap(c=>[c.start+38,c.play+3,c.answer-9,c.answer-1,c.answer+3,c.next-2]),216,6)
report.phoneSheetSha256=digest(join(dir,'phone.jpg'))
report.motionSheetSha256=digest(join(dir,'motion.jpg'))
const checks=new URL('./checks.json',import.meta.url)
if(process.argv.includes('--save'))writeFileSync(checks,JSON.stringify(report,null,2)+'\n')
assert.deepEqual(JSON.parse(readFileSync(checks)),report)
console.log('PASS',width+'x'+height,total,'frames',total/fps,'seconds',report.bytes,'bytes',film)
