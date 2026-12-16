// 不依赖绘制器。独立解码成片，与原片和真实按键分支逐帧比对。
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {dir,digest,exec,probe,film,evidence,group} from './sources.mjs'
import {chapters,fps,width,height,lead,total,outro} from './timeline.mjs'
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
  frames:total,screen:{width:324,height:576,deviceTest:false},checks:[],minTextPx:Math.min(...Object.values(render.metrics).map(x=>x.minSize))}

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
const cuts=chapters.map(c=>c.start).concat(outro)
const noncuts=jump.filter((_,i)=>!cuts.includes(i))
report.largestMotionWithoutCuts=Math.max(...noncuts)
report.cutChanges=cuts.slice(1).map(i=>[i,jump[i]])
const hold=chapters.flatMap(c=>[[c.join,c.play-1],[c.stop,c.next-1]]).concat([[outro,total-1]])
report.editorialHolds=hold
report.lowMotion=[]
for(let i=1;i<total;){
  if(jump[i]>.15){i++;continue}
  let j=i
  while(j<total&&jump[j]<=.15)j++
  if(j-i>=15)report.lowMotion.push([i,j-1])
  i=j
}
const crop=y=>decode(film,'crop=960:540:60:'+y+',')
const orig=crop(634),top=crop(370),bottom=crop(1060)
for(const [i,c] of chapters.entries()){
  const files=group(c),a=decode(files.top),b=decode(files.bottom),o=decode(files.original)
  const compare=(name,amount,fn)=>{
    const values=Array.from({length:amount},(_,j)=>fn(j))
    const peak=Math.max(...values)
    assert.ok(peak<4,c.id+' '+name+' 亮度误差过大 '+peak)
    return {count:amount,max:peak,mean:values.reduce((a,b)=>a+b,0)/amount,peakFrame:values.indexOf(peak)}
  }
  const firstA=err(a[0],o[c.frame]),firstB=err(b[0],o[c.frame])
  assert.ok(Math.max(firstA,firstB)<2)
  const still=decode(film,'trim=start_frame='+(total-1)+',crop=480:270:60:'+(654+i*338)+',')
  const endError=err(still[0],o[c.frame])
  assert.ok(endError<5)
  const leadCheck=compare('原片',lead,j=>err(orig[c.start+j],o[c.frame-lead+j]))
  const holdCheck=compare('分叉定位',5,j=>Math.max(err(top[c.play-5+j],o[c.frame]),err(bottom[c.play-5+j],o[c.frame])))
  const paths=[a,b].map((v,k)=>compare('分支 '+k,c.next-c.play,j=>err((k?bottom:top)[c.play+j],v[Math.min(j,c.hero)])))
  const differ=err(top[c.stop],bottom[c.stop])
  assert.ok(differ>1)
  assert.ok(c.result.every(t=>render.metrics[t].first===c.answer&&render.metrics[t].last===c.next-1))
  assert.ok(c.next-c.answer>=42)
  report.checks.push({id:c.id,sourceToBranches:[firstA,firstB],leadCheck,holdCheck,paths,differ,endError,
    resultDuration:(c.next-c.answer)/fps})
  console.log(c.id,'原片',leadCheck.count,'双路各',paths[0].count,'最大亮度误差',Math.max(leadCheck.max,...paths.map(x=>x.max)).toFixed(3))
}
assert.ok(report.minTextPx>=40)
const stills=[['poster',0],['clip-21',174],['clip-29',366],['clip-31',554],['return',642]]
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
sheet('phone.jpg',[0,89,117,171,200,289,315,357,406,500,544,646],324,4)
sheet('motion.jpg',chapters.flatMap(c=>[c.join-6,c.join+8,c.play+1,c.play+Math.ceil(c.step/2),c.answer-3,c.answer+7]),198,6)
report.phoneSheetSha256=digest(join(dir,'phone.jpg'))
report.motionSheetSha256=digest(join(dir,'motion.jpg'))
const checks=new URL('./checks.json',import.meta.url)
if(process.argv.includes('--save'))writeFileSync(checks,JSON.stringify(report,null,2)+'\n')
assert.deepEqual(JSON.parse(readFileSync(checks)),report)
console.log('PASS',width+'x'+height,total,'frames',total/fps,'seconds',report.bytes,'bytes',film)
