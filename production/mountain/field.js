const el=id=>document.getElementById(id)
let game,report,live,source,attached=false,stopping=false,url,stopTimer,scene,started,startTime,received=0,suspended=0
const comments=['heat','sound','note']
const clearURL=()=>{if(url)URL.revokeObjectURL(url);url=null}
const dt=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(Math.floor(x%60)).padStart(2,'0')
const metric=(label,value)=>{
 const item=document.createElement('div'),v=document.createElement('strong'),k=document.createElement('small')
 v.textContent=value;k.textContent=label
 item.append(v,k);el('metrics').append(item)
}
const raw=()=>JSON.stringify(report,null,2)+'\n'
function update(){
 if(!report)return
 report.observations=Object.fromEntries(comments.map(key=>[key,el(key).value.trim()]))
 clearURL()
 el('text').value=raw()
 el('export').href=url=URL.createObjectURL(new Blob([raw()],{type:'application/json;charset=utf-8'}))
 el('status').textContent=''
}
function done(r,timeout){
 clearTimeout(stopTimer)
 const measure=r||live||{playSec:0,frames:0,avgFps:0,completed:0}
 const device=el('device')
 const sizes=measure.sizes||[]
 const portrait=sizes.some(x=>x.height>x.width),landscape=sizes.some(x=>x.width>x.height)
 const met=Boolean(!timeout&&r?.targetReached)
 report={format:'zaochang-mountain-device.1',app:'alpine-line@v1',playerPackageSha256:'@@hash@@',ruleSet:source?.game_config,testMode:'free',device:{selfReported:device.value,model:el('model').value.trim(),source:'tester-selected, no hardware attestation'},startedAt:startTime,wallSec:Math.round((performance.now()-started)/100)/10,scene,visibleHostSwitches:suspended,deviceEvidence:{bothOrientations:portrait&&landscape,backgroundReturn:(measure.hidden||0)>0,targetReached:met,review:'pending human review'},receivedReports:received,unload:timeout?'no-receipt':attached?'acknowledged':'unconfirmed',measure,method:'WebGL render-frame changes during visible play, sampled by requestAnimationFrame. Paused, hidden, lobby and result intervals excluded. No onboard temperature sensor data.'}
 if(game){game.remove();game=null}
 el('room').hidden=true;el('result').hidden=false
 el('outcome').textContent=timeout?'记录不完整':met?'已记录 10 分钟滑行':'本轮提前结束'
 el('deviceName').textContent=device.selectedOptions[0].textContent+(el('model').value.trim()?'　/　'+el('model').value.trim():'')
 el('metrics').replaceChildren()
 const reading=(v,unit)=>Number.isFinite(v)?v+unit:'未取得'
 metric('有效滑行',reading(measure.playSec,' 秒'));metric('平均绘制帧率',reading(measure.avgFps,' FPS'))
 metric('95% 帧间隔不超过',reading(measure.p95Ms,' ms'));metric('超过 100 ms 的帧间隔',reading(measure.over100,' 次'))
 metric('初始化至首帧就绪',reading(scene?.sceneMs,' ms'));metric('图形上下文丢失',reading(measure.webglLoss,' 次'))
 const desc=[met?'已达到时长目标':'未取得足够的有效滑行记录',portrait&&landscape?'横竖屏均有记录':'横竖屏未测全',measure.hidden?'记录到切后台':'未记录切后台',attached?'收到卸载回执':'未收到卸载回执']
 if(measure.errors||timeout||measure.webglLoss)desc.push('有异常，需查看明细')
 el('summary').textContent=desc.join('。')+'。'
 el('text').hidden=true;el('end').disabled=false;el('begin').disabled=false
 update();window.scrollTo(0,0)
}
function stop(){
 if(!game||stopping)return
 stopping=true;el('end').disabled=true;el('fps').textContent='正在整理记录'
 game.contentWindow.postMessage({type:'FIELD_STOP'},'*')
 stopTimer=setTimeout(()=>done(null,true),5000)
}
const alertBox=msg=>{el('error').hidden=false;el('error').textContent=msg}
addEventListener('message',e=>{
 if(!game||e.source!==game.contentWindow||e.origin!=='null'||e.data?.slug!=='alpine-line')return
 const {type,payload}=e.data
 if(type==='ZAOCHANG_DISPOSED'){attached=true;return}
 if(type==='FIELD_ALERT'){alertBox(payload);return}
 if(type==='FIELD_READY'){scene=payload;el('fps').textContent='在大厅点出发';return}
 if(type==='FIELD_DONE'){done(payload,false);return}
 if(type!=='FIELD_UPDATE'||stopping)return
 live=payload;received++
 el('clock').textContent=dt(live.playSec)+' / 10:00'
 el('end').classList.toggle('prime',live.targetReached)
 el('fps').textContent=live.targetReached?'已满 10 分钟':live.phase==='play'?Math.round(live.avgFps)+' FPS · '+(live.sport||'滑行'):live.phase==='lobby'?'在大厅点出发':live.phase==='paused'?'已暂停计时':live.phase==='won'||live.phase==='lost'?'可再来一局':'等待滑行'
})
el('begin').onclick=async()=>{
 if(game)return
 try{
   el('begin').disabled=true;el('bad').textContent=''
   if(!source){
     const b=Uint8Array.from(atob(el('payload').textContent.trim()),x=>x.charCodeAt(0))
     source=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
     if(source?.game_metadata?.game_id!=='alpine-line')throw Error()
     source.game_config={...source.game_config,course:'free'}
   }
   live=null;scene=null;stopping=false;attached=false;suspended=0;received=0
   el('fps').textContent='正在载入雪场';el('clock').textContent='00:00 / 10:00';el('end').classList.remove('prime')
   el('intro').hidden=true;el('error').hidden=true;el('room').hidden=false
   started=performance.now();startTime=new Date().toISOString()
   game=document.createElement('iframe')
   game.title='燃雪山脊实机复测';game.setAttribute('sandbox','allow-scripts')
   const run='('+fieldProbe.toString()+')('+JSON.stringify(source.game_config)+')'
   game.srcdoc=source.game_code.replace('</body>',()=>'<script>'+run+'<\/script></body>')
   el('slot').append(game)
 }catch{
   game?.remove();game=null;source=null
   el('intro').hidden=false;el('room').hidden=true;el('bad').textContent='当前浏览器无法解包，请在新版浏览器中打开完整版。'
   el('begin').disabled=false
 }
}
el('end').onclick=stop
el('again').onclick=()=>{
 for(const id of comments){const c=el(id);if(c.tagName==='SELECT')c.selectedIndex=0;else c.value=''}
 el('intro').hidden=false;el('result').hidden=true;window.scrollTo(0,0)
 clearURL();report=null
}
for(const id of comments)el(id).addEventListener('input',update)
el('copy').onclick=async()=>{
 if(!report)return
 try{await navigator.clipboard.writeText(raw());el('status').textContent='记录已复制。'}
 catch{el('text').hidden=false;el('text').focus();el('text').select();el('status').textContent='可在下方选中并复制记录。'}
}
document.addEventListener('visibilitychange',()=>{if(game&&document.hidden)suspended++})
addEventListener('pagehide',e=>{if(!e.persisted){game?.contentWindow?.postMessage({type:'ZAOCHANG_DISPOSE'},'*');clearURL()}})
