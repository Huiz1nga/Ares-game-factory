const by=id=>document.getElementById(id)
const keys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyJ','KeyK','Space']
const down=new Set(),hold=new Set(),physical=new Set(),glide=new Set(),braces=new Set()
export const touch=()=>document.body.classList.contains('tap')
export function controls(api){
  const active=()=>api.screen()==='play'
  if(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches||innerWidth<=600)document.body.classList.add('tap')
  const pad=by('pad'),stick=pad.querySelector('i'),ring=pad.firstElementChild
  let tapShot=false,tapAim=null,stickId=null,x=0,z=0,dash=false,guard=false,drag=null
  function release(){
    stickId=null;x=z=0;stick.style.transform=''
  }
  function allUp(){
    release();hold.clear();glide.clear();braces.clear();down.clear();drag=tapAim=null;dash=guard=tapShot=false
    by('fire').classList.remove('active')
  }
  window.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||e.pointerType==='pen')document.body.classList.add('tap')
  },true)
  const on=e=>{
    if(e.pointerId!==stickId)return
    const b=ring.getBoundingClientRect(),r=b.width*.405
    x=(e.clientX-b.left-b.width*.5)/r;z=(e.clientY-b.top-b.height*.5)/r
    const l=Math.max(1,Math.hypot(x,z));x/=l;z/=l
    if(Math.hypot(x,z)<.095)x=z=0
    stick.style.transform='translate('+x*(r*.85)+'px,'+z*(r*.85)+'px)'
  }
  pad.onpointerdown=e=>{
    if(!active()||stickId!==null)return
    e.preventDefault();stickId=e.pointerId;pad.setPointerCapture(stickId);on(e)
  }
  pad.onpointermove=on
  pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{if(e.pointerId===stickId)release()}
  for(const [id,type]of [['fire','fire'],['guard','guard'],['dash','dash'],['sea','surface']]){
    const button=by(id)
    button.onpointerdown=e=>{
      if(!active())return
      if(type==='surface'&&e.pointerType==='touch')return
      e.preventDefault();button.setPointerCapture(e.pointerId)
      if(type==='guard'||e.button===2){guard=true;braces.add(e.pointerId)}
      else if(type==='dash'){dash=true;glide.add(e.pointerId)}
      else if(e.button===0){
        hold.add(e.pointerId);by('fire').classList.add('active')
        if(type==='surface')drag={x:e.clientX,y:e.clientY,id:e.pointerId}
        if(api.latch){tapShot=true;tapAim=drag}
      }
    }
    button.onpointermove=e=>{
      if(e.pointerId===drag?.id){drag.x=e.clientX;drag.y=e.clientY}
    }
    button.onlostpointercapture=button.onpointercancel=button.onpointerup=e=>{
      hold.delete(e.pointerId);glide.delete(e.pointerId);braces.delete(e.pointerId)
      if(e.pointerId===drag?.id)drag=null
      if(!hold.size)by('fire').classList.remove('active')
    }
    button.oncontextmenu=e=>e.preventDefault()
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
    if(e.code==='KeyJ'&&['play','upgrade'].includes(api.screen()))physical.add(e.code)
    const screen=api.screen()
    if(!e.repeat){
      if(e.code==='Escape'||(e.code==='KeyP'&&['play','paused'].includes(screen))){e.preventDefault();api.pause();return}
      if(['won','lost','paused'].includes(screen)&&e.code==='KeyR'){api.start();return}
      if(screen==='intro'&&e.code==='Enter'&&![...document.querySelectorAll('button,a')].includes(document.activeElement)){api.start();return}
      if(screen==='upgrade'&&['Digit1','Digit2'].includes(e.code)){api.upgrade(Number(e.key)-1);return}
    }
    if(!active()||!keys.includes(e.code))return
    e.preventDefault()
    if(e.repeat)return
    down.add(e.code)
    if(api.latch&&e.code==='KeyJ')tapShot=true
    if(e.code==='Space')dash=true
    if(e.code==='KeyK')guard=true
  })
  window.addEventListener('keyup',e=>{down.delete(e.code);physical.delete(e.code)})
  const lose=()=>{physical.clear();allUp();if(active())api.pause()}
  window.addEventListener('blur',lose)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)lose()})
  function read(){
    const k=(a,b)=>Number(down.has(a)||down.has(b))
    const result={x:x+k('KeyD','ArrowRight')-k('KeyA','ArrowLeft'),z:z+k('KeyS','ArrowDown')-k('KeyW','ArrowUp'),
      dash,guard,guardHeld:down.has('KeyK')||!!braces.size,dashHeld:down.has('Space')||!!glide.size,fire:tapShot||physical.has('KeyJ')||down.has('KeyJ')||!!hold.size,aim:null}
    const aim=drag||tapAim
    if(aim){
      const c=api.position()
      const dx=aim.x-c.x,dz=(aim.y-c.y)*(api.depthScale??1.33),m=Math.hypot(dx,dz)
      if(m>35)result.aim={x:dx/m,z:dz/m}
    }
    dash=guard=tapShot=false;tapAim=null
    return result
  }
  return {allUp,read}
}
