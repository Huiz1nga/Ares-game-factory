// 完整解码两路视频，核对同帧封面、原片后段和每帧离屏参考。只在 --record 时写交付报告。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {dir} from './browser.mjs'
import {hash,sha,paths,root} from './source.mjs'
import {stories} from './manifest.mjs'
import {ledger,replay} from './replay.mjs'
const recording=process.argv.includes('--record')
const read=name=>JSON.parse(readFileSync(root('./'+name+'.json')))
const imageSize=128*72
const exec=(cmd,args)=>execFileSync(cmd,args,{windowsHide:true,maxBuffer:24<<20})
const file=path=>fileURLToPath(root(path))
const fmt=n=>Number(n.toFixed(5))
function gray(path,frames,still=false){
  const streams=JSON.parse(exec('ffprobe',['-v','error','-show_streams','-of','json',file(path)])).streams
  assert.equal(streams.length,1)
  const [v]=streams
  assert.deepEqual([v.codec_name,v.width,v.height],[still?'mjpeg':'h264',1280,720])
  if(!still){
    assert.deepEqual([v.pix_fmt,v.color_space,v.avg_frame_rate,v.r_frame_rate,+v.nb_frames,+v.start_time],
      ['yuv420p','bt709','30/1','30/1',frames,0])
    assert.ok(Math.abs(Number(v.duration)-frames/30)<.0001)
  }
  const data=exec('ffmpeg',['-v','error','-xerror','-threads','1','-filter_threads','1','-i',file(path),'-vf',
    'scale=128:72:flags=area:in_range='+(still?'full':'tv')+':out_range=full:in_color_matrix='+
    (still?'bt601':'bt709')+':out_color_matrix=bt709,format=yuv444p,extractplanes=y',
    '-pix_fmt','gray','-threads','1','-f','rawvideo','-'])
  assert.equal(data.length,frames*imageSize)
  return data
}
const frame=(data,i)=>data.subarray(i*imageSize,(i+1)*imageSize)
function distance(a,b){
  assert.equal(a.length,b.length)
  let sum=0
  for(let k=0;k<a.length;k++)sum+=Math.abs(a[k]-b[k])
  return sum/a.length
}
function errors(a,b){
  assert.equal(a.length,b.length)
  const list=Array.from({length:a.length/imageSize},(_,i)=>distance(frame(a,i),frame(b,i)))
  const max=Math.max(...list)
  return {mean:fmt(distance(a,b)),max:fmt(max),peakFrame:list.indexOf(max)}
}
const evidence=read('evidence'),qa=read('acceptance'),entry=read('entry')
const manifestHash=hash(stories),replaysSha256=sha(readFileSync(root('./replays.json')))
for(const sheet of [qa,entry]){
  assert.equal(sheet.manifestHash,manifestHash)
  assert.equal(sheet.replaysSha256,replaysSha256)
  assert.deepEqual(sheet.rows.map(r=>r.id),stories.map(s=>s.id))
}
const results=[]
let frames=0,bytes=0
for(const [i,p] of ledger.pairs.entries()){
  const row=await replay(p.id)
  assert.deepEqual(row,qa.rows[i])
  const tested=entry.rows[i]
  assert.deepEqual([tested.frame,tested.tick,tested.ended,tested.overflow],[p.frame,p.tick,[true,true],false])
  const original=gray(p.source.original,p.frames+p.frame).subarray(imageSize*p.frame)
  const pictures=[],signals=[],refs=[]
  for(const side of paths){
    const clip=stories[i][side],refPath=join(dir,'frames',p.id+'-'+side+'.bin')
    assert.ok(existsSync(refPath),'缺少参考，请先运行 build.mjs --references')
    const ref=readFileSync(refPath)
    assert.equal(sha(ref),evidence[i].luma[side])
    const track=gray(clip.video,p.frames),poster=gray(clip.poster,1,true)
    const nativeError=errors(track,ref),posterError=distance(poster,frame(ref,p.posterFrame))
    const sourceError=side==='a'?errors(track,original):null
    assert.ok(nativeError.max<4&&nativeError.mean<2.5&&posterError<3)
    if(sourceError)assert.ok(sourceError.max<2&&sourceError.mean<1)
    assert.ok(distance(frame(track,0),frame(original,0))<2)
    const dynamic=Array.from({length:p.frames-1},(_,j)=>!frame(track,j).equals(frame(track,j+1))).filter(Boolean).length
    assert.ok(dynamic>p.frames*.5)
    pictures.push({side,nativeError,sourceError,posterError:fmt(posterError),dynamic})
    signals.push(track);refs.push(ref)
    frames+=p.frames
  }
  bytes+=Object.values(p.media).reduce((n,e)=>n+e.bytes,0)
  const prefix=Math.ceil(p.firstDifferentInput/2)*imageSize
  assert.ok(refs[0].subarray(0,prefix).equals(refs[1].subarray(0,prefix)))
  const firstError=distance(frame(signals[0],0),frame(signals[1],0))
  const change=errors(...refs),posterChange=distance(frame(refs[0],p.posterFrame),frame(refs[1],p.posterFrame))
  assert.ok(firstError<1&&posterChange>0.3&&change.max>0.6)
  results.push({id:p.id,framesPerSide:p.frames,prefix:prefix/imageSize,firstError:fmt(firstError),posterChange:fmt(posterChange),change,pictures})
  console.log(p.id,p.frames+'×2','首帧差',fmt(firstError),'封面差',fmt(posterChange),'原片后段最大差',pictures[0].sourceError.max)
}
const checks={internal:true,humanEvidence:false,browser:ledger.browser,manifestHash,replaysSha256,frames,bytes,results}
if(recording)writeFileSync(root('./checks.json'),JSON.stringify(checks,null,2)+'\n')
else assert.deepEqual(checks,read('checks'))
console.log('PASS',results.length,'组 /',frames,'帧 /',bytes,'字节')
