import * as T from './three.module.min.js'
import {launchPads} from './takeoff.js'
import {terrain,centre,pilotY,TAKE,LAND,gap,fade,clamp,baseY,splits} from './src/course.js'
const {PI,sin,cos,abs,max,min,floor}=Math
const basic=(color,props)=>new T.MeshBasicMaterial({color,...props})
export function print(w,h,draw){
 const c=document.createElement('canvas'); c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 return texture
}
function shape(ctx,x,y,w,h,flip=1){
 ctx.beginPath()
 for(const [i,j] of [[0,.18],[.5,0],[1,.18],[1,.5],[.5,.33],[0,.5]])ctx.lineTo(x+i*w,y+flip*j*h)
 ctx.fill()
}
const colors=['#ff552b','#0b7099','#d9ff37','#148277']
const inks=['#fff8e9','#fffce9','#122132','#fff8e9']
function pennant(k){
 const tex=print(192,640,(g,w,h)=>{
  g.fillStyle=colors[k];g.fillRect(0,0,w,h);g.fillStyle=inks[k]
  for(let i=0;i<3;i++)shape(g,17,31+60*i,158,92)
  g.fillRect(0,584,w,10);g.fillRect(0,602,w,3)
  g.save();g.translate(139,560);g.rotate(-PI/2);g.font='italic 1000 92px Arial';g.fillText(['ALPINE','ALPINE','RUSH','FLOW'][k],0,0,324);g.restore()
 })
 const mat=new T.MeshLambertMaterial({color:0xffffff,map:tex,side:T.DoubleSide,emissive:0x797979,emissiveMap:tex,toneMapped:false})
 mat.forceSinglePass=true;return mat
}
function label(text,{bg='#111e32',fg='#e9ff3c'}={}){
 return basic(0xffffff,{map:print(1024,138,(g,w,h)=>{
   g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg
   g.save();g.translate(6,0);g.transform(1,0,-.22,1,0,0)
   for(const x of [38,870])for(let i=0;i<3;i++)g.fillRect(x+32*i,12,22,114)
   g.restore();g.textAlign='center';g.font='italic 1000 100px Arial,Microsoft Yahei'
   g.fillText(text,w/2,105,682)
  }),side:T.DoubleSide,toneMapped:false})
}
import {relayWorld} from './relay-world.js'
export function patterns(scene,low){
 const mast=new T.CylinderGeometry(.038,.053,3.58,7)
 const boot=new T.CylinderGeometry(.14,.16,1.32,8)
 const cloths=[-1,1].map(()=>new T.PlaneGeometry(.96,2.85,low?3:5,low?7:12))
 const poles=new T.MeshLambertMaterial({color:0x26364b})
 const base=colors.map(c=>new T.MeshLambertMaterial({color:c})),cloth=colors.map((c,i)=>pennant(i))
 // Keep the rider visible in the few frames where a post enters the chase camera.
 const localDistance={value:0}
 for(const m of [poles,...base,...cloth]){
   m.transparent=true;m.depthWrite=false;m.forceSinglePass=true
   m.customProgramCacheKey=()=>cloth.includes(m)?'relay-banner':'relay-post'
   m.onBeforeCompile=shader=>{
     shader.uniforms.riderD=localDistance
     shader.vertexShader='varying float postD;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
       postD=-(modelMatrix*vec4(position,1.)).z;`)
     shader.fragmentShader='varying float postD;uniform float riderD;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       // Thin posts remain readable at the crossing. Cloth fades out a metre sooner.
       diffuseColor.a*=smoothstep(${cloth.includes(m)?'-.17,1.77':'-.84,.38'},postD-riderD);
       #include <opaque_fragment>`)
   }
 }
 const geo=new T.BoxGeometry(),wingMat=label('WINGSUIT',{bg:'#e8ff3a',fg:'#141f2e'}),finishMat=label('FINISH')
 const stem=new T.CylinderGeometry(.045,.052,1.57,6)
 const foam=basic('#ebff3e'),frost=basic(0xa9f6ff),orange=basic(0xff4f2b),dark=basic(0x16293e)
 const club=basic(0xfefbe1)
 const mesh=(g,m,parent=scene)=>{const o=new T.Mesh(g,m);parent.add(o);return o}
 const box=(parent,m,x,y,z,w,h,d)=>{const b=mesh(geo,m,parent);b.position.set(x,y,z);b.scale.set(w,h,d);b.castShadow=true;return b}
 const mark=(group,text,x,y,z,w,h)=>{const b=mesh(new T.PlaneGeometry(w,h),text,group);b.position.set(x,y,z);return b}
 function arch(finish){
   const root=new T.Group(),a=finish?10.9:11.35,h=finish?7.4:6.5;scene.add(root)
   for(const b of [-1,1]){
     box(root,dark,b*a,h*.4,0,1.08,h*1.59,1.58).rotation.z=-b*.061
     box(root,finish?foam:orange,b*(a-.17),2.26,.89,.85,6.3,.035).rotation.z=-b*.061
     box(root,club,b*(a+.16),5.94,.892,.88,.17,.04).rotation.z=-b*.061
     box(root,orange,b*(a-.71),h-.38,0,.19,2.93,.67).rotation.z=-b*.78
     for(const k of [0,1,2])box(root,club,b*(a-1.67-k*.39),h+1.22,.27,.29,.18,.32)
   }
   box(root,dark,0,h,0,a*2+2.28,2.35,1.92)
   box(root,finish?foam:orange,0,h-1.15,.95,a*2+2.38,.155,.17)
   mark(root,finish?finishMat:wingMat,0,h,1.0,a*2+.6,2.2)
   if(finish){
     const tex=print(256,48,(g,w,h)=>{for(let i=0;i<16;i++)for(let j=0;j<3;j++){g.fillStyle=(i+j)%2?'#eefdfe':'#101f2a';g.fillRect(i*16,j*16,16,16)}})
     const strip=mesh(new T.PlaneGeometry(21,2.7,42,6),basic(0xffffff,{map:tex,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}),root)
     strip.userData.endD=-1
     root.userData.stripe=strip
   }
   return root
 }
 const end=arch(true),gateway=arch(false),pads=launchPads(scene,low)
 const frameGeo=new T.TorusGeometry(1,.052,low?8:12,low?60:84)
 const coronaGeo=new T.RingGeometry(.908,1.177,low?60:84)
 const rings=Array.from({length:7},(_,idx)=>{
  const root=new T.Group();scene.add(root)
  const clock={value:0},energy={value:0},last={value:0}
  const pipe=mesh(frameGeo,new T.ShaderMaterial({
   uniforms:{clock,energy,last},
   vertexShader:`varying vec2 v;
    void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform float energy;uniform float clock;uniform float last;
   void main(){
    float ax=6.2831853*v.x;
    float edge=sin(6.2831853*v.y);
    float side=cos(6.2831853*v.y);
    float cell=fract(36.*v.x+.5);
    float gap=smoothstep(.035,.088,cell)*(1.-smoothstep(.917,.983,cell));
    float slot=step(.53,abs(cos(3.*ax)));
    float lock=smoothstep(.79,.85,sin(ax*3.+.81));
    vec3 led=mix(vec3(.67,.85,1.),vec3(.89,1.16,.035),energy);
    led=mix(led,vec3(.31,1.,.919),last);
    led=mix(led,vec3(1.,.186,.023),lock*(1.-last)*.97);
    float pulse=pow(.5+.5*sin(ax*2.-clock*3.7),6.);
    vec3 metal=mix(vec3(.009,.026,.053),vec3(.076,.179,.246),edge*.8+.16);
    float detail=1.-smoothstep(32.,83.,1./gl_FragCoord.w);
    vec3 color=mix(metal,led*(.873+.46*pulse),smoothstep(.46,.69,edge)*mix(1.,.29+.71*gap,detail));
    color+=pow(max(0.,sin(6.28318*v.y-.53)),92.)*.18;
    color+=led*step(.84,side)*.36*slot;
    color+=vec3(.319,.44,.6)*(.15+.18*cos(ax))*step(.43,side);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`}),root)
  const flare=mesh(coronaGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{energy,last},
    vertexShader:`varying vec2 point;void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 point;uniform float energy;uniform float last;
    void main(){
     float d=length(point);
     float bloom=.226*exp(-abs(d-1.)*29.);
     gl_FragColor=vec4(mix(vec3(.76,.961,.19),vec3(.36,1.,.86),last),bloom*(.35+.65*energy));
    }`}),root)
  flare.position.z=.057
  return (g,t,d,finish=false)=>{
   root.visible=!!g&&g.d>d-2.05&&g.d<d+305;if(!root.visible)return
   root.position.set(centre(g.d)+g.x,g.y,-g.d)
   root.scale.setScalar(g.width*.5)
   clock.value=t+idx*.37;energy.value=1-fade(g.d-d,50,107)
   last.value=finish?1:0;flare.visible=energy.value>.051
  }
 })
 let slender=false
 const pair=()=>[-1,1].map(sign=>{
   const group=new T.Group();scene.add(group)
   const bar=mesh(mast,poles,group),pad=mesh(boot,base[1],group),banner=mesh(cloths[sign<0?0:1],cloth[0],group)
   bar.position.y=1.65;pad.position.y=.45;bar.castShadow=true
   banner.position.set(sign*.48,2.11,0);banner.castShadow=!low
   return (g,t,pos,hard)=>{
    group.visible=!!g
    if(!g)return
    const w=g.width*(hard?.407:.5)
    const k=g.two?hard?2:3:g.i%3===1?1:0
    const x=centre(g.d)+pos+sign*w
    group.position.set(x,terrain(x,g.d),-g.d);group.rotation.set(0,.145*sin(t*2.81+g.i)+.21*sign,-sign*.027)
    // Unranked runs use slalom wands. Preserve the exact scoring width.
    banner.visible=!slender
    bar.visible=!slender
    pad.scale.set(slender?.312:1,slender?1.26:1,slender?.312:1)
    pad.position.y=slender?.72:.45
    banner.material=cloth[k];pad.material=base[k]
   }
 })
 const flags=Array.from({length:10},pair)
 const marks=[-1,1].map((sg)=>{
  const m=new T.InstancedMesh(stem,orange,25);m.frustumCulled=false;m.castShadow=false;scene.add(m)
  const bar=new T.Object3D()
  return d=>{let n=0;for(let i=0;i<25;i++){
    const q=(floor(d/8)-2+i)*8
    if(q>TAKE-3&&q<LAND+8)continue
    const x=centre(q)+sg*11.89
    bar.position.set(x,terrain(x,q)+.57,-q);bar.rotation.z=-sg*.126;bar.updateMatrix();m.setMatrixAt(n++,bar.matrix)
   }m.count=n;m.instanceMatrix.needsUpdate=true}
 })
 const tips=Array.from({length:2},(_,i)=>{
   const db=label(i?'100 M':'50 M')
   const group=new T.Group();scene.add(group)
   box(group,dark,0,1.21,0,.13,2.98,.16)
   mark(group,db,0,2.67,0,4.4,1.15)
   return group
 })
 const turn=label('AIR  //  50 M'),billboard=new T.Group();scene.add(billboard)
 box(billboard,dark,0,1.18,0,.13,3.5,.19)
 mark(billboard,turn,0,2.67,0,5.6,1.15)
 const x=centre(TAKE-50)-10
 billboard.position.set(x,terrain(x,TAKE-50),-TAKE+50)
 const forkBoards=splits.map(({d,s},i)=>[-1,1].map(k=>{
   const hi=k===s,root=new T.Group();scene.add(root)
   const text=i?hi?'HIGH  +':'LOW':hi?'FAST  +':'FLOW'
   const tag=label(text,{bg:hi?'#e6ff3b':'#086b85',fg:hi?'#132338':'#f3fff8'})
   const q=d-16,x=centre(q)+k*10.64
   box(root,dark,0,1.45,0,.13,3.51,.14)
   mark(root,tag,0,2.62,0,4.98,1.12)
   root.position.set(x,terrain(x,q),-q);root.rotation.y=-k*.232;return root
 }))
 function wind(t){
   for(let j=0;j<2;j++){
    const v=cloths[j].attributes.position
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),y=v.getY(i),a=.5+(j?1:-1)*x/.96
      v.setZ(i,a*(.147*sin(t*5.1-a*5+y*1.42)+.044*cos(t*10-a*6+y*5)+.13))
    }
    v.needsUpdate=true
   }
 }
 let relay=null
 function update(s,t){
   const d=s.d,c=s.c
   slender=!!s.free&&!s.raceFlags
   localDistance.value=d;pads.update(s)
   if(s.team&&!relay)relay=relayWorld(scene,low,print)
   relay?.update(s,t)
   wind(t)
   let f=0,r=0
   for(const g of c.gates){
    if(g.d<d-2.1||g.d>d+277)continue
    if(g.ring){rings[r++]?.(g,t,d);continue}
    if(g.two)flags[f++]?.forEach(fn=>fn(g,t,g.low,false))
    flags[f++]?.forEach(fn=>fn(g,t,g.x,g.two))
   }
   while(f<flags.length)flags[f++].forEach(fn=>fn(null))
   if(c.flyingEnd)rings[r++]?.({d:c.end,x:0,width:24,y:pilotY(c.end)-1.75},t,d,true)
   while(r<rings.length)rings[r++](null)
   for(const m of marks)m(d)
   for(const [i,boards] of forkBoards.entries())for(const b of boards)b.visible=splits[i].d-30< c.end&&abs(splits[i].d-d)<156
   for(const [i,o] of tips.entries()){
    const q=c.end-(i?100:50)
    o.visible=!c.flyingEnd&&q>d-1&&q<d+160
    if(o.visible){const x=centre(q)+9.57;o.position.set(x,terrain(x,q),-q);o.rotation.y=-.27}
   }
   end.visible=c.end-d<226
   if(end.visible){
     end.userData.stripe.visible=!c.flyingEnd
     const q=c.end,x=centre(q)
     end.position.set(x,c.flyingEnd?pilotY(q)+5.45:terrain(x,q),-q)
     end.scale.setScalar(c.flyingEnd?1.17:1)
     const stripe=end.userData.stripe
     if(!c.flyingEnd&&stripe.userData.endD!==q){
       const v=stripe.geometry.attributes.position
       for(let i=0;i<v.count;i++){
          const dx=(i%43)/42*21-10.5,dz=(Math.floor(i/43)/6-.5)*2.7
          v.setXYZ(i,dx,terrain(x+dx,q-dz)-end.position.y+.006,dz)
       }
       v.needsUpdate=true;stripe.geometry.computeBoundingSphere();stripe.userData.endD=q
     }
   }
   gateway.visible=c.end>TAKE&&d>TAKE-195&&d<TAKE+17&&c.start!==TAKE
   const cx=centre(TAKE);gateway.position.set(cx,terrain(cx,TAKE),-TAKE)
   billboard.visible=gateway.visible&&d<TAKE-49
 }
 return {update,dispose(){relay?.dispose();pads.dispose();for(const m of cloth.concat(base)){m.map?.dispose();m.dispose()}}}
}

