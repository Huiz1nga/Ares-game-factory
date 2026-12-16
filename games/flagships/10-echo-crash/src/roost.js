import * as T from 'three'
import {rng} from './config.js'
// History-based tire tracks, grit and spray. Re-entering replay reveals only past contacts.
export function roost(scene,foam,low){
 const stride=low?6:4
 const tracks=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
   new T.MeshBasicMaterial({color:0x301e12,transparent:true,opacity:.45,depthWrite:false}),2048)
 const chunks=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial({roughness:.53}),1100)
 const count=480,geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(3*count),3)
 const tone=new T.BufferAttribute(new Float32Array(4*count),4)
 geo.setAttribute('position',pos);geo.setAttribute('tint',tone)
 const mist=new T.Points(geo,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{fuzz:{value:foam}},
   vertexShader:`attribute vec4 tint;varying vec4 cloud;
    void main(){cloud=tint;vec4 q=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*q;gl_PointSize=clamp(${low?390:830}.*tint.w/max(.1,-q.z),1.,186.);
    }`,
   fragmentShader:`varying vec4 cloud; uniform sampler2D fuzz;void main(){
     gl_FragColor=vec4(cloud.rgb,texture2D(fuzz,gl_PointCoord).a*.285*(1.-smoothstep(.9,2.18,cloud.a)));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}))
 for(const mesh of [tracks,chunks,mist]){scene.add(mesh);mesh.frustumCulled=false}
 const dummy=new T.Object3D(),col=new T.Color()
 return (frame,run)=>{
  let u=0,v=0,w=0
  const tape=run.tape
  for(let i=tape.length-1;i>=stride;i--){
   const f=tape[i],age=frame.t-f.t,tick=Math.round(f.t*60)
   if(age<0||tick%stride)continue
   if(age>6.4)break
   const rand=rng(tick*397+429)
   for(let j=0;j<8;j++){
    const p=f.cars[j],q=tape[i-stride].cars[j]
    if(!p.contact||Math.abs(p.s-q.s)>3||Math.hypot(p.x-q.x,p.z-q.z)<.025)continue
    for(const side of [-1,1]){
     const [track,axle]=run.cars[j].spec.hubs.at(-1)
     const x=p.x+Math.cos(p.a)*side*track-Math.sin(p.a)*axle,z=p.z+Math.sin(p.a)*side*track+Math.cos(p.a)*axle
     const dx=q.x+Math.cos(q.a)*side*track-Math.sin(q.a)*axle-x,dz=q.z+Math.sin(q.a)*side*track+Math.cos(q.a)*axle-z
     const len=Math.hypot(dx,dz)
     if(len>3.4)continue
     if(p.surface===0&&Math.abs(p.ground)<.035&&u<2048){
       dummy.rotation.set(0,Math.atan2(dx,dz),0)
       dummy.position.set(x+dx*.5,.016,z+dz*.5);dummy.scale.set(.201,1,len+.012)
       dummy.updateMatrix();tracks.setMatrixAt(u++,dummy.matrix)
     }
     if(age>.84)continue
     const water=p.surface===2,power=p.spray
     const tx=Math.cos(p.a)*side,tz=Math.sin(p.a)*side
     if(w<count&&power>.05){
       pos.setXYZ(w,x+age*(tx+rand()-.5),p.ground+.134+age*(.52+power*.66),z+age*(tz+rand()-.5))
       tone.setXYZW(w++,water?.62:.24,water?.58:.151,water?.49:.07,.23+.62*power+age*1.8)
     }
     if(low&&j>4)continue
     for(let b=0;b<2+4*power&&v<1100;b++){
       const out=(.63+rand()*3)*power,back=.11+rand()*2.1,vy=(1.2+rand()*4.5)*power
       const y=.102+age*(vy-age*5.4),r=(.006+rand()*.023)*(.49+power)*(water?.326:1)
       if(y<0)continue
       dummy.position.set(x+age*(tx*out+dx*back),y+p.ground,z+age*(tz*out+dz*back))
       dummy.rotation.set(age*7+tx,tick+age*10,side*3);dummy.scale.set(r,r*(1.1+power),.62*r)
       dummy.updateMatrix();chunks.setMatrixAt(v,dummy.matrix)
       chunks.setColorAt(v++,col.set(water?0xe6ddce:p.surface===3?0x897661:b%2?0x48250f:0x735038))
     }
    }
   }
  }
  tracks.count=u;chunks.count=v;geo.setDrawRange(0,w)
  tracks.instanceMatrix.needsUpdate=chunks.instanceMatrix.needsUpdate=pos.needsUpdate=tone.needsUpdate=true
  if(chunks.instanceColor)chunks.instanceColor.needsUpdate=true
 }
}

