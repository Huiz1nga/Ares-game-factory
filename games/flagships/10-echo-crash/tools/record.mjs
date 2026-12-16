// Browser screencast frames and a parallel tap on the Web Audio destination.
// No input or simulation is injected into game state. Align by capture timestamps.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const dir=process.argv[2]||'qa/clip',race=process.argv[3]==='race',rush=process.argv[3]==='rush'
const full=process.argv[3]==='pack',width=full?1600:1280,height=full?900:720
const dock=process.argv[3]==='dock',model=process.argv[4]||(full?'pickup':rush?'van':dock?'pickup':'coupe')
const tmp='work/movie-'+Date.now()
console.log('frames',tmp)
mkdirSync(dir,{recursive:true});mkdirSync(tmp,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
const p=await browser.newPage({viewport:{width,height}})
const frames=[],err=[],labels=[]
p.on('pageerror',e=>{err.push(e.message);console.error(e.stack)})
await p.addInitScript(()=>{
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(...args){
   if(args[0]===this.context.destination&&!window.tap){
     const tap=window.tap=this.context.createMediaStreamDestination()
     connect.call(this,tap)
     const rec=window.rec=new MediaRecorder(tap.stream,{mimeType:'audio/webm;codecs=opus'})
     const parts=[];rec.ondataavailable=e=>parts.push(e.data)
     window.track=new Promise(resolve=>{rec.onstop=()=>{
       const reader=new FileReader()
       reader.onload=()=>resolve(reader.result.split(',')[1])
       reader.readAsDataURL(new Blob(parts))
     }})
     rec.start();window.audioEpoch=(performance.timeOrigin+performance.now())/1000
   }
   return connect.apply(this,args)
 }
})
const cdp=await p.context().newCDPSession(p)
cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{
  cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  const t=metadata.timestamp
  if(!t||t-(frames.at(-1)?.t||0)<(full?.011:.025))return
  const path=tmp+'/f'+String(frames.length).padStart(5,'0')+'.jpg'
  writeFileSync(path,Buffer.from(data,'base64'));frames.push({t,path})
})
try{
 await p.goto('http://127.0.0.1:47922/'+(full?'?pack':rush?'?rush':dock?'?dock':race?'?race':'')+((full||rush||race||dock)?'&car='+model:''))
 await p.waitForSelector('body[data-ready] canvas')
 await p.waitForTimeout(850)
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:width,maxHeight:height,everyNthFrame:1})
 await p.waitForTimeout(1170)
 if(!full)await p.keyboard.press('r')
 if(full){
   await p.evaluate(()=>{
     window.captureInfo={frames:[],events:[]}
     let then=performance.now(),old='',last=-1
     const follow=t=>{
       if(t>then)captureInfo.frames.push(t-then)
       then=t
       const read=id=>document.getElementById(id).innerText
       const state=[read('site'),read('target'),read('feed'),read('incident'),read('failure')].join(' ')
       if(old!==state||t-last>1100){
         captureInfo.events.push([(performance.timeOrigin+t)/1000,read('clock'),state,read('km'),read('gear')])
         old=state;last=t
       }
       requestAnimationFrame(follow)
     }
     requestAnimationFrame(follow)
   })
 }
 await p.keyboard.down('w')
 if(full){
   const mark=async()=>{
      const hud=(await p.locator('#hud').innerText()).replaceAll('\n',' ')
      console.log(hud);labels.push(hud)
   }
   await mark()
   for(const lap of [2,3]){
     await p.locator('#site').filter({hasText:lap+' / 3'}).waitFor({timeout:104000})
     await mark()
   }
   await p.locator('#card').waitFor({timeout:101000})
   await p.keyboard.up('w');await mark()
   if(!/第 [1-8] 名/.test(labels.at(-1)))throw Error('No three-lap finish')
   const info=await p.evaluate(()=>({...window.captureInfo,result:JSON.parse(document.getElementById('detail').dataset.result)}))
   const times=info.frames.slice().sort((a,b)=>a-b)
   info.fps=1000*times.length/times.reduce((a,b)=>a+b,0)
   info.p95=times[Math.floor(.95*times.length)]
   info.long=times.filter(x=>x>25).length
   writeFileSync(dir+'/race.json',JSON.stringify(info))
   await p.waitForTimeout(3620)
 }else if(rush){
   await p.locator('#feed').filter({hasText:'翻滚'}).waitFor({timeout:17000})
   await p.waitForTimeout(2070)
   await p.keyboard.up('w')
   await p.keyboard.press('v');await p.locator('#replay').waitFor()
   await p.locator('#replay').waitFor({state:'hidden',timeout:28000})
   await p.keyboard.press('e')
   await p.locator('#feed').filter({hasText:'归位'}).waitFor({timeout:3000})
   await p.keyboard.down('w');await p.waitForTimeout(7870)
   await p.keyboard.press('k');await p.keyboard.press('k')
   await p.waitForTimeout(3570)
   await p.keyboard.press('k')
   await p.waitForTimeout(2430);await p.keyboard.up('w')
 }else if(race||dock){
   await p.locator('#site').filter({hasText:'2 / 3'}).waitFor({timeout:60000})
   await p.waitForTimeout(1430);await p.keyboard.up('w')
 }else{
 await p.waitForTimeout(5060);await p.keyboard.up('w')
 await p.locator('#card').waitFor({timeout:12500})
 await p.waitForTimeout(1180);await p.keyboard.press('v')
 await p.locator('#replay').waitFor()
 await p.locator('#card').waitFor({timeout:17000})
 await p.waitForTimeout(700);await p.keyboard.press('r');await p.waitForTimeout(900)
 }
 await cdp.send('Page.stopScreencast')
 const epoch=await p.evaluate(()=>window.audioEpoch)
 const aud=await p.evaluate(()=>{window.rec.stop();return window.track})
 writeFileSync(tmp+'/audio.webm',Buffer.from(aud,'base64'))
 const offset=epoch-frames[0].t,len=frames.at(-1).t-frames[0].t
 const stats={model,mode:process.argv[3],browser:browser.version(),viewport:width+'x'+height,labels,tmp,epoch:frames[0].t,capture:'CDP JPEG and Web Audio Opus',offset,len,frames:frames.length,err}
 console.log(stats);writeFileSync(dir+'/clip.json',JSON.stringify(stats,null,2))
 writeFileSync(tmp+'/frames.json',JSON.stringify(frames))
 let i=0
 const list=[]
 for(let j=0;j<len*30;j++){
   const ref=frames[0].t+j/30
   while(i+1<frames.length&&(full?(frames[i].t+frames[i+1].t)/2:frames[i+1].t)<=ref)i++
   list.push("file '"+frames[i].path.split('/').at(-1)+"'\noption framerate 30\nduration 0.033333\n")
 }
 writeFileSync(tmp+'/seq.txt',list.join(''))
}finally{await browser.close()}
const {offset,len}=JSON.parse(readFileSync(dir+'/clip.json'))
const result=spawnSync('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',tmp+'/seq.txt','-itsoffset',String(offset),'-i',tmp+'/audio.webm','-r','30','-c:v','libx264','-pix_fmt','yuv420p','-crf',full?'21':'20','-preset','fast','-c:a','aac','-b:a','160k','-t',String(len),'-movflags','+faststart',dir+'/Echo-Crash.mp4'],{windowsHide:true})
if(result.status!==0)throw Error(result.stderr.toString())
