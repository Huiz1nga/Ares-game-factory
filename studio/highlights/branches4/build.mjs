import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {dir,isolated} from './browser.mjs'
import {root,sha,hash,unpack,names,sources,paths} from './source.mjs'
const render=process.argv.includes('--record'),refs=process.argv.includes('--references'),covers=process.argv.includes('--covers')
assert.equal([render,refs,covers].filter(Boolean).length,1,'使用 --record 重新录制、--references 重建灰度参考或 --covers 只更新封面')
const locked=existsSync(root('./replays.json'))?JSON.parse(readFileSync(root('./replays.json'))):null
const plan=await sources()
if(refs||covers)assert.ok(locked)
const compare=({media,posterFrame,...rest})=>covers?rest:{...rest,posterFrame}
if(locked)assert.deepEqual(locked.pairs.map(compare),plan.map(x=>compare(x.segment)),'来源或状态发生变化，保留旧片')
const manifest={format:'zaochang/branches/1',synthetic:true,humanEvidence:false,hz:60,fps:30,browser:'',
  ffmpeg:execFileSync('ffmpeg',['-version'],{encoding:'utf8',windowsHide:true}).split(/\r?\n/)[0],
  width:1280,height:720,codec:'h264',audio:false,pairs:[]}
mkdirSync(root('./reels/'),{recursive:true})
const cache=join(dir,'frames')
mkdirSync(cache,{recursive:true})
const save=(path,data)=>writeFileSync(root(path),JSON.stringify(data,null,2)+'\n')
const load=async({source,config,keys,names})=>{
  const {createScene}=await import('data:text/javascript;base64,'+source)
  const scene=createScene(config)
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=720
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
  ctx.scale(4/3,4/3)
  let step=0
  const initial=scene.snapshot()
  window.shot=({tick,png})=>{
    const states=step?[]:[initial]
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
    return {states,gray:btoa(String.fromCharCode(...gray)),pic:canvas.toDataURL('image/jpeg',.982).split(',')[1],
      png:png?canvas.toDataURL().split(',')[1]:null}
  }
}
function encoder(target){
  return spawn('ffmpeg',['-v','error','-nostdin','-y','-threads','1','-filter_threads','1','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0',
    '-an','-map_metadata','-1','-vf','scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p','-color_range','tv',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','2','-preset','fast','-crf','18','-g','30',
    '-maxrate','2450k','-bufsize','3300k','-movflags','+faststart','-movie_timescale','15360','-video_track_timescale','15360',target],{windowsHide:true,stdio:['pipe','ignore','inherit']})
}

const evidence=[]
await isolated(async({evaluate,product})=>{
  manifest.browser=product
  for(const {segment:p,config,moduleURL,lead,notes} of plan){
    const media={},luma={},opening={}
    for(const side of paths){
      const branch=p.branches[side],stem=p.id+'-'+side
      const keys=[...unpack(lead),...unpack(branch.runs)]
      await evaluate(load,{source:moduleURL.split(',')[1],config,keys,names})
      const target=name=>fileURLToPath(root('./reels/'+name))
      if(covers){
        const pair=locked.pairs.find(item=>item.id===p.id)
        const {states,pic}=await evaluate(opts=>window.shot(opts),{tick:p.tick+2*p.posterFrame,png:false})
        const jpg=Buffer.from(pic,'base64'),name=stem+'.jpg'
        assert.equal(hash(states[p.tick]),p.startHash)
        assert.equal(sha(readFileSync(target(stem+'.mp4'))),pair.media[stem+'.mp4'].sha256)
        pair.posterFrame=p.posterFrame
        pair.media[name]={sha256:sha(jpg),bytes:jpg.length}
        writeFileSync(target(name),jpg)
        continue
      }
      const output=render?encoder(target(stem+'.mp4')):null
      const exit=output?once(output,'exit'):null
      const hashes=[],gray=[]
      try{
        for(let f=0;f<p.frames;f++){
          const tick=p.tick+2*f
          const shot=await evaluate(opts=>window.shot(opts),{tick,png:false})
          for(const s of shot.states)if(s.tick>=p.tick)hashes.push(hash(s))
          const jpg=Buffer.from(shot.pic,'base64')
          if(!f)opening[side]=sha(jpg)
          gray.push(Buffer.from(shot.gray,'base64'))
          if(render){
            if(!output.stdin.write(jpg))await once(output.stdin,'drain')
            if(f===p.posterFrame)writeFileSync(target(stem+'.jpg'),jpg)
          }
        }
        if(render){
          output.stdin.end()
          assert.equal((await exit)[0],0)
          for(const ext of ['mp4','jpg']){
            const name=stem+'.'+ext,data=readFileSync(target(name))
            media[name]={sha256:sha(data),bytes:data.length}
          }
        }
        assert.equal(hashes.length,p.steps+1)
        assert.equal(hashes[0],p.startHash)
        assert.equal(hashes.at(-1),branch.endHash)
        assert.equal(hash(hashes),branch.traceHash,stem+' 浏览器与逐步状态不符')
        const ref=Buffer.concat(gray)
        luma[side]=sha(ref)
        writeFileSync(join(cache,stem+'.bin'),ref)
        console.log(stem,p.frames,'帧',p.score,'→',branch.endScore,'逐步一致')
      }finally{if(output?.exitCode===null)output.kill()}
    }
    if(covers)continue
    assert.equal(opening.a,opening.b)
    assert.notEqual(luma.a,luma.b)
    assert.equal(sha(readFileSync(root('../../../'+p.source.modulePath))),p.source.moduleSha256)
    manifest.pairs.push({...p,media})
    evidence.push({...notes,openingJpegSha256:opening.a,luma})
  }
})
if(covers)save('./replays.json',locked)
else if(render){
  save('./replays.json',manifest)
  save('./evidence.json',evidence)
}else assert.deepEqual(evidence,JSON.parse(readFileSync(root('./evidence.json'))),'离屏画面与原录制不一致')

