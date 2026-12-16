import * as T from './three.module.min.js'
import {world,mobile,mountainImage} from './alpine-world.js'
import {createForest} from './alpine-forest.js'
import {createSkier} from './alpine-rider.js'
import {spray,lens} from './effects.js'
import {patterns,print} from './venue.js'
import {centre,terrain,narrows,pilotY,TAKE,LAND,fade,mix,clamp,smooth,gap} from './src/course.js'
import {currentY,airTime,waiting,spread,enter} from './src/rules.js'
import {cinemaCamera} from './replay.js'
import {festival} from './festival.js'
import {squad} from './squad.js'
const {PI,atan2,min,max,sin,cos,exp,abs}=Math
const col=(hex)=>new T.Color(hex)
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
function gel(){
 const map=print(512,256,(g,w,h)=>{
   const a=g.createLinearGradient(0,0,0,h)
   for(const [k,v] of [[0,'#285084'],[.26,'#97c9ff'],[.437,'#ffe7b7'],[.55,'#243347'],[.7,'#bed8f5'],[1,'#dae8f9']])a.addColorStop(k,v)
   g.fillStyle=a;g.fillRect(0,0,w,h)
   for(let i=0;i<146;i++){
    const x=(i*.618034*w)%w
    g.fillStyle=i%2?'#38405f':'#223047'
    g.beginPath();g.moveTo(x-14,132);g.lineTo(x,92+21*(sin(i*13.7)**2));g.lineTo(x+13,133);g.fill()
   }
   g.fillStyle='#fffcdf';g.fillRect(154,74,32,31)
 })
 map.mapping=T.EquirectangularReflectionMapping;return map
}
function signature(scene,low){
 const a=new T.BufferGeometry(),n=low?16:25,meshV=new T.BufferAttribute(new Float32Array(n*12),3),tint=new T.BufferAttribute(new Float32Array(n*16),4)
 const faces=[]
 for(let i=0;i<n-1;i++)for(const o of [0,2]){let j=4*i+o;faces.push(j,j+1,j+4,j+1,j+5,j+4)}
 a.setIndex(faces);a.setAttribute('position',meshV);a.setAttribute('color',tint)
 const strip=new T.Mesh(a,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false}))
 const points=[],v=new T.Vector3();strip.material.forceSinglePass=true;strip.frustumCulled=false;scene.add(strip)
 return (dt,s,root)=>{
   strip.visible=s.wing
   if(!s.wing){points.length=0;return}
   const row=[]
   for(const sign of [-1,1]){v.set(sign*(.36+.409*spread(s)),-.019,.014);root.localToWorld(v);row.push(v.clone())}
   if(!points[0]||points[0][0].distanceToSquared(row[0])>.146)points.unshift(row);else points[0]=row
   if(points.length>n)points.pop()
   for(let i=0;i<points.length;i++)for(let j=0;j<4;j++){
    const u=i/(n-1),p=points[i][j>>1],off=(j%2-.5)*(.014+.132*u)*(.76+s.throttle*.58)
    meshV.setXYZ(i*4+j,p.x+off,p.y+sin(u*5.9)*u*.075+u*.18,p.z)
    tint.setXYZW(i*4+j,1,.968,.839,.53*(1-u)**2*spread(s))
   }
   a.setDrawRange(0,max(0,(points.length-1)*12));meshV.needsUpdate=tint.needsUpdate=true
 }
}
export async function createView(canvas){
 const baked=await mountainImage()
 const low=mobile,renderer=new T.WebGLRenderer({canvas,antialias:low,alpha:false,powerPreference:'high-performance',stencil:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=low?T.BasicShadowMap:T.PCFShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,16/9,.075,3850)
 scene.fog=new T.FogExp2(0xb3c7e7,.006)
 const head=new T.HemisphereLight(0xc2defa,0xacbee6,1.61)
 const sun=new T.DirectionalLight(0xffcc94,3.1)
 const kicker=new T.DirectionalLight(0xffeddb,.75)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-20,right:20,top:21,bottom:-21,near:1,far:146})
 sun.shadow.mapSize.setScalar(low?1024:2048);sun.shadow.bias=-.00017;sun.shadow.normalBias=.022
 scene.add(head,sun,sun.target,kicker,kicker.target)
 scene.environment=gel();scene.environmentIntensity=.37
 const fx=lens(renderer,low)
 const range=world(T,scene,baked),trees=createForest(T,scene,terrain,centre,47,low,narrows)
 const skier=createSkier(T),pivot=new T.Group()
 pivot.add(skier.root);skier.root.position.y=-.86;scene.add(pivot)
 const venue=patterns(scene,low),marks=festival(scene,low),racers=squad(scene,low)
 const streak=signature(scene,low)
 const shadowTex=print(96,96,g=>{
   const c=g.createRadialGradient(48,48,1,48,48,48);c.addColorStop(0,'#fff');c.addColorStop(.43,'#ffffff89');c.addColorStop(1,'#fff0')
   g.fillStyle=c;g.fillRect(0,0,96,96)
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(1.94,3.53),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,color:0x1c3162,opacity:.67}))
 scene.add(shadow)
 const rendezvous={position:new T.Vector3(),rotation:new T.Quaternion(),blend:0}
 const inverse=new T.Quaternion(),wheelPose=new T.Euler()
 const temp=new T.Vector3(),up=new T.Vector3(0,.86,0),pixelScale={value:1}
 const snow=spray(scene,Math.random,low,pixelScale)
 let w,h,portrait=false,quality=1,alive=true,reduceTime=0,stableTime=0
 let sampled=0,mean=.017,lastPose=null,scaleDirty=false
 const setDimensions=()=>{
  if(!alive)return
  const b=canvas.getBoundingClientRect()
  w=max(2,Math.round(b.width));h=max(2,Math.round(b.height))
  portrait=w/h<.95
  const scale=min(window.devicePixelRatio||1,low?1.75:1.48,Math.sqrt((low?1070000:3100000)/(w*h)))*quality
  const bw=Math.round(w*scale),bh=Math.round(h*scale)
  const changed=canvas.width!==bw||canvas.height!==bh
  if(changed){renderer.setSize(bw,bh,false);fx?.resize(bw,bh)}
  camera.aspect=w/h;camera.updateProjectionMatrix()
  pixelScale.value=bh/720
  scaleDirty=false
  return changed
 }
 const resize=()=>{
   // Changing the WebGL drawing buffer clears it. Redraw even in paused
   // menus, where the main loop intentionally skips renders.
   if(setDimensions()&&lastPose)frame(lastPose.s,0,lastPose.mode,lastPose.perspective)
 }
 const ro=new ResizeObserver(resize);resize();ro.observe(canvas)
 let latestShot=null,cx=0,cy=0,camPitch=0,camYaw=0,camZ=0,init=false,time=0,fall=0,priorD=-100,light=1,fog=0,blue=0,lastMode='',lastCut=-9
 const day=col('#bed1ec'),ice=col('#9ccbdf'),dark=col('#505e92'),key=col('#ffcb92'),cold=col('#afceff'),boreal=col('#83bcff'),sky=col('#c0defd'),floor=col('#a7b9d8'),night=col('#655ca7')
 const target=new T.Vector3()
 const stats={calls:0,triangles:0,quality:1,frames:0,renderMs:0,geometry:0,textures:0}
 function frame(s,dt,mode='play',perspective='near'){
  if(!alive)return
  if(scaleDirty)setDimensions()
  if(!lastPose)lastPose={}
  lastPose.s=s;lastPose.mode=mode;lastPose.perspective=perspective
  time+=dt;const t=time,menu=mode==='lobby',finish=mode==='won'||mode==='lost'
  const passed=s.d,sitting=menu||finish
  const d=menu?s.c.start+(s.c.start===TAKE?69:s.c.start===704?37:8.3):passed
  const delta=d-priorD;priorD=d
  if(lastMode!==mode){if(menu||mode==='play')snow.clear();lastMode=mode;lastCut=t}
  const cut=fade(t,lastCut,lastCut+.62)
  if(Math.abs(delta)>10||s.tick<2)init=false
  if(mode==='reel'&&latestShot!==perspective.shot){snow.clear();streak(0,{wing:false},pivot);latestShot=perspective.shot}
  const flight=airTime(s),trick=s.air?.trick||0,wing=s.wing,spin=2*PI*smooth(flight)
  const car=s.sport==='bike',board=s.sport==='board'
  const exit=wing&&!s.c.flyingEnd&&d>LAND-16
  const unfold=!wing?0:menu?1:exit?clamp((LAND-d)/16):s.c.start===TAKE?1:clamp((d-TAKE)/19)
  const glide=smooth(unfold),targetGear=wing?(exit&&s.swapTo?s.swapTo:s.gear):s.sport
  const lift=sin(PI*flight),x=centre(d)+(menu?0:s.x),ground=terrain(x,d)
  const lipD=exit?LAND:TAKE,lipX=x-centre(d)+centre(lipD)
  const y=menu?wing?pilotY(d):ground:currentY(s)
  const k=s.cfg.scene==='blue'?1:0
  blue=menu?k:mix(blue,k,1-exp(-dt*3))
  const f=sin(d*2.04)*.53+sin(d*3.89+.7)*.32+sin(d*.94)*.15
  const yaw=menu?(car?.22:board?.29:-.23)+sin(t*.37)*.024:s.yaw
  const edge=menu?(wing?.26:-.19)+.11*sin(t*.52):s.load
  const mag=abs(edge),throttle=menu?0:s.throttle
  const intoAir=s.c.end>TAKE&&!exit&&(s.d<TAKE+11&&s.c.start<TAKE)
  const coil=intoAir?.48*fade(s.d,TAKE-7,TAKE)*(1-fade(s.d,TAKE+3,TAKE+11)):0
  const hit=menu?0:s.hit,preload=menu?.04:s.air?.84*(1-smooth(flight*9)):max(smooth((12-waiting(s))/11)*.93,s.charge*.83,coil)
  const rz=cos(yaw),rx=sin(yaw)
  const pitchAt=q=>atan2(terrain(x-rx*.49,q+rz*.49)-terrain(x+rx*.49,q-rz*.49),.98)
  const flat=groundD=>atan2(terrain(lipX-rx*.49,groundD+rz*.49)-terrain(lipX+rx*.49,groundD-rz*.49),.98)
  const natural=wing?mix(flat(exit?LAND+.55:TAKE-.62),atan2(pilotY(d+.6)-pilotY(d-.6),1.2),glide):pitchAt(d)
  const cant=wing?0:atan2((terrain(x+rz*.47,d+rx*.47)-terrain(x-rz*.47,d-rx*.47))*cos(natural),.94)
  let pitch=natural,roll=cant,rot=0
  if(wing){pitch=natural+glide*(-.164*throttle+.037*sin(t*1.48));roll=glide*(-edge*.78+.052*sin(t*2.4))}
  else if(s.air){
   roll=cant*(1-lift)
   pitch=mix(.22,pitchAt(s.air.start+s.air.length),smooth(flight))+.117*lift
   if(trick===2)pitch+=spin
   else if(trick===1){rot=s.air.sign*spin*(car?0:1)+(car?lift*.69:0);roll+=s.air.sign*lift*(.59+.19*sin(flight*2*PI))}
   else {rot=-1.24*lift;roll-=.68*lift;pitch+=.36*lift}
  }
  pivot.rotation.set(pitch,yaw+rot,roll,'YXZ')
  const fit=(u,v)=>{
   const p=temp.set(u,0,v).applyQuaternion(pivot.quaternion)
   return clamp((terrain(x+p.x,d-p.z)-ground-p.y)*cos(natural),-.129,.129)
  }
  pivot.position.set(x,y,-d).add(temp.copy(up).applyQuaternion(pivot.quaternion).lerp(up,wing?glide:smooth(lift*2.3)))
  const joining=exit&&targetGear==='bike'&&unfold<1
  if(joining){
    // A solid motorcycle runs up the snow ramp from below the flyer. It
    // converges to the same local pivot and contact pitch on the last metre.
    const travel=d-1.35*glide,bx=centre(travel)+s.x
    const front=terrain(bx-.68*rx,travel+.68*rz),rear=terrain(bx+.68*rx,travel-.68*rz)
    const angle=atan2(front-rear,1.36)
    const bank=atan2((terrain(bx+.47*rz,travel+.47*rx)-terrain(bx-.47*rz,travel-.47*rx))*cos(angle),.94)
    inverse.copy(pivot.quaternion).invert()
    rendezvous.position.set(bx,(front+rear)*.5+.012,-travel).sub(pivot.position).applyQuaternion(inverse).add(up)
    rendezvous.rotation.setFromEuler(wheelPose.set(angle,yaw,bank,'YXZ')).premultiply(inverse)
    rendezvous.blend=fade(unfold,.025,.21)
  }
  skier.pose({sport:s.sport,gear:targetGear,unfold,exit,approach:joining?rendezvous:null,distance:d,time:t,speed:menu?car?1:4:s.speed,turn:-yaw*1.41,edge,preload,flight,impact:hit,trick,transfer:s.force,flutter:menu?0:f,snow:wing||s.air?null:fit,wing:menu?1:spread(s),throttle,dive:throttle})
  shadow.position.set(x,ground+.039,-d)
  shadow.rotation.set(natural,yaw,cant,'YXZ');shadow.rotateX(-PI/2)
  shadow.visible=!wing||joining;shadow.material.opacity=joining?.54:.72/(1+abs(y-ground));shadow.scale.x=board?1.23:1
  if(joining){
   const q=d-1.35*glide,bx=centre(q)+s.x
   shadow.position.set(bx,terrain(bx,q)+.043,-q)
   shadow.rotation.set(wheelPose.x,yaw,wheelPose.z,'YXZ');shadow.rotateX(-PI/2)
  }
  snow(menu||finish?.12:dt,skier,edge,hit+s.shudder*.44,menu||finish||s.air||wing,s.speed,s.force)
  if(!menu)streak(dt,s,pivot);else streak(dt,{wing:false},pivot)
  camera.clearViewOffset()
  if(mode==='reel'){
   cinemaCamera({camera,x,y,d,s,portrait,cut:perspective,look:target,reduced});init=false
  }else if(menu){
   const arc=wing?.098+.14*sin(t*.19):(board?-.96:car?-1.07:-.72)+.19*sin(t*.19)
   const radius=portrait?(car?3.95:wing?3.74:board?3.72:3.6):(car?3.15:wing?2.93:board?2.76:2.77)
   const ox=x+radius*sin(arc),oz=-d+radius*cos(arc)
   const oy=wing?y+3.16:max(y+1.23+.105*sin(t*.41),terrain(ox,-oz)+.71)
   camera.position.set(ox,oy,oz);camera.fov=portrait?62:47
   camera.lookAt(target.set(x,y+(wing?.95:car?.95:.81),-d-(wing?.46:0)))
   camera.setViewOffset(w,h,-w*(portrait?.05:.175),h*(portrait?.051:-.018),w,h)
   init=false
  }else{
   const as=s.grade,press=abs(as),sway=reduced?.19:1,wide=perspective==='wide'
   const motor=Number(targetGear==='bike')*(1-glide)
   const followExtra=(wide?1.88:0)+motor*.59+(portrait?.19+.15*motor:0)
   const swing=lift*lift*(.42+.58*lift*lift)
   const arc=sway*(clamp(.418*as,-.44,.44)*(1-lift)+swing*(s.air?.sign||1)*(.772-.071*sin(2*PI*flight)))*(portrait?.58:1)
   // Ease away at the two on-snow exchanges, then settle before the next turn.
   const handover=s.team&&!reduced?Math.pow(1-clamp(Math.min(abs(d-308),abs(d-704))/19),2):0
   const radius=mix(3.79,4.24,glide)-.19*press+.28*lift+.18*hit+followExtra+.59*handover
   const follow=radius*cos(arc)
   const tx=x+.68*yaw+sin(arc)*radius
   let ty=y+2.03+lift*.62+preload*.177-.14*hit-.294*press+.385*followExtra+.31*handover+sway*f*.013*(1-lift)
   if(wing)ty=mix(ty,y+3.16+.21*press+.23*followExtra,glide)
   const delta=init?dt:1
   cx=mix(cx,tx,1-exp(-delta*(wing?11:9.85)))
   cy=mix(cy,ty,1-exp(-delta*(wing?16:14.28)))
   camZ=mix(camZ,follow,1-exp(-delta*13.8))
   cy=max(cy,terrain(cx,d-camZ)+.71)
   const pull=finish?.26*cut:0
   camera.position.set(cx+pull,cy,-d+camZ)
   const angle=atan2(cy-y-(.84+.14*motor),Math.hypot(cx-x,camZ))-(portrait?.107:.144)+.052*lift+.016*mag+.035*smooth((9-waiting(s))/9)
   camPitch=mix(camPitch,angle,1-exp(-delta*(portrait?12:9.58)))
   const aim=atan2(cx-x,camZ)*(.76+.23*lift)+yaw*.094
   camYaw=mix(camYaw,aim,1-exp(-delta*(portrait?21:16.6)))
   const rattle=sway*(s.landing*.015*sin(t*44)+s.shudder*.017*cos(t*55))
   camera.rotation.set(-camPitch+rattle,camYaw,sway*(-as*(wing?.184:.111)+lift*.071*(s.air?.sign||1)+rattle),'YXZ')
   camera.fov=(portrait?71.7:54.4)+clamp(s.speed*.119,.2,6.2)+glide*5.2+sway*(lift*1.94+s.landing*1.59+abs(s.force)*1.5+press*1.23+throttle*2.3)
   init=true
  }
  camera.updateProjectionMatrix()
  const shade=max(smooth((narrows(-1,d+10)-.44)*2.6),.65*fade(d,303,432)*(1-fade(d,515,680)))
  light=mix(light,menu?1:1-.43*shade,1-exp(-dt*5))
  sun.color.copy(key).lerp(cold,blue);sun.intensity=(3.19-.91*blue)*light
  head.color.copy(sky).lerp(boreal,blue);head.groundColor.copy(floor).lerp(night,blue)
  head.intensity=(1.31+.24*light)*(1-.26*blue)
  const airKey=lift*blue*(mode==='reel'?1.53:.74)
  kicker.intensity=(menu?1.43:.61)+.42*blue+airKey
  kicker.color.copy(cold).lerp(key,menu?.5:.1+.51*blue)
  sun.position.set(x-36,y+36,-d-31);sun.target.position.set(x,y,-d-7)
  kicker.position.set(x+11,y+9,-d+9);kicker.target.position.set(x,y,-d)
  fog=gap(d)
  scene.fog.color.copy(day).lerp(ice,fog).lerp(dark,blue);scene.fog.density=(low?.00736:.00594)-fog*.0019
  scene.environmentIntensity=.34-.09*blue
  range.update(d,t,camera,blue);trees.update(d);venue.update(menu?{...s,d}:s,t);marks.update(d,t,s,blue);racers.update(s,t,menu||mode==='reel'&&['carve','spin','wing','land'].includes(perspective.shot.view))
  renderer.info.autoReset=false;renderer.info.reset()
  if(fx)fx.render(scene,camera,menu?.0018:reduced?.004:clamp(s.speed*.00052+abs(s.force)*.009+s.landing*.022+throttle*.009,.005,.056))
  else renderer.render(scene,camera)
  stats.calls=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles;stats.quality=quality
  stats.frames++;stats.renderMs=dt*1000;stats.geometry=renderer.info.memory.geometries;stats.textures=renderer.info.memory.textures
  if(dt>0&&dt<.2&&mode==='play'){
   mean=mix(mean,dt,.035);sampled++
   if(sampled>85){
    reduceTime=mean>.032?reduceTime+dt:0;stableTime=mean<.019?stableTime+dt:0
    if(reduceTime>1.7&&quality>.7){quality=max(.67,quality-.16);scaleDirty=true;reduceTime=0}
    else if(stableTime>8&&quality<1){quality=min(1,quality+.1);scaleDirty=true;stableTime=0}
   }
  }
  return stats
 }
 function dispose(){
   if(!alive)return
   alive=false;lastPose=null;ro.disconnect();fx?.dispose();skier.dispose();trees.dispose();range.dispose();venue.dispose();marks.dispose();racers.dispose()
   const used=new Set([scene.environment,sun.shadow])
   scene.traverse(o=>{
     if(o.isInstancedMesh)used.add(o)
     if(o.geometry)used.add(o.geometry)
     for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){
       used.add(m)
       for(const v of Object.values(m))if(v?.isTexture)used.add(v)
     }
   })
   used.forEach(o=>o?.dispose());scene.clear();renderer.dispose();renderer.forceContextLoss()
 }
 // Submit the materials used only while riding, below the loading overlay.
 // The first time the suit opens must not be the first frame compiling it.
 const rehearsal=enter({course:'glide'})
 Object.assign(rehearsal,{d:1184,t:2.52,tick:151})
 frame(rehearsal,1/60,'play')
 const ride=enter({sport:'bike'})
 Object.assign(ride,{d:171,t:7.5,tick:450,load:.71,edge:.64})
 frame(ride,1/60,'play')
 ride.d+=.39;frame(ride,1/60,'play')
 const settle=enter()
 snow.clear();frame(settle,1/60,'play');frame(settle,1/60,'lobby')
 lastMode='';init=false;time=0;sampled=0;light=1
 return {frame,resize,stats,dispose}
}
