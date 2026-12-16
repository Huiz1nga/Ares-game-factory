// All render and section data below comes from the exact same model as the game.
const api=(()=>{/*MODEL*/
  return {buildModel,buildKite,colours,kiteColours,createPilot,bake}
})()
const $=id=>document.getElementById(id)
const ctx=id=>{const g=$(id).getContext('2d');g.imageSmoothingEnabled=false;return g}
const actor=ctx('actor'),stack=ctx('split'),plane=ctx('layer')
const body=[api.buildModel(),api.buildKite()],pilots=[api.createPilot(),api.createPilot({rival:true})]
const palettes=[api.colours,api.kiteColours].map(arr=>Array.from(arr,c=>'rgb('+(c&255)+' '+(c>>8&255)+' '+(c>>16&255)+')'))
const reduced=window.matchMedia('(prefers-reduced-motion:reduce)').matches
const rad=Math.PI/180,firstAngle=148
let model=0,pose=reduced?'idle':'walk',rotating=!reduced,angle=firstAngle,section,slides,active=0,scanning=false,scanTime=0,start=0,prev=-100,elapsed=0,dirty=true
function paintPalette(a,b){
  $(a).setAttribute('aria-pressed',String(b))
}
const materials=s=>s.cells.reduce((n,c)=>n+Number(c!==0),0)
function locate(value){
  paintPalette('locate',value)
  $('locate').textContent=value?'取消定位':'定位'+$('part').selectedOptions[0].textContent
  dirty=true
}
function refresh(){
  const go=body[model],part=$('part').value
  section=go.body[part]||go.sides[1][part]
  locate($('locate').getAttribute('aria-pressed')==='true')
  slides=section.planes.map(q=>({planes:[q],turns:new Map()}))
  $('slice').max=slides.length
  $('slice').value=1+Math.floor(slides.length/2)
  update()
}
function choose(n){
  model=n
  paintPalette('petrel',n===0);paintPalette('kite',n===1)
  const entry=body[n],parts=[...Object.values(entry.body),...entry.sides.flatMap(s=>Object.values(s).filter(v=>v?.planes))]
  const layers=parts.flatMap(p=>p.planes)
  $('unit').textContent=n?'绯鸢  /  对手机甲':'海燕  /  玩家机甲'
  $('parts').textContent=parts.length
  $('layers').textContent=layers.length
  $('cells').textContent=layers.reduce((num,p)=>num+materials(p),0).toLocaleString('en-US')
  refresh()
}
function update(){
  active=Number($('slice').value)-1
  const p=section.planes[active]
  $('cursor').textContent=(active+1)+' / '+slides.length
  $('which').textContent=active+1
  $('distance').textContent=$('spread').value+'%'
  $('howMany').textContent=materials(p)
  const d=Math.floor(Math.min(84/p.w,60/p.d)),x=Math.floor((92-p.w*d)/2),y=Math.floor((68-p.d*d)/2)
  plane.clearRect(0,0,92,68)
  for(let j=0;j<p.cells.length;j++){
    const m=p.cells[j]
    if(!m)continue
    plane.fillStyle=palettes[model][m*8+5]
    plane.fillRect(x+j%p.w*d,y+Math.floor(j/p.w)*d,d,d)
  }
  dirty=true
}
function drawLayer(){
  const gap=Number($('spread').value)/100,len=slides.length
  const positions=[],r=angle*rad,turn=Math.round(angle*64/360)*360/64
  const solo=gap===0
  const span=solo?[section]:slides
  let x0=Infinity,x1=-Infinity,y0=x0,y1=x1
  for(let n=0;n<span.length;n++){
    const tex=api.bake(span[n],r,64)
    const bank=Math.min(3,Math.floor(4*n/len))
    const distance=bank/3-.5
    const lift=solo?0:Math.round(distance*113*gap)
    const slide=solo?0:Math.round(distance*46*gap+(n===active?86*gap:0))
    for(let i=0;i<tex.length;i+=2){
      const j=tex[i],y=Math.round(j/144),x=j-y*144+slide,yy=y-lift
      x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(yy,y0);y1=Math.max(yy,y1)
      positions.push([x,yy,tex[i+1]&255,n===active&&!solo])
    }
  }
  stack.clearRect(0,0,320,224)
  const z=Math.min(4,199/(x1-x0+1),182/(y1-y0+1))
  const ox=Math.round(123-(x0+x1+1)*.5*z),oy=Math.round(109-(y0+y1+1)*.5*z)
  const px=palettes[model]
  const lit=[]
  for(const [x,y,c,hit] of positions){
    const sx=ox+Math.round(x*z),sy=oy+Math.round(y*z)
    const w=ox+Math.round((x+1)*z)-sx,h=oy+Math.round((y+1)*z)-sy
    stack.fillStyle=px[c]
    stack.fillRect(sx,sy,w,h)
    if(hit)lit.push([sx,sy,w,h])
  }
  if(!solo&&lit.length){
    let u=0,v=0
    for(const [sx,sy,w,h] of lit){
      if(sx>=u){u=sx;v=sy}
      stack.fillStyle='rgba(86,255,212,.54)'
      stack.fillRect(sx,sy,w,h)
    }
    const right=245
    stack.beginPath();stack.moveTo(u+.5,v+.5);stack.lineTo(Math.max(u+8,right-12)+.5,v+.5);stack.lineTo(right+.5,97.5);stack.lineTo(266.5,97.5)
    stack.strokeStyle='#8ceccc';stack.lineWidth=1;stack.stroke()
    stack.fillStyle='#bafee3';stack.fillRect(u-1,v-1,4,4)
  }
  $('bearing').textContent=String(Math.round((turn%360+360)%360)).padStart(3,'0')+'°'
}
function drawActor(t){
  const r=angle*rad
  actor.clearRect(0,0,640,448)
  actor.save()
  actor.translate(320,327)
  for(const [radius,tint] of [[188,'#24404b'],[161,'#365967'],[94,'#365967']]){
    actor.beginPath();actor.ellipse(0,0,radius,.39*radius,0,0,Math.PI*2)
    actor.strokeStyle=tint;actor.lineWidth=2;actor.stroke()
  }
  actor.fillStyle='rgba(3,12,23,.58)'
  actor.beginPath();actor.ellipse(0,0,121,42,0,0,Math.PI*2);actor.fill()
  actor.fillStyle='#ff995c';actor.fillRect(Math.round(Math.sin(r)*175)-4,Math.round(-Math.cos(r)*68)-3,9,7)
  actor.restore()
  const boost=pose==='boost',guard=pose==='guard'
  const scale=model?3.25:3.7
  pilots[model].draw(actor,320,boost?319:351,scale,{time:t,dx:Math.sin(r),dz:-Math.cos(r),speed:pose==='walk'?.8:boost?.7:0,charge:boost?.91:0,dash:boost?.96:0,guard:guard?.95:0,idle:pose==='idle',forward:1,inspect:$('locate').getAttribute('aria-pressed')==='true'?$('part').value:''})
}
function spin(on){
  rotating=on
  $('spin').textContent=on?'暂停旋转':'自动旋转'
  paintPalette('spin',on)
  dirty=true
}
function scan(on){
  scanning=on
  $('scan').textContent=on?'停止查看':'逐层查看'
  paintPalette('scan',on)
  scanTime=elapsed
  dirty=true
}
function point(name){
  pose=name
  document.querySelectorAll('[data-pose]').forEach(o=>o.setAttribute('aria-pressed',String(o.dataset.pose===name)))
  dirty=true
}
function tick(ms){
  requestAnimationFrame(tick)
  if(document.hidden||(!dirty&&ms-prev<32))return
  const dt=Math.min(.065,(ms-prev)*.001)
  prev=ms
  if(!dirty&&!rotating&&!scanning&&pose==='idle')return
  elapsed+=dt
  if(rotating)angle=(angle+dt*27)%360
  if(scanning&&elapsed-scanTime>.265){
    $('slice').value=(active+1)%slides.length+1
    scanTime=elapsed
    update()
  }
  const next=Math.round(angle*64/360)
  if(dirty||next!==start)drawLayer()
  start=next
  drawActor(elapsed)
  dirty=false
}
for(const id of ['actor','split']){
  const c=$(id)
  let drag
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);spin(false);drag={start:e.clientX,angle}}
  c.onpointermove=e=>{if(drag){angle=drag.angle+(e.clientX-drag.start)*330/c.clientWidth;dirty=true}}
  c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>drag=null
  c.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){spin(false);angle+=(e.key==='ArrowLeft'?-1:1)*360/64;e.preventDefault()}}
}
$('spin').onclick=()=>spin(!rotating)
$('petrel').onclick=()=>choose(0)
$('kite').onclick=()=>choose(1)
$('locate').onclick=()=>locate($('locate').getAttribute('aria-pressed')!=='true')
$('part').onchange=()=>{scan(false);locate(true);refresh()}
$('spread').oninput=update
$('slice').oninput=()=>{scan(false);if(+$('spread').value<8)$('spread').value=65;update()}
$('close').onclick=()=>{scan(false);$('spread').value=0;update()}
$('open').onclick=()=>{$('spread').value=100;update()}
$('scan').onclick=()=>{if(+$('spread').value<30)$('spread').value=75;scan(!scanning);update()}
for(const o of document.querySelectorAll('[data-pose]'))o.onclick=()=>point(o.dataset.pose)
$('reset').onclick=()=>{angle=firstAngle;$('part').value='hull';locate(false);$('spread').value=66;spin(!reduced);point(reduced?'idle':'walk');scan(false);refresh()}
spin(rotating);point(pose);choose(0);requestAnimationFrame(tick)
