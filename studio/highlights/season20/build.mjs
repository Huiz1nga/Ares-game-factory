import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {isolated} from './browser.mjs'
import {base,hash,digest,expand,bits,play} from './choreography.mjs'
import {all} from './recording.mjs'
import {art,renderer,stable} from './art.mjs'
import {makePortable} from '../portable/index.mjs'
import {posts} from './catalog.mjs'
const alignment={renderer,clips:[]}
const imported=process.argv[1]!==fileURLToPath(import.meta.url)
const plan=await all(),render=!imported&&process.argv.includes('--record'),refs=imported||process.argv.includes('--references')
assert.ok(render!==refs,'请选择 --record 或 --references')
// --hero 只重选同片中的一帧。仍逐帧核对来源，确认原片和按键未变。
const retake=!imported&&process.argv.includes('--hero')
if(retake)assert.ok(refs&&!render,'--hero 需要 --references')
const updated=[]
const locked=existsSync(base('./origins.json'))?JSON.parse(readFileSync(base('./origins.json'))):null
if(refs)assert.ok(locked&&!render)
if(locked)for(const [i,r] of plan.entries()){
  assert.deepEqual(r.component,locked[i].component,'组件已更新，请另行核对，保留旧片')
  assert.equal(r.evidence.traceHash,locked[i].traceHash,'原录制输入与状态已变化')
}
const save=(name,data)=>writeFileSync(base(name),JSON.stringify(data,null,2)+'\n')
const filenames=['reels','stills']
if(render)for(const path of filenames)mkdirSync(base('./'+path+'/'),{recursive:true})
function packStill(png){
  // 只改 PNG 无损编码参数。解码对比 1280×720 全部 RGB，不能删像素。
  const convert=(input,args)=>execFileSync('ffmpeg',['-v','error','-xerror','-threads','1','-filter_threads','1','-i','pipe:0',
    '-frames:v','1','-threads','1','-pix_fmt','rgb24',...args,'pipe:1'],{input,maxBuffer:6<<20,windowsHide:true})
  const packed=convert(png,['-compression_level','9','-pred','mixed','-f','image2pipe','-c:v','png'])
  const raw=b=>convert(b,['-f','rawvideo'])
  assert.ok(raw(packed).equals(raw(png)))
  return packed
}
const load=async({source,config,keys,names,art,portable})=>{
  const {createScene}=await import('data:text/javascript;base64,'+source)
  const {decorate}=await import(art)
  const {createScene:recipient}=await import(portable)
  const scene=decorate(createScene,true)(config),offline=recipient(config)
  const surface=()=>{
    const el=document.createElement('canvas')
    el.width=960;el.height=540
    return el.getContext('2d',{alpha:false})
  }
  const live=surface(),copy=surface()
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=720
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  let step=0
  const initial=scene.snapshot()
  window.shot=({tick,png,key})=>{
    const states=step?[]:[initial]
    while(step<tick){
      const m=keys[step++]
      const input=Object.fromEntries(names.map((n,i)=>[n,!!(m&1<<i)]))
      scene.step(1/60,input)
      offline.step(1/60,input)
      states.push(scene.snapshot())
    }
    scene.draw(live)
    offline.draw(copy)
    const a=live.getImageData(0,0,960,540).data,b=copy.getImageData(0,0,960,540).data
    const u=new Uint32Array(a.buffer),v=new Uint32Array(b.buffer)
    for(let i=0;i<u.length;i++)if(u[i]!==v[i])throw Error('工作台和离线组件像素不同 T'+tick+' P'+i)
    let rgba=''
    if(key){
      for(let i=0;i<a.length;i+=16384)rgba+=String.fromCharCode(...a.subarray(i,i+16384))
      rgba=btoa(rgba)
    }
    // 保持工作台原生坐标和文字栅格化，只在两路像素完全相同时，等比送入 720p 编码器。
    ctx.drawImage(live.canvas,0,0,1280,720)
    const pixels=ctx.getImageData(0,0,1280,720).data
    const gray=new Uint8Array(128*72)
    for(let y=0,k=0;y<720;y+=10)for(let x=0;x<1280;x+=10){
      let sum=0
      for(let j=y;j<y+10;j++)for(let p=(1280*j+x)*4,end=p+40;p<end;p+=4)sum+=54*pixels[p]+183*pixels[p+1]+19*pixels[p+2]
      gray[k++]=Math.round(sum/25600)
    }
    return {states,rgba,gray:btoa(String.fromCharCode(...gray)),pic:canvas.toDataURL('image/jpeg',.982).split(',')[1],
      png:png?canvas.toDataURL().split(',')[1]:null}
  }
}
function encoder(target){
  return spawn('ffmpeg',['-v','error','-nostdin','-y','-threads','1','-filter_threads','1','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0',
    '-an','-map_metadata','-1','-vf','scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_range','tv',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','2','-preset','fast','-crf','19','-g','30',
    '-maxrate','2250k','-bufsize','3300k','-movflags','+faststart','-movie_timescale','15360','-video_track_timescale','15360',target],{windowsHide:true,stdio:['pipe','ignore','inherit']})
}
export const lumaRefs=new Map()
// 全量保留 Node 和 Chrome 原始摘要。逐字段严格比对，非整数浮点的跨运行时误差单列。
const saved=[],precision=[]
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
await isolated(async({evaluate,product})=>{
  for(const row of plan){
    const {clip:c,timeline:t,component, evidence}=row
    const bytes=readFileSync(base('../../../'+component.path))
    const native=(await play(plan.indexOf(row))).states
    const delta={count:0,fields:new Set(),max:0}
    assert.equal(hash(bytes),component.sha256)
    const {ids,options}=posts.find(p=>p.id===c.id)
    const {html}=await makePortable({version:1,ids,options})
    const portable=html.match(/import \{createScene\} from "(data:text\/javascript;base64,[^"]+)"/)?.[1]
    assert.ok(portable)
    stable()
    await evaluate(load,{source:bytes.toString('base64'),config:c.config,keys:expand(t.runs),names:bits,art,portable})
    const samples={}
    const ticks=Array.from({length:c.frames},(_,f)=>c.firstTick+2*f)
    const output=render?encoder(fileURLToPath(base(c.video))):null
    const exit=output?once(output,'exit'):null
    const hashes=[],luma=[]
    try{
      for(const tick of ticks){
        const png=tick===c.handoff.tick||tick===c.hero.tick
        const key=png||tick===c.firstTick||tick===c.lastTick
        const shot=await evaluate(opts=>window.shot(opts),{tick,png,key})
        if(key){
          const raw=Buffer.from(shot.rgba,'base64')
          assert.equal(raw.length,960*540*4)
          samples[tick]=hash(raw)
        }
        for(const s of shot.states){
          compare(native[hashes.length],s,hashes.length,delta)
          hashes.push(digest(s))
        }
        const jpg=Buffer.from(shot.pic,'base64')
        if(refs){
          if(tick===c.firstTick)assert.equal(hash(jpg),hash(readFileSync(base(c.poster))))
          if(shot.png){
            const image=packStill(Buffer.from(shot.png,'base64'))
            if(retake&&tick===c.hero.tick)updated.push([c,image])
            else assert.equal(hash(image),hash(readFileSync(base(tick===c.hero.tick?c.hero.image:c.handoff.image))))
          }
          luma.push(Buffer.from(shot.gray,'base64'));continue
        }
        
        if(!output.stdin.write(jpg))await once(output.stdin,'drain')
        if(tick===c.firstTick)writeFileSync(base(c.poster),jpg)
        if(shot.png)writeFileSync(base(tick===c.hero.tick?c.hero.image:c.handoff.image),packStill(Buffer.from(shot.png,'base64')))
        luma.push(Buffer.from(shot.gray,'base64'))
      }
      if(render){
        output.stdin.end()
        assert.equal((await exit)[0],0)
        const ref=Buffer.concat(luma)
        
        const entries=[c.video,c.poster,c.hero.image,c.handoff.image]
        saved.push({id:c.id,product,component,traceHash:evidence.traceHash,lumaHash:hash(ref),media:Object.fromEntries(entries.map(name=>[name,hash(readFileSync(base(name)))]))})
      }
      if(refs){
        const data=Buffer.concat(luma)
        lumaRefs.set(c.id,data)
        assert.equal(hash(data),locked.find(e=>e.id===c.id).lumaHash,c.id+' 画面发生变化')
        const gray=execFileSync('ffmpeg',['-v','error','-xerror','-threads','1','-filter_threads','1','-i',fileURLToPath(base(c.video)),
          '-vf','scale=128:72:flags=area:in_range=tv:out_range=full:in_color_matrix=bt709:out_color_matrix=bt709,format=yuv444p,extractplanes=y',
          '-pix_fmt','gray','-threads','1','-f','rawvideo','-'],{maxBuffer:16<<20,windowsHide:true})
        assert.equal(gray.length,data.length)
        for(let f=0;f<c.frames;f++){
          let sum=0
          for(let k=9216*f;k<(f+1)*9216;k++)sum+=Math.abs(gray[k]-data[k])
          assert.ok(sum/9216<4,c.id+' 画面偏移 F'+f)
        }
      }
      stable()
      assert.equal(hashes.length,c.lastTick+1)
      alignment.clips.push({id:c.id,exactFrames:ticks.length,pixelsPerFrame:960*540,first:c.firstTick,handoff:c.handoff.tick,hero:c.hero.tick,last:c.lastTick,rgbaSha256:samples})
      const browserTraceHash=digest(hashes)
      if(!delta.count)assert.equal(browserTraceHash,evidence.traceHash)
      precision.push({id:c.id,browserTraceHash,nodeTraceHash:evidence.traceHash,...delta,fields:Array.from(delta.fields)})
      assert.equal(hash(readFileSync(base('../../../'+component.path))),component.sha256)
      console.log(c.id,c.config.engine,c.config.pattern,ticks.length,'帧',c.handoff.tick,'接手')
    }finally{if(output?.exitCode===null)output.kill()}
  }
})
if(render||retake)save('./pixels.json',alignment)
else assert.deepEqual(alignment,JSON.parse(readFileSync(base('./pixels.json'))))
if(retake){
  assert.equal(updated.length,plan.length)
  for(const [c] of updated){
    const source=locked.find(r=>r.id===c.id)
    for(const [name,expected] of Object.entries(source.media))assert.equal(hash(readFileSync(base(name))),expected)
  }
  for(const [c,image] of updated){
    const source=locked.find(r=>r.id===c.id)
    if(hash(image)===source.media[c.hero.image])continue
    writeFileSync(base(c.hero.image),image)
    source.media[c.hero.image]=hash(image)
  }
  save('./origins.json',locked)
  const {bundle}=await import('./package.mjs')
  await bundle(true)
}
if(render){
  save('./timeline.json',Object.fromEntries(plan.map(x=>[x.clip.id,x.timeline])))
  save('./choices.json',plan.map(x=>x.evidence))
  save('./origins.json',saved)
  save('./precision.json',precision)
  const {bundle}=await import('./package.mjs')
  await bundle(true)
}
