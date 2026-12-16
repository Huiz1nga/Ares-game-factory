import {readFileSync,statSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {dir} from './browser.mjs'
import {all,hash,sha,raw,read} from './sources.mjs'
import {fps,width,height,total,duration,chapters,outro,pane,locate,returnAt} from './timeline.mjs'
import {cues,rate,pcm} from './sound.mjs'
import {caption} from './copy.mjs'

const record=process.argv.includes('--record')
const movie=join(dir,'fieldnotes.mp4'),poster=join(dir,'poster.jpg'),contact=join(dir,'phone.jpg')
const file=x=>new URL('./'+x,import.meta.url)
const rows=await all(),routes=read(file('return.json')),source=read(file('evidence.json')),watch=read(file('watch.json'))
const exec=(cmd,args)=>execFileSync(cmd,args,{windowsHide:true,maxBuffer:32*1024*1024})
const probe=p=>JSON.parse(exec('ffprobe',['-v','error','-show_streams','-of','json',p])).streams
const ff=(input,...args)=>exec('ffmpeg',['-v','error','-xerror','-threads','1','-filter_threads','1','-i',input,...args])
const media=probe(movie),[v,a]=media
assert.deepEqual([media.length,v.codec_name,v.width,v.height,+v.nb_frames,v.avg_frame_rate,v.pix_fmt,v.color_space],[2,'h264',width,height,total,fps+'/1','yuv420p','bt709'])
assert.deepEqual([a.codec_name,+a.sample_rate,a.channels,+a.duration,+v.duration],['aac',rate,1,duration,duration])
assert.ok(statSync(movie).size<=14000000)
const [cover]=probe(poster)
assert.deepEqual([cover.codec_name,cover.width,cover.height],['mjpeg',width,height])
const sha256=sha(readFileSync(movie))
assert.equal(sha256,watch.sha256)
assert.equal(watch.ended,true)
const src=pcm()
assert.equal(source.audio.pcmHash,sha(src))
assert.deepEqual(source.audio.cues,cues)
const audio=ff(movie,'-vn','-c:a','pcm_s16le','-f','s16le','-')
assert.ok(audio.length>=src.length)
let ss=0,dd=0,dot=0,peak=0
for(let p=0;p<src.length;p+=2){
  const x=src.readInt16LE(p),y=audio.readInt16LE(p)
  ss+=x*x;dd+=y*y;dot+=x*y;peak=Math.max(peak,Math.abs(y))
}
const similarity=dot/Math.sqrt(ss*dd)
assert.ok(similarity>.98&&peak<30000)
const round=x=>Number(x.toFixed(4))
const sound={rate,cues:cues.length,correlation:round(similarity),peakDb:round(20*Math.log10(peak/32768))}
const unit=160*90
function luma(input,isFilm){
  const filter=isFilm?'crop=960:540:'+pane.x+':'+pane.y+',scale=160:90:flags=area:in_range=tv:out_range=full:in_color_matrix=bt709:out_color_matrix=bt709':
    'scale=160:90:flags=area:out_range=full:out_color_matrix=bt709'
  return ff(input,'-an','-vf',filter+',format=yuv444p,extractplanes=y','-pix_fmt','gray','-threads','1','-f','rawvideo','-')
}
const original=new Map(),cuts=[],render=luma(movie,true)
assert.equal(render.length,total*unit)
let native=0
for(const [i,r] of rows.entries()){
  const c=chapters[i],old=routes[i],recorded=source.traces[i]
  const {takes,...meta}=r
  const {paths,...summary}=recorded
  assert.deepEqual(JSON.parse(JSON.stringify(meta)),summary)
  assert.deepEqual([old.id,old.href,old.tick,old.frame,old.editor.href,old.editor.config],[c.id,c.href,c.tick,c.frame,r.remix,r.source.config])
  assert.equal(old.editor.undo,true)
  for(const [route,s] of Object.entries(takes)){
    const {states,...key}=s
    assert.deepEqual(JSON.parse(JSON.stringify(key)),paths[route])
  }
  for(const [k,span] of c.spans.entries()){
    const {route,count}=span
    const h=Array.from({length:count},(_,n)=>sha(readFileSync(raw(r.id,route,n))))
    assert.equal(hash(h),old.takes[k].rawHash)
    assert.equal(old.takes[k].first,old.takes[0].first)
    const bytes=luma(raw(r.id,route,'%d'),false)
    assert.equal(bytes.length,count*unit)
    original.set(i+route,bytes)
    native+=count
  }
}
const anchors=[0,63,96,170,222,242,291,328,378,455,480,495,568,610,628,680,701,749]
for(let i=0;i<=chapters.length;i++){
  const c=chapters[i],start=c?.start??outro,end=c?.next??total
  let sum=0,max=0,worst=0,played=0
  for(let f=start;f<end;f++){
    const p=locate(f),b=original.get(p.i+p.route)
    const note=caption(rows,f)
    const entry=routes.filter(r=>f/fps>=r.from&&f/fps<r.until)
    assert.equal(entry.length,1)
    assert.equal(returnAt(f/fps).id,entry[0].id)
    assert.equal(chapters[p.i].id,entry[0].id)
    if(p.phase==='play')played++
    else assert.equal(note.still,true)
    assert.ok(p.source>=0&&p.source*unit<b.length)
    let d=0
    for(let j=f*unit,k=p.source*unit,stop=j+unit;j<stop;j++,k++)d+=Math.abs(render[j]-b[k])
    const err=d/unit
    if(err>max){max=err;worst=f}
    sum+=err
  }
  const mean=sum/(end-start)
  assert.ok(max<4&&mean<2.3,'亮度偏差 '+mean+' / '+max+' @ '+worst)
  cuts.push({id:c?.id??'outro',start,end,played,mean:round(mean),max:round(max),worst})
}
assert.equal(cuts.reduce((n,c)=>n+c.played,0),native)
if(record){
  const filter='select='+anchors.map(f=>'eq(n\\,'+f+')').join('+')+',scale=360:640:flags=lanczos,tile=6x3:padding=4:color=white'
  ff(movie,'-vf',filter,'-q:v','2','-threads','1','-frames:v','1','-y',contact)
}
const report={duration,total,native,width,height,fps,bytes:statSync(movie).size,sha256,sound,cuts,poster:sha(readFileSync(poster)),contact:sha(readFileSync(contact)),
  compared:'整窗缩至 160×90，逐帧比较 8 位亮度，帧均绝对误差 < 4，章节内均值 < 2.3。',anchors}
if(record)writeFileSync(file('checks.json'),JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,read(file('checks.json')))
console.log({duration,total,native,sha256,sound,cuts})
