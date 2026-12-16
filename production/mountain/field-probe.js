// Runs beside the game inside the opaque sandbox. Reads a frame counter; never synthesizes input or alters play.
function fieldProbe(cfg){
 const started=performance.now()
 let closed=false,loopId,game,frames=0,dt=0,previous=null,prevFrame=-1,bump=0,issuedAt=0
 let phase='loading',sport='',max=0,slows=0,lost=0,errors=0,active=null,hidden=0,pauses=0,rounds=0
 const times=[],trace=[],sizes=[],stages=[],modes=new Set()
 const send=(kind,payload)=>parent.postMessage({type:'FIELD_'+kind,slug:'alpine-line',payload},'*')
 const phaseNow=()=>document.body.dataset.state
 const elapsed=()=>Math.round(performance.now()-started)
 const round=(x,p=1)=>Number(x.toFixed(p))
 const mark=(event,extra={})=>{if(trace.length<1200)trace.push({ms:elapsed(),event,...extra})}
 const resize=()=>{
   const last=sizes.at(-1)
   if(last?.width===innerWidth&&last?.height===innerHeight)return
   if(sizes.length<200)sizes.push({ms:elapsed(),width:innerWidth,height:innerHeight,dpr:round(devicePixelRatio,2)})
 }
 const endSegment=()=>{
   if(!active)return
   active.activeSeconds=round((dt-active.activeMs)/1000,3)
   active.frames=frames-active.frames
   active.avgFps=active.activeSeconds>0?round(active.frames/active.activeSeconds,2):0
   active.over100=slows-active.over100
   active.endWallMs=elapsed()
   delete active.activeMs
   if(active.frames>0&&stages.length<600)stages.push(active)
   active=null
 }
 function data(final=false){
   let sorted
   if(final)sorted=times.slice().sort((a,b)=>a-b)
   const perf={playSec:round(dt/1000,3),frames,avgFps:dt?round(frames*1000/dt,2):0,maxMs:round(max),over100:slows,phase,sport,completed:rounds,webglLoss:lost,errors,hidden,pauses,wallMs:elapsed(),targetReached:dt>=600000}
   if(!final)return perf
   const pt=q=>sorted.length?round(sorted[Math.max(0,Math.ceil(sorted.length*q)-1)]):null
   return {...perf,p50Ms:pt(.5),p95Ms:pt(.95),p99Ms:pt(.99),measuredIntervals:sorted.length,intervalLimit:150000,seen:[...modes],sizes,trace,stages}
 }
 function stop(){
    if(closed)return
    closed=true
    cancelAnimationFrame(loopId);endSegment()
    mark('stop')
    const d=data(true)
    try{game?.destroy()}catch{d.disposalError=true}
    send('DONE',d)
 }
 function sample(t){
   if(closed)return
   const state=phaseNow(),stat=game?.stats()
   const playing=state==='play'&&!document.hidden
   if(state!==phase){
     mark(state)
     if(state==='paused')pauses++
     if(state==='won'||state==='lost')rounds++
     phase=state
   }
   if(playing&&stat){
     const name=document.getElementById('sportLabel')?.textContent||'未知'
     if(!active||sport!==name){
       endSegment()
       sport=name;modes.add(name)
       active={name,frames,activeMs:dt,over100:slows,startWallMs:elapsed(),quality:stat.quality}
       mark('gear',{name})
     }
     if(prevFrame!==stat.frames){
       if(previous!==null&&t>previous){
         const d=t-previous
         frames++;dt+=d
         if(times.length<150000)times.push(d)
         if(d>100)slows++
         max=Math.max(max,d)
       }
       previous=t;prevFrame=stat.frames
     }
   }else{previous=null;endSegment()}
   if(t-issuedAt>=500||dt>=600000&&!bump){
     issuedAt=t
     if(dt>=600000)bump=1
     send('UPDATE',data())
   }
   loopId=requestAnimationFrame(sample)
 }
 addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='FIELD_STOP')stop()})
 addEventListener('resize',resize)
 document.addEventListener('visibilitychange',()=>{
   previous=null;endSegment()
   if(document.hidden)hidden++
   mark(document.hidden?'hidden':'visible')
   if(!closed)send('UPDATE',data())
 })
 addEventListener('error',()=>{errors++;mark('page-error')})
 addEventListener('unhandledrejection',()=>{errors++;mark('async-error')})
 const canvas=document.getElementById('world')
 canvas.addEventListener('webglcontextlost',()=>{lost++;mark('context-lost');send('ALERT','图形上下文丢失，建议结束并记录。')})
 canvas.addEventListener('webglcontextrestored',()=>mark('context-restored'))
 resize()
 window.gameConfig=cfg
 try{
   game=window.run('play')
   game.ready.then(async()=>{
     if(closed)return
     if(phaseNow()==='error'){errors++;mark('boot-error');send('ALERT','载入失败，请检查 WebGL 2 支持。');return}
     const startedLobby=elapsed()
     const gl=canvas.getContext('webgl2')
     const fence=gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
     if(fence){
       gl.flush()
       while(!closed&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED&&elapsed()<20000)await new Promise(ok=>setTimeout(ok,36))
       if(closed)return
       gl.deleteSync(fence)
     }
     mark('first-lobby',{readyMs:startedLobby,width:canvas.width,height:canvas.height})
     send('READY',{initMs:startedLobby,sceneMs:elapsed(),width:canvas.width,height:canvas.height})
     loopId=requestAnimationFrame(sample)
   }).catch(()=>{errors++;send('ALERT','游戏初始化失败。')})
 }catch{errors++;send('ALERT','设备无法运行当前版本。')}
}
