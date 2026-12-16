import {createRequire} from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {cases} from './examples.mjs'
import {lookup} from '../../../studio/highlights/model.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const dir=path.resolve(process.argv[2]||'.local/p20/footage')
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME})
const base=process.env.ZC_BASE||'http://127.0.0.1:47361'
const manifest=[]
const hash=data=>createHash('sha256').update(data).digest('hex')
const save=(name,data)=>{fs.writeFileSync(path.join(dir,name),data,{flag:'wx'});return hash(data)}
try{
  const page=await browser.newPage()
  await page.route('**/*',route=>new URL(route.request().url()).origin===base?route.continue():route.abort())
  await page.goto(base+'/studio/forge/')
  await page.waitForSelector('#player canvas')
  for(const r of cases){
    const {id,config,point}=r
    if(r.season!==19){
      const media='studio/highlights/decide/media/'
      const entry=JSON.parse(fs.readFileSync(media+'manifest.json')).clips.find(v=>v.id===id)
      assert.equal(entry.point,point.end)
      for(const f of [id+'-tile.jpg',id+'-cut.jpg',...(!r.season?[id+'.mp4']:[])]){
        fs.copyFileSync(media+f,path.join(dir,f),fs.constants.COPYFILE_EXCL)
      }
      manifest.push(entry)
      continue
    }
    const init=await page.evaluate(async ({config,point})=>{
      const {createScene}=await import('/production/forge/'+config.engine+'/index.mjs')
      const {decorate}=await import('/studio/forge/finish.mjs')
      const {wrapGoal}=await import('/production/goals/index.mjs')
      const {forkKit}=await import('/studio/highlights/portable/choice/engine.mjs')
      const {batonKit}=await import('/studio/highlights/portable/baton.mjs')
      const make=decorate(wrapGoal(createScene)),f=forkKit(),b=batonKit()
      const scene=make(config),saved=b.open(make,config,point)
      const canvas=document.createElement('canvas')
      canvas.width=960;canvas.height=540
      const ctx=canvas.getContext('2d',{alpha:false})
      saved.scene.draw(ctx)
      const short=document.createElement('canvas')
      short.width=368;short.height=207
      const pen=short.getContext('2d',{alpha:false})
      pen.imageSmoothingQuality='high';pen.drawImage(canvas,0,0,short.width,short.height)
      const frames=f.unpack(point.runs)
      let at=0
      window.drawPart=last=>{
        const result=[]
        while(at<last){
          scene.step(1/60,f.frame(frames[at++]))
          if(at%2===0){
            scene.draw(ctx)
            result.push(canvas.toDataURL('image/png').split(',')[1])
          }
        }
        return {images:result,match:at!==frames.length||JSON.stringify(scene.snapshot())===JSON.stringify(saved.s)}
      }
      return {n:saved.count,score:saved.s.score,poster:canvas.toDataURL('image/jpeg',.95).split(',')[1],small:short.toDataURL('image/jpeg',.84).split(',')[1]}
    },{config,point})
    const source=lookup.get(id)
    const poster=save(id+'-cut.jpg',Buffer.from(init.poster,'base64')),small=save(id+'-tile.jpg',Buffer.from(init.small,'base64'))
    let movie,frames=0,entry,seconds
    if(source){
      const path='studio/highlights/'+source.base+'reels/'+id+'.mp4'
      const m=JSON.parse(fs.readFileSync('studio/highlights/'+source.base+'reels/metadata.json')).clips.find(a=>a.id===id)
      frames=m.cut.frames;seconds=(r.frame+.5)/30
      movie=hash(fs.readFileSync(path));assert.equal(m.media[id+'.mp4'].sha256,movie)
      assert.equal(m.cut.firstTick+m.cut.stride*r.frame,init.n)
      entry='../'+source.base.replace(/^\.\//,'')+'reels/'+id+'.mp4'
    }else{
      const dest=path.join(dir,id+'.mp4')
      const proc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-n','-framerate','30','-f','image2pipe','-i','pipe:0','-an','-c:v','libx264','-threads','3','-crf','17','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart',dest],{stdio:['pipe','ignore','inherit'],windowsHide:true})
      const done=once(proc,'close')
      for(let n=0;n<init.n;n+=20){
        const q=await page.evaluate(last=>window.drawPart(last),Math.min(n+20,init.n))
        assert(q.match)
        for(const v of q.images){if(!proc.stdin.write(Buffer.from(v,'base64')))await once(proc.stdin,'drain');frames++}
      }
      proc.stdin.end()
      assert.equal((await done)[0],0);assert.equal(frames*2,init.n)
      movie=hash(fs.readFileSync(dest));seconds=(frames-.5)/30;entry='./media/'+id+'.mp4'
    }
    const video=source?path.resolve('studio/highlights/decide',entry):path.join(dir,id+'.mp4')
    const detail=JSON.parse(execFileSync('ffprobe',['-loglevel','error','-of','json','-show_entries','stream=codec_name,pix_fmt,width,height,nb_frames,avg_frame_rate',video],{windowsHide:true}))
    assert.equal(detail.streams.length,1)
    const s=detail.streams[0]
    assert.equal(s.codec_name,'h264');assert.equal(s.avg_frame_rate,'30/1');assert.equal(Number(s.nb_frames),frames)
    assert.equal(s.width*9,s.height*16)
    console.log(id,frames,init.n,init.score,s.width,movie.slice(0,12))
    manifest.push({id,tick:init.n,entry,frames,time:seconds,score:init.score,movie,poster,small,source:source?.title,channel:source?.channel.name,editor:!source||source.tag==='作者改编',width:s.width,height:s.height,point:point.end,original:true})
  }
  save('manifest.json',Buffer.from(JSON.stringify({humanEvidence:false,internal:true,clips:manifest},null,2)+'\n'))
}finally{await browser.close()}
