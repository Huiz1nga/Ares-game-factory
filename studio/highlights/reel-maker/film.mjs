import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {code,digest,sha} from './core.mjs'
import {bits,insist} from './select.mjs'
const load=async({source,config,keys,names})=>{
  const {createScene}=await import(source)
  const scene=createScene(config)
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=720
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  ctx.scale(4/3,4/3)
  let step=0,sent=false
  const initial=scene.snapshot()
  window.shot=({tick})=>{
    const states=sent?[]:[initial]
    sent=true
    while(step<tick){
      const m=keys[step++]
      scene.step(1/60,Object.fromEntries(names.map((n,i)=>[n,!!(m&1<<i)])))
      states.push(scene.snapshot())
    }
    scene.draw(ctx)
    const pixels=ctx.getImageData(0,0,1280,720).data
    const gray=new Uint8Array(128*72)
    for(let y=0,k=0;y<720;y+=10)for(let x=0;x<1280;x+=10){
      let sum=0
      for(let j=y;j<y+10;j++)for(let p=(1280*j+x)*4,end=p+40;p<end;p+=4)sum+=54*pixels[p]+183*pixels[p+1]+19*pixels[p+2]
      gray[k++]=Math.round(sum/25600)
    }
    return {states,gray:btoa(String.fromCharCode(...gray)),pic:canvas.toDataURL('image/jpeg',.958).split(',')[1]}
  }
}
function encoder(target){
  return spawn('ffmpeg',['-v','error','-nostdin','-n','-threads','1','-filter_threads','1','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0',
    '-an','-map_metadata','-1','-vf','scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_range','tv',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','2','-preset','fast','-crf','20','-g','30',
    '-maxrate','2100k','-bufsize','3300k','-movflags','+faststart','-movie_timescale','15360','-video_track_timescale','15360',target],{windowsHide:true,stdio:['pipe','ignore','inherit']})
}
function compare(expected,seen,tick,delta,path=''){
  if(expected===seen)return
  if(typeof expected==='number'&&typeof seen==='number'&&!Number.isInteger(expected)&&!Number.isInteger(seen)){
    const error=Math.abs(expected-seen)
    assert.ok(error<=1e-12,'浮点变化过大 '+tick+path+' '+error)
    delta.fields.add(path);delta.count++
    delta.max=Math.max(delta.max,error)
    return
  }
  if(expected!==null&&typeof expected==='object'){
    assert.deepEqual(Object.keys(seen),Object.keys(expected))
    for(const k of Object.keys(expected))compare(expected[k],seen[k],tick,delta,path+'.'+k)
    return
  }
  assert.equal(seen,expected,'状态字段不符 '+tick+path)
}

const size=128*72
const frame=(bytes,i)=>bytes.subarray(i*size,(i+1)*size)
function distance(a,b){
  let sum=0
  for(let k=0;k<size;k++)sum+=Math.abs(a[k]-b[k])
  return sum/size
}
const round=n=>Number(n.toFixed(5))
function poster(samples,cut){

  const options=[],scores=[]
  for(let i=3;i<samples.length-3;i++){
    const pix=samples[i].gray,tick=cut.frameTicks[i]
    let edges=0,square=0,mean=0,n=0
    for(let y=7;y<65;y++)for(let x=7;x<121;x++){
      const k=y*128+x,v=pix[k]
      edges+=Math.abs(v-pix[k-1])+Math.abs(v-pix[k-128])
      square+=v*v;mean+=v;n++
    }
    const contrast=Math.sqrt(square/n-(mean/n)**2)
    const movement=distance(samples[i-3].gray,samples[i+3].gray)
    const peak=Math.max(0,...cut.events.map(e=>{
      const shift={gain:-5,block:-4,dodge:1,undo:6,remove:6,land:3,restore:4}[e.kind]
      if(shift===undefined||e.tick<cut.handoff)return 0
      const weight=e.kind==='dodge'||e.kind==='block'?6:5
      return weight*Math.exp(-Math.abs(tick-e.tick-shift)/16)
    }))
    const grade=peak+Math.min(2,movement/5)+Math.min(1,edges/n/30)+Math.min(1,contrast/65)
    if(contrast>12&&movement>.08)options.push({frame:i,tick,grade:round(grade),contrast:round(contrast),movement:round(movement)})
  }
  insist(options.length,'无清晰活动帧，放弃生成')
  options.sort((a,b)=>b.grade-a.grade)
  for(const o of options)if(scores.length<3&&scores.every(k=>Math.abs(k.frame-o.frame)>11))scores.push(o)
  return scores
}
function run(command,args){return execFileSync(command,args,{maxBuffer:12<<20,windowsHide:true})}
export function inspect(video,still,cut,ref){
  const probe=path=>JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',path])).streams
  const streams=probe(video),s=streams[0]
  assert.deepEqual([streams.length,s.codec_name,s.width,s.height,s.pix_fmt,s.color_space,s.avg_frame_rate,+s.nb_frames],
    [1,'h264',1280,720,'yuv420p','bt709','30/1',cut.frames])
  assert.ok(Math.abs(Number(s.duration)-cut.frames/30)<.0001)
  const img=probe(still)[0]
  assert.deepEqual([img.codec_name,img.width,img.height],['mjpeg',1280,720])
  const bytes=run('ffmpeg',['-v','error','-xerror','-threads','1','-filter_threads','1','-i',video,'-vf',
    'scale=128:72:flags=area:in_range=tv:out_range=full:in_color_matrix=bt709:out_color_matrix=bt709,format=yuv444p,extractplanes=y',
    '-pix_fmt','gray','-threads','1','-f','rawvideo','-'])
  assert.equal(bytes.length,cut.frames*size)
  let max=0,total=0,moving=0
  for(let i=0;i<cut.frames;i++){
    const f=frame(bytes,i),d=distance(f,ref[i].gray)
    max=Math.max(max,d);total+=d
    if(i&&distance(f,frame(bytes,i-1))>.05)moving++
  }
  const average=total/cut.frames
  insist(moving>cut.frames*.2,'画面变化太少')
  insist(max<4&&average<2.5,'视频与离屏帧不一致')
  return {decoded:cut.frames,moving,peak:round(max),average:round(average),referenceHash:sha(Buffer.concat(ref.map(s=>s.gray)))}
}
export async function film(browser,record,dir,stem,verifyOnly=false){
  const {evaluate,product}=browser,{source,keys,states,data}=record,{cut}=data
  const video=join(dir,stem+'.mp4'),still=join(dir,stem+'.jpg')
  const out=verifyOnly?null:encoder(video),exit=out?once(out,'exit'):null
  const delta={count:0,fields:new Set(),max:0},seen=[],samples=[]
  try{
    await evaluate(load,{source:code(source),config:data.config,keys,names:bits})
    for(const tick of cut.frameTicks){
      const shot=await evaluate(tick=>window.shot({tick}),tick)
      for(const s of shot.states){
        compare(JSON.parse(JSON.stringify(states[seen.length])),s,seen.length,delta)
        seen.push(digest(s))
      }
      const jpg=Buffer.from(shot.pic,'base64')
      samples.push({jpg,gray:Buffer.from(shot.gray,'base64')})
      if(out&&!out.stdin.write(jpg))await once(out.stdin,'drain')
    }
    if(out){out.stdin.end();assert.equal((await exit)[0],0)}
    assert.equal(seen.length,cut.lastTick+1)
    const options=poster(samples,cut),best=options[0]
    if(verifyOnly)assert.equal(sha(readFileSync(still)),sha(samples[best.frame].jpg))
    else writeFileSync(still,samples[best.frame].jpg)
    const checked=inspect(video,still,cut,samples)
    return {format:'H.264',width:1280,height:720,fps:30,audio:false,seconds:cut.frames/30,product,options,
      video:stem+'.mp4',poster:stem+'.jpg',videoSha256:sha(readFileSync(video)),posterSha256:sha(readFileSync(still)),
      traceThroughEnd:digest(seen),delta:{...delta,fields:[...delta.fields]},checked}
  }finally{if(out?.exitCode===null)out.kill()}
}
