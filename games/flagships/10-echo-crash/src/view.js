import * as T from 'three'
import {V,grain,material,envMap} from './geo.js'
import {valley} from './valley.js'
import {mountains} from './alpine.js'
import {hydro} from './hydro.js'
import {mudscape} from './mudscape.js'
import {roost} from './roost.js'
import {classics} from './cars3d.js'
import {at} from './course.js'
import {elevation} from './soil.js'
import {fleet} from './vehicles.js'
import {road} from './road.js'
import {atmosphere} from './sky.js'
import {rng} from './config.js'
import {Finish} from './finish.js'
import {Optics} from './optics.js'
function soft(sharp=false){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,sharp?'#000101':'#ffffff');g.addColorStop(sharp?.55:.25,sharp?'#050506cc':'#ffffff83')
  g.addColorStop(1,sharp?'#04081100':'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;return t
}
function effects(scene,map){
  const shards=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),400)
  const streaks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0x0a0d12,transparent:true,opacity:.56,depthWrite:false}),320)
  shards.frustumCulled=streaks.frustumCulled=false
  scene.add(shards,streaks)
  const plume=Array.from({length:40},()=>{
    const obj=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,color:0xdbe0de}))
    scene.add(obj);return obj
  })
  const d=new T.Object3D(),color=new T.Color()
  const flash=new T.PointLight(0xff8b31,0,6);scene.add(flash)
  return (frame,run)=>{
    let n=0,m=0,u=0;flash.intensity=0
    for(let i=run.hits.length-1;i>=0;i--){
      const h=run.hits[i],age=frame.t-h.t
      if(age<0||age>2||n>=400)continue
      const seed=rng(Math.floor(h.t*1472)+h.a*198),e=Math.min(1,h.energy)
      if(age<.12&&e>.18&&flash.intensity===0){flash.position.set(h.x,h.y??1,h.z);flash.intensity=64*e*(1-age/.12)}
      for(let j=0;j<4+(frame.race?27:41)*e&&n<400;j++){
        const a=seed()*6.28,power=(.3+seed())*e,vel=power*13,size=.04+.16*seed(),spark=j%3!==0
        const y=(h.y??.7)+(2+seed()*8)*power*age-8*age*age
        if(spark&&y<.022)continue
        const t=Math.min(.79,age)
        d.position.set(h.x+Math.cos(a)*vel*t,Math.max(.056,y),h.z+Math.sin(a)*vel*t)
        d.scale.set(spark?.021:size,spark?.026:size*.45,spark?.33:size*1.6)
        d.rotation.set(spark?Math.atan(age*2-.58):t*j,-a+Math.PI*.5,spark?0:t*j*1.5)
        d.updateMatrix();shards.setMatrixAt(n,d.matrix)
        shards.setColorAt(n++,spark?color.setRGB(4,1.35+.34*Math.cos(j),.15):color.set([0x252931,0xbcc4be,h.direct?0xe47d0b:0x216172][j%5%3]))
      }
      for(let j=0;j<3&&u<plume.length;j++){
        const p=plume[u++];p.position.set(h.x+age*(2-seed()*5),(h.y??.6)+age*seed()*2,h.z+age*seed()*3)
        p.material.opacity=.51*e*(1-age*.5);p.scale.setScalar(.92+age*4.6)
      }
    }
    if(!frame.race)for(let i=run.tape.length-1;i>0&&m<320;i-=2){
      const a=run.tape[i],b=run.tape[Math.max(0,i-2)],age=frame.t-a.t
      if(age<0)continue
      if(age>4.2)break
      const p=a.cars[0],q=b.cars[0]
      const mark=a.skid||run.crash&&a.t>=run.crash
      const spray=age<.41&&a.speed>8&&u<plume.length
      if(!mark&&!spray)continue
      for(const side of [-.85,.85]){
        const x=p.x+Math.cos(p.a)*side-Math.sin(p.a)*1.39,z=p.z+Math.sin(p.a)*side+Math.cos(p.a)*1.39
        if(!mark){
          if(u<plume.length){
            const water=plume[u++],puff=age/.41
            water.position.set(x+.42*side*puff,.128+age*.93,z)
            water.scale.set(1.13+age*3.3,.4+age*2.34,1)
            water.material.opacity=.23*(1-puff)*Math.min(1,(a.speed-8)/17)
          }
          continue
        }
        const dx=q.x+Math.cos(q.a)*side-Math.sin(q.a)*1.39-x,dz=q.z+Math.sin(q.a)*side+Math.cos(q.a)*1.39-z
        d.position.set(x+dx*.5,.022,z+dz*.5);d.scale.set(.185,.007,Math.hypot(dx,dz)+.03);d.rotation.set(0,Math.atan2(dx,dz),0)
        d.updateMatrix();streaks.setMatrixAt(m++,d.matrix)
        if(age<.55&&u<plume.length&&a.speed>6){
          const f=plume[u++];f.position.set(x,.26+age*.69,z);f.scale.setScalar(.76+age*3)
          f.material.opacity=.18*(1-age/.55)
        }
      }
    }
    for(let i=u;i<plume.length;i++)plume[i].visible=false
    for(let i=0;i<u;i++)plume[i].visible=true
    shards.count=n;streaks.count=m;shards.instanceMatrix.needsUpdate=streaks.instanceMatrix.needsUpdate=true
    if(n)shards.instanceColor.needsUpdate=true
  }
}
const mix=(a,b,t)=>a+(b-a)*t,cap=x=>Math.min(1,Math.max(0,x))
// Impulse response in the camera's local frame. A fresh rail brush should
// not erase the larger, slower kick of a vehicle hit a few frames earlier.
function cabinMotion(frame,run){
  let roll=0,heave=0,lateral=0,kick=0
  for(let i=run.hits.length-1;i>=0;i--){
    const h=run.hits[i],age=frame.t-h.t
    if(age>.72)break
    if(age<0||!h.direct)continue
    const dv=h.deltaV??h.j/run.hero.spec.kg
    const weight=cap((dv-.28)/8),side=Math.max(-1,Math.min(1,(h.side||0)/Math.max(1,dv)))
    const bounce=Math.exp(-age*8)*weight
    const shift=Math.exp(-age*6.8)*Math.sin(age*13)*weight
    heave+=bounce*(.097*Math.sin(age*53)+.075*Math.sin(age*22))
    lateral-=shift*.58*side
    roll+=shift*.079*side+bounce*.018*Math.sin(age*46)
    kick+=shift*.53
  }
  return {roll:.052*Math.tanh(roll/.052),heave:.17*Math.tanh(heave/.17),
    lateral:.36*Math.tanh(lateral/.36),kick:.34*Math.tanh(kick/.34)}
}
export class View {
  constructor(canvas,run){
    const low=this.low=matchMedia('(pointer:coarse)').matches
    const opt=new URLSearchParams(location.search)
    const renderer=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
    const scene=this.scene=new T.Scene(),sun=this.dir=V(.218,.207,-1).normalize()
    scene.background=new T.Color(0xa8b9c3);scene.fog=new T.FogExp2(0x919da4,.0032)
    const key=this.key=new T.DirectionalLight(0xffd19b,5.06)
    key.castShadow=true;key.shadow.mapSize.setScalar(low?1024:2048)
    Object.assign(key.shadow.camera,{near:1,far:345,left:-67,right:67,top:66,bottom:-66})
    key.shadow.normalBias=.042;key.shadow.bias=-.00027
    scene.add(key,key.target,new T.HemisphereLight(0xd1e0ff,0xc4a691,.432))
    const tex=this.texture=grain(),timer=this.clock={value:0},foam=this.foam=soft(),ao=this.ao=soft(true)
    scene.environment=envMap();scene.environmentIntensity=.465
    const m=material(tex)
    this.camera=new T.PerspectiveCamera(48,1,.105,1050)
    atmosphere(scene,tex,sun)
    const hdr=!low&&renderer.extensions.has("EXT_color_buffer_float")
    if(run.race){
      mountains(scene,m,low,sun,tex,true)
      hydro(scene,m,tex,timer,foam,low,sun,true)
      this.road=mudscape(scene,m,tex,timer,!hdr,sun,run.road)
      this.tracks=roost(scene,foam,low)
    }else{
      valley(scene,m,tex,timer,foam,low,sun)
      this.road=road(scene,tex,sun,!hdr)
    }
    this.finish=new Finish(tex,!hdr)
    if(hdr)this.optics=new Optics(sun)
    this.drawCars=(run.race?classics:fleet)(scene,material(tex,'auto'),run,ao,this.finish)
    this.fx=effects(scene,foam)
    this.shot=opt.get('shot')
    if(opt.has('clay')||opt.has('draft')){
      this.clay=true
      const raw=opt.has('draft')
      scene.overrideMaterial=new T.MeshStandardMaterial({color:raw?0x454d5a:0xd5d4d2,side:T.DoubleSide,wireframe:raw})
      scene.traverse(o=>{if(o.isSprite||o.renderOrder===-10||o.material?.transparent)o.visible=false})
    }
    this.resize()
  }
  changeCars(run){
    const old=this.drawCars.group
    this.scene.remove(old)
    const resources=new Set()
    old.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material)})
    for(const a of resources)a.dispose()
    this.drawCars=classics(this.scene,material(this.texture,'auto'),run,this.ao,this.finish)
    this.yaw=null
  }
  resize(){
    const {r,camera,low}=this
    const w=Math.max(4,innerWidth),h=Math.max(4,innerHeight)
    r.setPixelRatio(Math.min(devicePixelRatio,low?1.2:1.6,Math.sqrt((low?720000:2650000)/(w*h))))
    r.setSize(w,h,false);camera.aspect=w/h
    this.optics?.resize(r.domElement.width,r.domElement.height)
    this.road.rt.setSize(Math.floor(w*(low?.42:.61)),Math.floor(h*(low?.42:.61)))
  }
  draw(frame,run,replay,dt,back){
    const {r,camera:cam,scene,key,dir}=this
    const p=frame.cars[0],age=run.race||run.crash==null?-9:frame.t-run.crash
    this.clock.value=frame.t;this.road.update?.(run.soil,frame.t)
    if(!this.clay)this.tracks?.(frame,run)
    this.drawCars(frame,run.cars);if(!this.clay)this.fx(frame,run)
    let angle=p.flipped?(this.yaw??run.road.at(p.s).a):p.a
    const follow=run.race&&!this.shot&&!replay&&!back&&!this.mode
    if(follow&&!p.flipped){
      // Blend the heading with the direction of travel through a slide.
      const u=p.vx*Math.sin(p.a)-p.vz*Math.cos(p.a)
      const v=p.vx*Math.cos(p.a)+p.vz*Math.sin(p.a)
      angle+=Math.atan2(v,Math.max(2,u))*cap((u-1.7)/5)*.34
    }
    if(age>=0){
      const lock=run.tape.find(f=>f.t>=run.crash)?.cars[0]
      if(lock)angle=lock.a
    }
    if(this.yaw==null||frame.t<.015||replay!==this.lastReplay||back!==this.lastBack){
      this.yaw=angle;this.wide=0;this.rise=0
    }
    this.lastBack=back;this.lastReplay=replay
    const turn=Math.atan2(Math.sin(angle-this.yaw),Math.cos(angle-this.yaw))
    const yawRate=follow?(p.type===3?6.3:8.7):8
    const step=turn*(1-Math.exp(-dt*yawRate))
    this.yaw+=follow?Math.max(-dt*3.3,Math.min(dt*3.3,step)):step
    const hit=cap((age+.025)*1.6),speed=cap(frame.speed/32),t=hit*hit*(3-2*hit)
    const narrow=cap((1.4-cam.aspect)*1.12)
    const yaw=this.yaw+(back?Math.PI:0)+(replay?run.race?-.69+.48*Math.sin(frame.t): -1.04+.24*age:.82*t)
    const radius=mix((run.race?7.06:6.38)+speed*1.31+2.21*narrow,12.9+3*narrow,t)+(replay?4:0)
    const height=mix((run.race?2.85:1.93)+speed*1.12+.55*narrow,7.65,t)+(replay?1.75:0)
    const ahead=(replay?0:1-t)*(back?1:4.25)
    const focus=V(p.x+ahead*Math.sin(yaw),.98+.19*speed,p.z-ahead*Math.cos(yaw))
    const eye=V(p.x-radius*Math.sin(yaw),height,p.z+radius*Math.cos(yaw))
    if(run.race){
      const {h,l}=run.hero.spec,tall=h-1.34,long=l-4.86
      const base=p.y,off=Math.min(1,p.air*1.65)
      const clearance=long*.79+tall*.94
      eye.x-=clearance*Math.sin(yaw);eye.z+=clearance*Math.cos(yaw)
      focus.y+=tall*.21
      focus.y+=base-.32*off
      eye.y=Math.max(height+.76*base+tall*1.11,elevation(eye.x,eye.z,run.dock)+1.35)
      if(p.flipped)focus.set(p.x,base+.26,p.z)
      if(follow){
        // Open the shot gradually when a rival closes on a flank. Retain
        // a clear view over the cab at low speed on the three-axle model.
        let near=0
        for(let i=1;i<frame.cars.length;i++){
          const o=frame.cars[i],dx=o.x-p.x,dz=o.z-p.z
          const lateral=Math.abs(dx*Math.cos(yaw)+dz*Math.sin(yaw))
          const ahead=dx*Math.sin(yaw)-dz*Math.cos(yaw)
          near=Math.max(near,cap((6.1-lateral)*.4)*cap((9.2-Math.abs(ahead))*.25)*cap(lateral*.53))
        }
        this.wide=frame.t<.015?near:mix(this.wide||0,near,1-Math.exp(-dt*(near>this.wide?5:2.6)))
        const clear=.47*this.wide
        eye.x-=clear*Math.sin(yaw);eye.z+=clear*Math.cos(yaw)
        eye.y+=.21*this.wide+.187*tall
      }else this.wide=0
      if(this.shot==='beauty'||this.shot==='face'||this.shot==='side'){
        const a=p.a+(this.shot==='face'?-2.36:this.shot==='beauty'?.745:1.52)
        eye.set(p.x-(5.98+long+1.05*tall)*Math.sin(a),base+1.39+.61*tall,p.z+(5.98+long+1.05*tall)*Math.cos(a))
        focus.set(p.x,base+.81+.43*tall,p.z)
      }
      if(this.mode===1&&!back&&!replay){
        const a=yaw+.44
        eye.set(p.x-(6.4+long)*Math.sin(a),base+1.42+.84*tall,p.z+(6.4+long)*Math.cos(a))
        eye.y=Math.max(eye.y,elevation(eye.x,eye.z,run.dock)+.76)
        focus.set(p.x+1.1*Math.sin(yaw),base+.92+.425*tall,p.z-1.1*Math.cos(yaw))
      }
      if(this.mode===2&&!back&&!replay){
        const a=yaw+2.62
        eye.set(p.x-(6.21+long)*Math.sin(a),base+1.25+.75*tall,p.z+(6.21+long)*Math.cos(a))
        eye.y=Math.max(eye.y,elevation(eye.x,eye.z,run.dock)+.64)
        focus.set(p.x,base+.8+.465*tall,p.z)
      }
      if(this.shot==='jump'||this.shot==='cross'||(run.rush&&replay&&frame.t<6.82)){
        const q=at(this.shot==='jump'?42:55,-9.4)
        const lift=replay?4.5*cap((36-p.s)/18)**2+1.52*cap((p.s-57)/9):0
        eye.set(q.x,1.55+lift,q.z);focus.set(p.x,base+.48,p.z)
      }
      // A passing car may occupy the low front/rear inspection camera.
      // Lift over the roof early and ease back once the sightline clears.
      if(!this.shot&&!replay){
        let over=0
        const dx=eye.x-p.x,dz=eye.z-p.z
        for(const car of frame.cars.slice(1)){
          const k=cap(((car.x-p.x)*dx+(car.z-p.z)*dz)/(dx*dx+dz*dz))
          if(k<.14)continue
          const clearance=Math.hypot(car.x-p.x-k*dx,car.z-p.z-k*dz)
          const reach=this.mode||back?1:cap((car.y+run.cars[frame.cars.indexOf(car)].spec.h+.55-mix(p.y+.76,eye.y,k))*.95)
          over=Math.max(over,cap((4.1-clearance)*.61)*cap(k*3.4)*reach)
        }
        const prev=this.rise||0
        this.rise=mix(prev,over,1-Math.exp(-dt*(over>prev?19:4.2)))
        eye.y+=3.56*this.rise
      }else this.rise=0
    }
    if(t>0){
      const others=frame.cars.slice(1,46).filter(o=>o.active&&Math.hypot(o.x-p.x,o.z-p.z)<16)
      const anchor=others.reduce((v,o)=>v.add(V(o.x,0,o.z)),V()).multiplyScalar(1/(others.length||1))
      anchor.y=1
      if(others.length)focus.lerp(anchor,t*.46)
    }
    if(run.race){
      cam.up.set(0,1,0)
      if(!this.shot&&!replay){
        const {roll,heave,lateral,kick}=cabinMotion(frame,run)
        const lean=roll+.011*frame.steer*speed
        eye.y+=heave
        eye.x+=lateral*Math.cos(yaw)-kick*Math.sin(yaw)
        eye.z+=lateral*Math.sin(yaw)+kick*Math.cos(yaw)
        cam.up.set(lean*Math.cos(yaw),1,lean*Math.sin(yaw))
      }
    }else{
      const h=run.hits.findLast(h=>h.t<=frame.t&&h.direct)
      const j=h?.energy*Math.exp((h?.t-frame.t)*6)||0
      eye.y+=.177*j*Math.sin(frame.t*73)
      cam.up.set(.081*j*Math.sin(frame.t*58)+.019*frame.steer*speed,1,0)
    }
    // Lift the eye over any rail behind a reversing or sideways car.
    if(!this.shot&&!run.race){
      const clearance=(x,z)=>Math.min(88-Math.abs(x),z+19,101-z,Math.hypot(Math.min(0,Math.abs(x)-32),Math.min(z-34,0))-20)
      const over=cap((1.2-clearance(eye.x,eye.z))/4)
      eye.y+=over*4.3
      focus.lerp(V(p.x,.63,p.z),over*.85)
      eye.x=Math.min(84,Math.max(-84,eye.x))
    }
    if(this.shot==='yard'){
      const q=run.road.at(56,-10)
      eye.set(q.x,6.12,q.z);focus.set(p.x,p.y+.9,p.z)
    }
    if(this.shot==='rut'){
      const q=at(266,3.3),next=at(281)
      eye.set(q.x,elevation(q.x,q.z)+.49,q.z);focus.set(next.x,.86,next.z)
    }
    if(this.shot==='grid'){eye.set(-36,4.2,72);focus.set(-25,1.15,64)}
    if(this.shot==='bend'){eye.set(0,98,79);focus.set(0,.95,32)}
    if(this.shot==='reverse'){eye.set(6,3.7,65);focus.set(0,1,80)}
    if(this.shot==='gate'){eye.set(-4,2.4,72.8);focus.set(0,.72,78)}
    if(this.shot==='survey'){eye.set(58,83,131);focus.set(0,0,29)}
    cam.position.copy(eye);cam.lookAt(focus)
    cam.fov=mix(51+speed*4,51,t)+narrow*12+(follow?1.86*this.wide:0);cam.updateProjectionMatrix()
    key.target.position.set(p.x,0,p.z-14);key.position.copy(key.target.position).addScaledVector(dir,165)
    if(!this.clay){this.finish.capture(r,scene,this.road,this.drawCars,p);r.shadowMap.autoUpdate=true;this.road.reflect(r,cam,p);r.shadowMap.autoUpdate=false}
    if(this.optics&&!this.clay)this.optics.draw(r,scene,cam)
    else r.render(scene,cam)
  }
  dispose(){
    this.optics?.dispose()
    const all=new Set()
    this.scene.traverse(o=>{if(o.geometry)all.add(o.geometry);if(o.material)all.add(o.material);if(o.material?.map)all.add(o.material.map);if(o.isInstancedMesh)all.add(o)})
    for(const a of all)a.dispose()
    for(const x of [this.key.shadow,this.texture,this.scene.environment,this.ao,this.foam,this.finish.target,this.road.rt,this.scene.overrideMaterial])x?.dispose()
    this.r.dispose();this.r.forceContextLoss()
  }
}

