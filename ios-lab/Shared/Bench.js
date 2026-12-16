'use strict'
;(()=>{
const $=id=>document.getElementById(id)
const sim=window.PocketTrail
const classic=$('classic'), gpu=$('gpu'),ctx=classic.getContext('2d',{alpha:false})
let drawGL, gl, model=sim.original, state, isRunning=false, mode='handoff', ready=true
let request=0, last=null, lastSimulation=null, nextDraw=0, debt=0, input=0, padMask=0, arrowMask=0, dashMask=0, finger=null
let dropped=0, samples=[], elapsed=0, startTick=0, startLoop=0, lastMeter=0, pausedForBackground=false
const actualWidth=()=>($('render').value==='base'?960:Number($('size').value))
function setup(){
  gl=gpu.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false})
  if(!gl) throw Error('当前设备暂时无法使用 WebGL 2，已保留原画。')
  const shader=(type,source)=>{
    const obj=gl.createShader(type)
    gl.shaderSource(obj,source);gl.compileShader(obj)
    if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(obj))
    return obj
  }
  const program=gl.createProgram()
  const vs=shader(gl.VERTEX_SHADER,vertexSource),fs=shader(gl.FRAGMENT_SHADER,fragmentSource)
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.deleteShader(vs);gl.deleteShader(fs)
  gl.useProgram(program)
  const loc=gl.getUniformLocation(program,'u[0]')
  if(!loc)throw Error('着色器缺失统一参数。')
  return values=>{
    const u=new Float32Array(values);u[24]=gpu.width;u[25]=gpu.height
    gl.viewport(0,0,gpu.width,gpu.height);gl.uniform4fv(loc,u);gl.drawArrays(gl.TRIANGLES,0,3)
  }
}
function paint(){
  if($('render').value==='gl')drawGL(state.values)
  else sim.draw(ctx,classic.width,classic.height)
  const after=state.status!=='playing'
  const put=(key,value)=>{if($(key).textContent!==value)$(key).textContent=value}
  put('hint',mode==='handoff'&&ready?'向下走回金圈，松开方向，停稳点灯。':state.hint)
  put('fuel','灯油 '+state.fuel)
  put('score','营灯 '+state.score+' / '+state.target)
  put('status',after?(state.status==='won'?'全部点亮':'灯油耗尽'):mode==='replay'?(isRunning?'同局回放 · ':'回放暂停 · ')+state.tick:ready?(mode==='handoff'?'高光接手点':'起点'):isRunning?'正在试玩':'已暂停')
  put('start',after?'再来一局':isRunning?'暂停':ready?(mode==='handoff'?'接手这局':'出发'):'继续')
  put('replay',mode==='replay'?'结束回放':'原版同局回放')
  $('view').dataset.tick=state.tick
  $('view').dataset.state=after?state.status:(isRunning?mode:'paused')
}
function clearStats(){
  samples=[];elapsed=0;dropped=0;last=null;lastSimulation=null;nextDraw=0;lastMeter=0;startTick=state.tick;startLoop=state.loop
  pausedForBackground=false;renderStats()
}
function quality(){
  const r=$('render')
  $('error').hidden=true
  if(r.value==='gl'){
    try{if(!drawGL)drawGL=setup()}
    catch(e){$('error').textContent=String(e.message).slice(0,700);$('error').hidden=false;r.value='base'}
  }
  const next=r.value==='gl'?gpu:classic
  next.width=actualWidth();next.height=next.width*9/16
  classic.hidden=next!==classic;gpu.hidden=next!==gpu
  $('size').disabled=r.value==='base'
  $('chip').textContent=({base:'原版',sharp:'原画高清',gl:'WebGL'})[r.value]+' · '+next.width
  clearStats();paint()
}
function resetInput(){
  finger=null;padMask=arrowMask=dashMask=input=0
  $('knob').style.transform='';$('dash').classList.remove('held')
}
function pause(){
  isRunning=false;cancelAnimationFrame(request);request=0;last=null;lastSimulation=null;nextDraw=0
  resetInput();paint();renderStats()
}
function run(){
  if(isRunning)return
  if(state.status!=='playing'){begin(mode==='replay'?'handoff':mode,false)}
  if(pausedForBackground||samples.length)clearStats()
  isRunning=true;ready=false;last=null;lastSimulation=performance.now();nextDraw=0
  paint();request=requestAnimationFrame(tick)
}
function begin(type,auto=false){
  isRunning=false;cancelAnimationFrame(request);request=0;resetInput();mode=type;debt=0;ready=type!=='replay'
  if(type!=='play'){
    model=sim.original
    for(const id of ['world','feel','target'])$(id).value=String(model[id])
  }
  state=sim.start(model,type);clearStats();paint()
  if(auto)run()
}
function simulateTo(ms){
  if(lastSimulation===null){lastSimulation=ms;return}
  const diff=ms-lastSimulation
  if(diff<=0)return
  lastSimulation=ms
  dropped+=Math.max(0,diff-200)
  debt+=Math.min(200,diff)*0.06
  const count=Math.min(12,Math.floor(debt+1e-8))
  debt-=count
  if(count)state=sim.advance(count,input)
}
function tick(ms){
  if(!isRunning)return
  if(nextDraw>ms+0.8){request=requestAnimationFrame(tick);return}
  nextDraw=nextDraw>0&&ms-nextDraw<16.6667?nextDraw+1000/60:ms+1000/60
  if(last!==null){
    const diff=ms-last
    if(diff>0){
      if(samples.length>=120000){pause();$('error').textContent='本段已满 12 万次采样，导出后重新计时。';$('error').hidden=false;return}
      samples.push(diff);elapsed+=diff

    }
  }
  last=ms
  simulateTo(ms)
  if(state.status!=='playing'){pause();return}
  paint()
  if($('stats').open&&ms-lastMeter>1500){renderStats();lastMeter=ms}
  request=requestAnimationFrame(tick)
}
function metrics(){
  const sorted=samples.slice().sort((a,b)=>a-b),n=sorted.length
  const pct=p=>n?Number(sorted[Math.ceil(p*n)-1].toFixed(2)):null
  const w=actualWidth()
  return {format:'zaochang.interval.v1',pairID:'__PAIR_ID__',platform:'web',scene:'clip-90',recipe:model,mode,
    path:$('render').value,pixels:[w,w*9/16],stepHz:60,callbackLimitHz:60,first:[startLoop,startTick],last:[state.loop,state.tick],
    sampleCount:n,activeSeconds:Number((elapsed/1000).toFixed(3)),p50:pct(.50),p95:pct(.95),p99:pct(.99),
    over33ms:sorted.filter(x=>x>33.33).length,over50ms:sorted.filter(x=>x>50).length,
    simulationDiscardMs:Number(dropped.toFixed(1)),complete15min:elapsed>=900000,
    meanCallbackHz:elapsed?Number((n*1000/elapsed).toFixed(2)):null,
    event:'requestAnimationFrame',humanEvidence:false,performanceVerdict:null}
}
function renderStats(){
  const m=metrics()
  $('meter').textContent=m.pixels.join(' × ')+'  /  '+m.activeSeconds+' 秒  /  '+m.sampleCount+' 次\n'+
    '回调频率 '+(m.meanCallbackHz??'—')+' Hz    超过 33 ms '+m.over33ms+' 次\n'+
    '帧间隔中位 / 95% / 99%   '+[m.p50,m.p95,m.p99].map(v=>v??'—').join(' / ')+' ms\n'+
    '起止步数  '+m.first.join('·')+' → '+m.last.join('·')+'   丢弃时间 '+m.simulationDiscardMs+' ms'
}
function download(data,name){
  const raw=JSON.stringify(data,null,2)
  $('receipt').value=raw;$('receipt').hidden=false
  const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download=name+'.json';document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function update(){
  if(isRunning&&mode!=='replay')simulateTo(performance.now())
  input=padMask|arrowMask|dashMask
  if(mode!=='replay'&&state.status==='playing'&&!isRunning&&(input&15))run()
}
function steer(e){
  if(e.pointerId!==finger)return
  const b=$('pad').getBoundingClientRect()
  const dx=(e.clientX-b.left-b.width*0.5)/(b.width*.30),dy=(e.clientY-b.top-b.height*.5)/(b.height*.30)
  const limit=Math.max(1,Math.hypot(dx,dy)),x=dx/limit,y=dy/limit
  const m=Math.max(Math.abs(x),Math.abs(y)),threshold=Math.max(.18,m*.45)
  $('knob').style.transform='translate('+(x*b.width*.30)+'px,'+(y*b.height*.30)+'px)'
  padMask=(x< -threshold?1:x>threshold?2:0)|(y< -threshold?4:y>threshold?8:0);update()
}
const pad=$('pad'),dash=$('dash')
pad.onpointerdown=e=>{if(finger!==null||mode==='replay')return;e.preventDefault();finger=e.pointerId;pad.setPointerCapture(finger);steer(e)}
pad.onpointermove=steer
dash.onpointerdown=e=>{if(mode==='replay')return;e.preventDefault();dash.setPointerCapture(e.pointerId);dash.classList.add('held');dashMask=16;update()}
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  pad.addEventListener(event,e=>{if(finger===e.pointerId){finger=null;padMask=0;$('knob').style.transform='';update()}})
  dash.addEventListener(event,()=>{dash.classList.remove('held');dashMask=0;update()})
}
for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
  if(mode==='replay'||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('textarea,select')&&event==='keydown')return
  const b={ArrowLeft:1,ArrowRight:2,ArrowUp:4,ArrowDown:8,KeyA:1,KeyD:2,KeyW:4,KeyS:8,Space:16}[e.code]
  if(b){e.preventDefault();arrowMask=event==='keydown'?arrowMask|b:arrowMask&~b;update()}
})
$('render').onchange=quality;$('size').onchange=quality
for(const field of ['world','feel','target'])$(field).onchange=()=>{
  model={...sim.original,world:$('world').value,feel:$('feel').value,target:Number($('target').value)}
  begin('play')
}
$('start').onclick=()=>isRunning?pause():run()
$('restore').onclick=()=>begin('handoff')
$('restart').onclick=()=>begin('play')
$('replay').onclick=()=>begin(mode==='replay'?'handoff':'replay',mode!=='replay')
$('stats').ontoggle=renderStats
$('clear').onclick=clearStats
$('save').onclick=()=>{pause();download(metrics(),'zaochang-frames-'+$('render').value)}
$('copy').onclick=()=>{pause();download(model,'zaochang-'+model.world+'-'+model.feel+'-'+model.target)}
window.addEventListener('blur',()=>{if(isRunning){pause();pausedForBackground=true}resetInput()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();pausedForBackground=true}})
gpu.addEventListener('webglcontextlost',e=>{
  e.preventDefault();drawGL=null;$('render').value='base';quality();pause()
  $('error').textContent='图形上下文中断，已保留当前进度并切回原画。';$('error').hidden=false
})
begin('handoff');quality()
})()
