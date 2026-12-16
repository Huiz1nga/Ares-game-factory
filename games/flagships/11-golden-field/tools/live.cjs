// Normal-speed runs. Read only the visible HUD; all actions are ordinary inputs.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),crypto=require('node:crypto')
const name=process.argv[2]||'live',mode=process.argv[3]||'north',record=process.argv.includes('--film')
const heavy=process.argv.includes('--heavy')
const match=process.argv.includes('--match'),legacy=process.argv.includes('--v110')
const folder='review/'+name,game=path.resolve(process.argv.includes('--v140')?'review/v140/GoldenField.html':process.argv.includes('--v130')?'review/v130/GoldenField.html':process.argv.includes('--v120')?'review/v120/GoldenField.html':legacy?'review/v110/GoldenField.html':'release/GoldenField.html')
const hash=crypto.createHash('sha256').update(fs.readFileSync(game)).digest('hex')
const files=[],actions=[],journal=[],errors=[],frames=[]
fs.mkdirSync(folder+'/frames',{recursive:true})
;(async()=>{
 const b=await require('./browser.cjs').launch()
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,offline:true})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.message))
 p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
 const cdp=await p.context().newCDPSession(p)
 await p.addInitScript(rec=>{
  window.intervals=[]
  function count(t){if(document.body?.classList.contains('play'))window.intervals.push(t);requestAnimationFrame(count)}
  requestAnimationFrame(count)
  if(!rec)return
  const real=AudioNode.prototype.connect
  AudioNode.prototype.connect=function(dest,...rest){
   if(dest===this.context.destination&&!window.track){
    let bus=this.context.createMediaStreamDestination()
    real.call(this,bus)
    const recorder=new MediaRecorder(bus.stream,{mimeType:'audio/webm;codecs=opus'})
    window.track=recorder;window.pieces=[]
    recorder.ondataavailable=e=>window.pieces.push(e.data)
    window.recStarted=Date.now()/1000;recorder.start(500)
   }
   return real.call(this,dest,...rest)
  }
 },record)
 await p.goto(pathToFileURL(game).href)
 if(mode==='north'||mode==='clash'||mode==='riposte')await p.click('#route')
 const shot=async n=>{let file=folder+'/'+n+'.jpg';await p.screenshot({path:file,type:'jpeg',quality:95});files.push(file)}
 await p.waitForTimeout(520)
 if(record){
  cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{
   cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
   const filename='frames/'+('00000'+frames.length).slice(-5)+'.jpg'
   fs.writeFileSync(folder+'/'+filename,Buffer.from(data,'base64'))
   frames.push([metadata.timestamp,filename])
  })
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:1280,maxHeight:720,everyNthFrame:1})
 }
 await p.click('#audio');await p.waitForTimeout(377)
 const time=()=>Math.round(performance.now()-t0)
 const tour=process.argv.includes('--tour')
 if(tour){
  await p.click('#inspect')
  await p.waitForTimeout(660)
  await p.mouse.move(790,374);await p.mouse.down()
  for(let i=1;i<=58;i++){
   await p.mouse.move(790-277*(1-Math.cos(Math.PI*i/58))/2,374)
   await p.waitForTimeout(14)
  }
  await p.mouse.up();await p.waitForTimeout(242)
  await p.click('#rigNext');await p.waitForTimeout(956)
  await p.click('#rigNext');await p.waitForTimeout(875)
  await p.click('#rigNext');await p.waitForTimeout(598);await p.click('#rigNext')
  await p.waitForTimeout(753)
 }
 await p.click(tour?'#sortie':'#start');const t0=performance.now(),wallStart=Date.now()/1000
 const press=async k=>{actions.push([time(),k]);if(k[0]==='+')await p.keyboard.down(k.slice(1));else if(k[0]==='-')await p.keyboard.up(k.slice(1));else await p.keyboard.press(k)}
 let last='',held='',guard=0,lastDash=0,firing=false,turn=-1,playing=0,previous=0
 let lastQ=-10000,lastE=-10000
 const read=()=>p.evaluate(()=>['count','hull','message','title','detail'].map(id=>document.getElementById(id).innerText))
 // Reproduce identical input targets on each unmodified offline build.
 let startFrame=null
 if(match){
  const script=mode==='riposte'?[[1540,'+k'],[2380,'-k'],[process.argv.includes('--v120')?2630:3545,'+j'],[4700,'-j']]:
   mode==='canopy'?[[715,'+a'],[718,'+w'],[1140,'+Space'],[1485,'-w'],[2550,'-Space'],[2720,'-a']]:
   mode==='furrow'?[[714,'+a'],[716,'+w'],[1000,'+Space'],[1695,'-Space'],[1860,'-w'],[2120,'-a']]:
   mode==='north'?[[1545,'k'],[2630,'+j'],[4400,'-j']]:
   mode==='clash'?[[1430,'+j'],[1560,'+a'],[2260,'-a'],[3860,'-j']]:
   [[1340,'+d'],[1930,'+Space'],[2090,'-Space'],[2210,'+s'],[2470,'-d'],[3260,'-s']]
  const events=[...script],finish=mode==='riposte'?5450:mode==='furrow'?3550:mode==='north'?5000:mode==='clash'?4220:4210
  while(time()<finish){
   const t=time()
   while(events.length&&events[0][0]<=t)await press(events.shift()[1])
   const columns=await read(),hud=columns.slice(0,4).join(' | ')
   if(startFrame===null&&columns[2])startFrame=frames.at(-1)?.[0]
   if(hud!==last){last=hud;journal.push([t,hud])}
   await p.waitForTimeout(Math.max(1,Math.min(12,(events[0]?.[0]??finish)-time()-2)))
  }
 }
 while(!match&&time()<96000){
  const now=time(),[count,hull,msg,title,detail]=await read()
  let hud=[count,hull,msg,title].join(' | ')
  if(hud!==last){journal.push([now,hud]);last=hud;console.log(now,hud)}
  if(title==='区域肃清'||title==='机体离线'){
   journal.push([now,detail]);console.log(detail);await shot('end');break
  }
  if(title==='选择强化'){
   if(held)await press('-'+held);held=''
   await press('-j');firing=false;turn=-1
   await p.waitForTimeout(680);await shot('upgrade')
   await press(mode==='north'?'2':'1');previous=time();continue
  }
  playing+=now-previous;previous=now
  if(mode!=='loss'){
   const prep=mode==='north'&&playing<2700
   const danger=msg.includes('格挡！')
   if(danger&&now-guard>700){
    await p.waitForTimeout(218)
    await press('k');guard=time()
   }
   if(!prep){
    let v=playing-(mode==='north'?2700:0)
    if(heavy){
     const north=mode==='north'
     if(!msg.includes('格挡')&&!msg.includes('反制')&&!msg.includes('整备')&&!msg.includes('肃清')){
      if(v>(north?2260:320)&&now-lastE>6850){await press('e');lastE=now}
      if(v>(north?3030:1030)&&now-lastQ>9780){await press('q');lastQ=now}
     }
     if(v>(north?0:1830)&&!firing){await press('+j');firing=true}
     v-=north?1570:1780
     if(v<0){await p.waitForTimeout(29);continue}
    }
    if(!firing){await press('+j');firing=true}
    const i=Math.floor(v/1280)
    if(i!==turn){
     if(held)await press('-'+held)
     turn=i;held=['d','s','a','w'][i%4];await press('+'+held)
    }
    if(v>410&&now-lastDash>(lastDash?5040:410)&&!msg.includes('格挡')&&!msg.includes('反制')&&now-guard>800){
     await press('+Space');lastDash=now
     await p.waitForTimeout(i%3===0?405:115);await press('-Space')
    }
   }
  }
  await p.waitForTimeout(28)
 }
 await p.waitForTimeout(match?120:1200)
 let audioStart=0
 if(record){
  await cdp.send('Page.stopScreencast')
  const audio=await p.evaluate(async()=>{
   const t=window.track
   const data=await new Promise(resolve=>{t.onstop=()=>resolve(new Blob(window.pieces));t.stop()})
   let bin='',arr=new Uint8Array(await data.arrayBuffer())
   for(let i=0;i<arr.length;i+=16384)bin+=String.fromCharCode(...arr.subarray(i,i+16384))
   return [window.recStarted,btoa(bin)]
  })
  audioStart=audio[0]
  fs.writeFileSync(folder+'/audio.webm',Buffer.from(audio[1],'base64'))
  fs.writeFileSync(folder+'/timestamps.json',JSON.stringify(frames))
 }
 const {times,gpu,gl}=await p.evaluate(()=>{
  let g=document.querySelector('#world').getContext('webgl2')
  return {times:window.intervals,gpu:g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),gl:g.getError()}
 })
 const dt=times.slice(1).map((t,i)=>t-times[i]).filter(n=>n>0&&n<500).sort((a,b)=>a-b)
 const perf={gpu,gl,samples:dt.length,median:dt[dt.length>>1],p95:dt[Math.floor(dt.length*.95)],over33:dt.filter(v=>v>33.5).length,meanFps:1000*dt.length/dt.reduce((v,x)=>v+x,0)}
 const report={hash,mode,heavy,tour,match,legacy,startFrame,wallStart,started:t0,realTime:true,record,files,frames:frames.length,audioStart,errors,perf,actions,journal}
 fs.writeFileSync(folder+'/run.json',JSON.stringify(report,null,2));console.log(report.perf,errors)
 if(errors.length||!match&&!journal.at(-1)[1].includes('用时'))process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
