// 只读核验为默认模式。--record 在合成成功后生成海报、手机抽帧与小型证据表。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {local,replay,sha} from './replay.mjs'
import {title,author,at,panes,chapters,width,height,frames,duration,fps,posterFrame,outro} from './timeline.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../forge/runtime.mjs'

const flags=process.argv.slice(2)
assert.ok(flags.every(x=>['--record','--current'].includes(x)))
const record=flags.includes('--record'),current=flags.includes('--current')
const read=name=>readFileSync(join(local,name)),json=name=>JSON.parse(read(name))
const film=join(local,'behind.mp4')
const proof=json('run-film.json'),fresh=current?json('verify/run-verify.json'):null
const stats=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',film]))
assert.equal(stats.streams.length,1)
const [stream]=stats.streams
assert.deepEqual([stream.codec_name,stream.width,stream.height,stream.pix_fmt,stream.r_frame_rate,Number(stream.nb_frames),Number(stream.duration),stream.color_space],
  ['h264',width,height,'yuv420p',fps+'/1',frames,duration,'bt709'])
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-xerror','-threads','1','-filter_threads','1','-i',film,...args],
  {windowsHide:true,maxBuffer:32<<20})
const image=(frame,name)=>ff('-vf','select=eq(n\\,'+frame+')','-frames:v','1','-q:v','2','-threads','1','-y',join(local,name))
function decode(x,y){
  const b=ff('-vf','crop=960:540:'+x+':'+y+',scale=160:90:flags=area:in_range=tv:out_range=full:in_color_matrix=bt709:out_color_matrix=bt709,format=yuv444p,extractplanes=y','-f','rawvideo','-pix_fmt','gray','-threads','1','-')
  assert.equal(b.length,frames*14400)
  return b
}
const round=v=>Number(v.toFixed(3))
const compare=(buf,frame,ref,src)=>{
  let sum=0
  for(let t=frame*14400,stop=t+14400,k=src*14400;t<stop;t++,k++)sum+=Math.abs(buf[t]-ref[k])
  return sum/14400
}
async function rescue(lane){
  // 片外玩法提示单独测试，不混入影片中的 A/B 输入。
  const c=lane.config
  const {createScene}=await import('../../../production/forge/'+c.engine+'/index.mjs')
  const g=createScene(c),edges=edgeBuffer(),runs=[[22,60],[16,180]]
  const raw=runs.flatMap(([v,n])=>Array(n).fill(v))
  let debt=0,first
  for(const [i,m] of raw.entries()){
    edges.push(m)
    debt=advanceClock(debt,clockRate(c,true,0)/60,dt=>{
      const mask=edges.take()
      g.step(dt,{up:!!(mask&4),right:!!(mask&2),action:!!(mask&16)})
    })
    const s=g.snapshot()
    if(s.gateIndex===1&&!first)first={step:i+1,event:s.event,score:s.score,misses:s.misses}
  }
  assert.deepEqual(first,{step:172,event:'pass',score:1,misses:0})
  return {href:lane.href,tip:'按住加速，先向右上飞一秒，再松开方向键，继续加速。',runs,first}
}
assert.equal(proof.mode,'--film')
const refTables=[],returnLinks=[],panels=[]
let nativeFrames=0
for(const [i,c] of chapters.entries()){
  const job=proof.jobs[i],ui=proof.ui[i]
  assert.deepEqual(await replay(c.id),job)
  assert.deepEqual(ui.links,c.links)
  if(fresh){
    assert.deepEqual(fresh.jobs[i],job,'配方或状态漂移 '+c.id)
    assert.deepEqual(fresh.ui[i],ui,'工作台实机或入口漂移 '+c.id)
  }
  const seen=new Set()
  for(let f=c.start;f<c.end;f++){
    const t=at(f)
    assert.equal(t.chapter.id,c.id)
    assert.equal(t.still,seen.has(t.source))
    seen.add(t.source)
  }
  assert.deepEqual([...seen],Array.from({length:job.frames},(_,f)=>f))
  const options=[]
  for(const [k,lane] of job.lanes.entries()){
    const u=ui.ui[k],letter=k?'B':'A',prefix=c.id+'-'+letter.toLowerCase()+'-'
    const ref=read(prefix+'luma.bin')
    assert.equal(ref.length,job.frames*14400)
    assert.equal(new Set(u.hashes).size,job.frames)
    assert.equal(u.original,u.hashes[0])
    assert.notEqual(u.original,u.afterEdit)
    assert.deepEqual(u.start,lane.entry)
    assert.deepEqual(u.undo,lane.entry)
    assert.deepEqual(u.applied,lane.config)
    assert.deepEqual(u.changed,{...lane.config,seed:lane.config.seed+1})
    assert.deepEqual(u.scores,lane.scores)
    const selected=[...new Set([0,job.frames-1,...lane.checkpoints.map(p=>Math.ceil(p.step/2))])]
    for(const f of selected)assert.equal(sha(read(prefix+f+'.png')),u.hashes[f])
    if(fresh)assert.ok(ref.equals(read('verify/'+prefix+'luma.bin')),'实机缩略帧变化 '+lane.sample)
    nativeFrames+=u.hashes.length
    refTables.push({c,k,lane,ref})
    options.push({letter,position:k?'bottom':'top',label:lane.name,href:lane.href,result:c.outcomes[k],
      ids:lane.source.ids,picks:lane.source.options.picks,applied:u.applied,editedSeed:u.changed.seed,undoRestoresFirstFrame:true,
      scoreEvents:u.scores,hashes:sha(JSON.stringify(u.hashes)),original:u.original,edited:u.afterEdit})
  }
  returnLinks.push({id:c.id,name:ui.nav,from:c.startSec,until:c.endSec,href:c.theatre,changed:c.role,options})
}
for(const [k,p] of panes.entries()){
  const decoded=decode(p.x,p.y)
  for(const {c,lane,ref} of refTables.filter(t=>t.k===k)){
    let sum=0,max=0,worst=0
    for(let f=c.start;f<c.end;f++){
      const err=compare(decoded,f,ref,at(f).source)
      if(err>max){max=err;worst=f}
      sum+=err
    }
    const mean=sum/(c.end-c.start)
    panels.push({sample:lane.sample,frames:c.end-c.start,mean:round(mean),max:round(max),worst})
    assert.ok(max<4&&mean<2,'视频与原帧差异 '+lane.sample+' '+mean+' '+max)
  }
}
const tail=decode(60,460),last=refTables.find(t=>t.lane.href===outro.href)
let tailError=0
for(let f=outro.start;f<outro.end;f++)tailError=Math.max(tailError,compare(tail,f,last.ref,outro.source))
assert.ok(tailError<4,'片尾来源不符')
if(record){
  image(posterFrame,'poster.jpg')
  const frames=[0,40,145,195,240,304,346,420,450,541,590,661]
  const filter='select='+frames.map(f=>'eq(n\\,'+f+')').join('+')+',scale=360:640:flags=lanczos,tile=4x3:padding=6:color=white'
  ff('-vf',filter,'-frames:v','1','-q:v','2','-threads','1','-y',join(local,'phone.jpg'))
}
const statsOut={title,author,frames,duration,width,height,fps,video:stream.codec_name,audio:false,
  bytes:statSync(film).size,sha256:sha(read('behind.mp4')),posterFrame,poster:sha(read('poster.jpg')),phone:sha(read('phone.jpg')),
  nativeFrames,panels,tailFrames:outro.end-outro.start,tailMax:round(tailError),backTo:outro.href,
  luma:'960×540 原画布与解码实机区域，分区平均至 160×90 后逐帧比较 8 位亮度。要求每窗全段平均绝对误差 < 2，每帧 < 4。',
  evidence:sha(read('run-film.json')),rescue:await rescue(last.lane)}
const small=proof.jobs.map(j=>({id:j.id,runs60Hz:j.runs,frames:j.frames,lanes:j.lanes.map(l=>({
  name:l.name,source:l.source,href:l.href,roles:l.roles,config:l.config,stateHash:l.stateHash,ticks:l.ticks,rates:l.rates,scores:l.scores,
  states:l.checkpoints.map(({step,state:s})=>({step,score:s.score,event:s.event,x:s.x,y:s.y,z:s.z,vx:s.vx,cooldown:s.cooldown,dashes:s.dashes,misses:s.misses,hint:s.hint}))
}))}))
for(const [file,obj] of Object.entries({'checks.json':statsOut,'return.json':returnLinks,'evidence.json':small})){
  const url=new URL('./'+file,import.meta.url)
  if(record)writeFileSync(url,JSON.stringify(obj,null,2)+'\n')
  else assert.deepEqual(JSON.parse(readFileSync(url)),JSON.parse(JSON.stringify(obj)),file+' 与原记录不符')
}
console.log(JSON.stringify({frames,duration,nativeFrames,current,sha256:statsOut.sha256,panels,tailError:round(tailError),rescue:statsOut.rescue.first}))
