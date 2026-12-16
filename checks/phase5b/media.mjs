// Recreate each frame using the previous batch's saved button runs, not the encoder.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,realpathSync,rmSync,existsSync} from 'node:fs'
import {dirname,basename,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {isDeepStrictEqual as same} from 'node:util'
import {now,sha,save,dir,root,read,modules,key,hashFiles} from './lib.mjs'
import {posts} from '../../studio/highlights/editorial/catalog.mjs'
import {plan} from '../../studio/forge/recipe.mjs'
const reeldir='studio/highlights/reels/',meta=reeldir+'metadata.json'
const bank=read('checks/phase5/batch-200-live.json').proofs
const frozen=read('checks/phase5b/catalog-first.json').reference
const libs=[...modules,meta,'studio/highlights/editorial/catalog.mjs',...frozen.flatMap(x=>['.mp4','.jpg'].map(ext=>reeldir+x.id+ext))]
const start=now(),before=hashFiles(libs)
const w=64,h=36,bytes=w*h*3
const report={synthetic:true,humanEvidence:false,start,before,checks:[],issues:[],requests:[],w,h}
const present=existsSync(join(root,meta))
const metadata=present?read(meta):null
const ff=(name,args)=>execFileSync(name,args,{windowsHide:true,maxBuffer:6*1024*1024,timeout:15000})
const decode=(path,still=false)=>ff('ffmpeg',['-nostdin','-v','error','-protocol_whitelist','file,pipe','-threads','1',
  '-f',still?'image2':'mov','-i',path,'-map','0:v:0','-an','-sn','-dn','-filter_threads','1',
  '-vf','scale=64:36:flags=area:in_color_matrix='+(still?'bt601':'bt709')+',format=rgb24',
  '-fps_mode','passthrough','-f','rawvideo','pipe:1'])
const probe=path=>JSON.parse(ff('ffprobe',['-v','error','-protocol_whitelist','file,pipe','-f','mov',
  '-show_entries','stream=codec_type,codec_name,width,height,avg_frame_rate,nb_frames,duration','-of','json',path])).streams
const mae=(a,b,ai,bi)=>{
  let error=0
  for(let i=0;i<bytes;i++)error+=Math.abs(a[ai*bytes+i]-b[bi*bytes+i])
  return error/bytes
}
function compare(actual,simulated,poster,n){
  assert.equal(actual.length,bytes*n)
  assert.equal(simulated.length,bytes*n)
  assert.equal(poster.length,bytes)
  const errors=[],d=15*bytes
  let aa=0,bb=0,ab=0
  for(let i=d;i<actual.length;i++){
    const x=actual[i]-actual[i-d],y=simulated[i]-simulated[i-d]
    aa+=x*x;bb+=y*y;ab+=x*y
  }
  let shuffled=0
  for(let i=0;i<n;i++){
    errors.push(mae(actual,simulated,i,i))
    shuffled+=mae(actual,simulated,i,(i+Math.floor(n/2))%n)
  }
  const mean=errors.reduce((a,b)=>a+b)/n
  return {n,mean,worst:Math.max(...errors),worstIndex:errors.indexOf(Math.max(...errors)),
    posterMAE:mae(poster,simulated,0,0),halfClipShift:shuffled/n,motion:ab/Math.sqrt(aa*bb),
    decodedHash:sha(actual),referenceHash:sha(simulated)}
}
async function render({module,config,runs,cut}){
  const {createScene}=await import(module)
  const scene=createScene(config)
  const source=document.createElement('canvas'),thumb=document.createElement('canvas')
  source.width=960;source.height=540;thumb.width=64;thumb.height=36
  const ctx=source.getContext('2d',{willReadFrequently:true}),small=thumb.getContext('2d',{willReadFrequently:true})
  small.imageSmoothingEnabled=true
  small.imageSmoothingQuality='high'
  const names=['left','right','up','down','action'],scores=[]
  let encoded='',tick=0,frames=0,prev=0
  const motion={start:null,end:null}
  for(const [mask,total] of runs){
    const input=Object.fromEntries(names.map((k,i)=>[k,Boolean(mask&(1<<i))]))
    for(let j=0;j<total;j++){
      scene.step(1/60,input);tick++
      const s=scene.snapshot()
      if(s.score!==prev){scores.push([tick,s.score,s.status]);prev=s.score}
      if(tick<cut.firstTick||tick>cut.lastTick||(tick-cut.firstTick)%2!==0)continue
      motion.start??=s.score;motion.end=s.score
      scene.draw(ctx)
      small.drawImage(source,0,0,64,36)
      const pixels=small.getImageData(0,0,64,36).data
      let rgb=''
      for(let i=0;i<pixels.length;i+=4)rgb+=String.fromCharCode(pixels[i],pixels[i+1],pixels[i+2])
      encoded+=btoa(rgb)
      frames++
    }
  }
  return {encoded,frames,scores,motion,status:scene.snapshot().status,tick}
}
async function audit(page,expected,index,row){
  const id='clip-'+String(index+1).padStart(2,'0')
  const post=posts[index],m=metadata.clips[index]
  for(const item of [expected,post,m]){
    assert.equal(item.id,id)
    assert.deepEqual(item.ids,expected.ids)
    assert.deepEqual(item.options,expected.options)
  }
  const config=plan(post.ids,post.options).config
  assert.deepEqual(config,expected.config)
  assert.deepEqual(m.config,config)
  const path='production/forge/'+config.engine+'/index.mjs'
  assert.equal(m.modulePath,path)
  const code=readFileSync(join(root,path))
  assert.equal(sha(code),m.moduleSha256)
  const old=bank[key(config)]
  assert.equal(old.inputHash,m.proof.inputHash)
  assert.equal(old.live.frame,m.proof.totalTicks)
  assert.equal(old.live.finalHash,m.proof.finalHash)
  assert.deepEqual(old.live.scores,m.proof.scores)
  const cut=m.cut
  assert(Number.isInteger(cut.firstTick)&&cut.firstTick>0&&cut.lastTick<=old.live.frame)
  assert.equal(cut.stride,2)
  assert.equal(cut.frames,1+(cut.lastTick-cut.firstTick)/2)
  assert(cut.frames>=90&&cut.frames<=270)
  assert.equal(cut.seconds,cut.frames/30)
  const scores=old.live.scores.filter(([t])=>t>=cut.firstTick&&t<=cut.lastTick)
  assert.deepEqual(scores,cut.scores)
  assert(scores.length)
  const media=ext=>{
    const filename=id+'.'+ext,path=join(root,reeldir,filename),raw=readFileSync(path)
    assert.equal(dirname(realpathSync(path)),realpathSync(join(root,reeldir)))
    assert.deepEqual(m.media[filename],{bytes:raw.length,sha256:sha(raw)})
    return path
  }
  const video=media('mp4'),poster=media('jpg')
  const streams=probe(video)
  assert.equal(streams.length,1)
  const stream=streams[0]
  assert.deepEqual([stream.codec_type,stream.codec_name,stream.width,stream.height,stream.avg_frame_rate,Number(stream.nb_frames)],
    ['video','h264',960,540,'30/1',cut.frames])
  assert(Math.abs(Number(stream.duration)-cut.seconds)<.001)
  row.cut=cut;row.stream=stream;row.hash=m.media[id+'.mp4'].sha256;row.original=true
  const {encoded,...proof}=await page.evaluate(render,{module:'data:text/javascript;base64,'+code.toString('base64'),config,runs:old.runs,cut})
  row.proof=proof
  assert.equal(proof.status,'won')
  assert.equal(proof.frames,cut.frames)
  assert.equal(proof.tick,m.proof.totalTicks)
  assert.deepEqual(proof.scores,m.proof.scores)
  assert.deepEqual(proof.motion,{start:m.motion.startScore,end:m.motion.endScore})
  const compareResult=compare(decode(video),Buffer.from(encoded,'base64'),decode(poster,true),cut.frames)
  row.compare=compareResult
  assert(compareResult.mean<10&&compareResult.worst<18&&compareResult.posterMAE<10,'缩略图逐帧差距过大')
  assert(compareResult.motion>.8&&compareResult.mean<compareResult.halfClipShift,'运动变化未对齐')
  row.passed=true
}
let browser
const temp=mkdtempSync(join(dir,'audit-'))
try{
  assert(metadata,'缺少录屏元数据，暂不可复核')
  assert.equal(metadata.synthetic,true);assert.equal(metadata.humanEvidence,false)
  assert.equal(metadata.clips.length,12)
  assert.deepEqual([metadata.hz,metadata.fps],[60,30])
  const {chromium}=createRequire(import.meta.url)(process.env.PW||join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
  process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking','--disable-accelerated-2d-canvas','--disable-gpu']})
  report.browser=browser.version()
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  await page.route('**/*',r=>{report.requests.push(r.request().resourceType());return r.abort()})
  for(const [i,p] of frozen.entries()){
    const row={id:p.id}
    report.checks.push(row)
    try{await audit(page,p,i,row)}catch(e){row.issue=e.message.slice(0,320);report.issues.push([p.id,row.issue])}
  }
}catch(e){report.issues.push(e.message.slice(0,200))}
finally{
  await browser?.close()
  const path=realpathSync(temp)
  assert.equal(dirname(path),realpathSync(dir));assert.match(basename(path),/^audit-[0-9A-Za-z_-]+$/)
  rmSync(path,{recursive:true,maxRetries:3})
}
report.finish=now()
report.after=hashFiles(libs)
if(!same(before,report.after))report.issues.push('运行期源码或清单变化')
if(report.requests.length)report.issues.push('有额外资源请求')
const rows=report.checks.filter(r=>r.passed)
report.passed=rows.length
report.matchedFrames=rows.reduce((n,r)=>n+r.compare.n,0)
save(process.argv[2],report)
console.log(JSON.stringify({pass:report.passed,frames:report.matchedFrames,issues:report.issues.slice(0,2),attempts:report.checks.map(r=>[r.id,r.compare?.mean,r.compare?.motion])}))
if(report.issues.length||rows.length!==12)process.exitCode=1
