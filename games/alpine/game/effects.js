import * as T from './three.module.min.js'
import {terrain} from './src/course.js'
const {abs,max,min,atan2,sin,cos,PI,exp,floor}=Math
const mix=(a,b,t)=>a+(b-a)*t
const clamp=(x,lo=0,hi=1)=>max(lo,min(hi,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
// A cross section of displaced powder rolls up from each outside edge.
// Samples are retained in world space, so a reversal leaves the previous
// plume on its own arc. The pooled geometry never joins two separate turns.
function wake(scene,low){
  const rows=low?14:24,cols=low?5:7,vertices=2*rows*cols
  const geo=new T.BufferGeometry(),faces=[]
  const xyz=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage)
  const tint=new T.BufferAttribute(new Float32Array(vertices*4),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',xyz);geo.setAttribute('color',tint)
  for(let i=0;i<rows-1;i++)for(let j=0;j<2;j++)for(let k=0;k<cols-1;k++){
    const a=(i*2+j)*cols+k,b=a+2*cols
    faces.push(a,b,a+1,b,b+1,a+1)
  }
  geo.setIndex(faces)
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false})
  mat.forceSinglePass=true
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 plume;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n plume=position;')
    shader.fragmentShader='varying vec3 plume;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float approach=smoothstep(1.86,3.9,1./gl_FragCoord.w);
      float whorl=.71+.17*sin(plume.x*17.+plume.z*11.)+.16*cos(plume.y*29.+plume.z*7.+plume.x*18.);
      diffuseColor.a*=approach*whorl;
      #include <opaque_fragment>`)
  }
  const mesh=new T.Mesh(geo,mat)
  mesh.name='Snow · powder curl';mesh.frustumCulled=false;scene.add(mesh)
  const samples=Array.from({length:rows},()=>[{},{}])
  let count=0,head=0,time=0,previous=-1
  return (dt,contacts,slope,speed,edge,pressure,impact,touch)=>{
    time+=dt
    if(touch){
      if(time-previous>.13)count=0
      if(time-previous>=(low?.023:.013)){
        head=(head+1)%rows;count=min(count+1,rows);previous=time
      }
      for(let j=0;j<2;j++){
        const dot=samples[head][j],v=contacts[j],sign=j?1:-1,q=-v.z
        dot.x=v.x;dot.y=terrain(v.x,q);dot.d=q;dot.t=time
        dot.v=speed*.38;dot.pitch=slope[j];dot.turn=sign
        dot.energy=clamp(.06+pressure*(.58-.44*sign*edge)+impact*1.47,0,1.74)
        dot.fracture=.91+.11*sin(q*3.7)+.07*cos(q*8.3)
      }
    }
    if(time-previous>.38)count=0
    mesh.visible=count>1
    if(!mesh.visible)return
    for(let i=0;i<count;i++)for(let j=0;j<2;j++){
      const dot=samples[(head+rows-i)%rows][j],age=time-dot.t
      const f=clamp(age/.35),e=dot.energy,dx=(.42+e*6.8)*age
      const z=dot.d+dot.v*age,y=dot.y+dot.pitch*dot.v*age
      const alpha=clamp(e*1.15)*clamp(1-f*f)*clamp((count-i-1)*.5)
      const wave=(.06+e*(.18+1.04*sin(PI*f)))*dot.fracture
      for(let k=0;k<cols;k++){
        const u=k/(cols-1),id=(i*2+j)*cols+k
        const side=dot.turn*(.016+dx*(.31+u)+u*.093)
        const rise=sin(u*2.33)*wave*(1-.45*f)
        xyz.setXYZ(id,dot.x+side,y+rise-.019-f*f*.27,-z)
        const light=.36+.47*sin(PI*u)+.12*dot.fracture
        tint.setXYZW(id,light*.96,light*.91+.096,.83+light*.17,alpha*(1-smooth(u))*.56*(.22+.78*smooth(u*4)))
      }
    }
    geo.setDrawRange(0,(count-1)*2*(cols-1)*6)
    xyz.needsUpdate=tint.needsUpdate=true
  }
}

// Each particle retains its own take-off velocity in world space. Two pairs
// of dark and bright ribbons follow the same snow contact points as the skis.
export function spray(scene,rand,low,pixelScale){
  const curl=wake(scene,low)
  const count=low?220:590,particles=Array.from({length:count},()=>({age:1}))
  let cursor=0,budget=0,previous=null,slot=0
  const geometry=new T.BufferGeometry()
  const coords=new T.BufferAttribute(new Float32Array(count*3),3),size=new T.BufferAttribute(new Float32Array(count*2),2)
  coords.setUsage(T.DynamicDrawUsage);size.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',coords);geometry.setAttribute('params',size)
  const points=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{pixelScale},
    vertexShader:`attribute vec2 params; uniform float pixelScale; varying float a;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
      gl_PointSize=pixelScale*min(153.,params.x/max(.4,-p.z));
      a=params.y*smoothstep(.89,2.31,-p.z);}`,
    fragmentShader:`varying float a;void main(){
      vec2 q=(gl_PointCoord-.5)*2.;
      // A wind-sheared fan of snow dust with a soft broken edge.
      q.y+=.23*q.x;
      q.x*=.84+.12*q.y;
      float t=dot(q,q);
      if(t>1.)discard;
      float snow=clamp(a*1.6,0.,1.);
      vec3 light=mix(vec3(.73,.835,.99),vec3(1.,.972,.898),clamp(.58-.5*q.y-.23*q.x,0.,1.));
      gl_FragColor=vec4(light,a*pow(1.-t,mix(2.1,.83,snow)));}`
  }))
  points.frustumCulled=false;scene.add(points)
  // A narrow cobalt trough and its raised sunward lip share one draw call.
  // Distances follow the actual articulated tail contact on each side.
  const buffer=new T.BufferGeometry(),samples=low?91:194,per=24
  const v=new T.BufferAttribute(new Float32Array(samples*per*3),3).setUsage(T.DynamicDrawUsage)
  const ink=new T.BufferAttribute(new Float32Array(samples*per*4),4).setUsage(T.DynamicDrawUsage)
  const shade=new T.Color(0x536e93),crest=new T.Color(0xfafcff)
  for(let i=0;i<v.count;i++){
    const color=i%12<6?shade:crest
    ink.setXYZW(i,color.r,color.g,color.b,0)
  }
  buffer.setAttribute('position',v);buffer.setAttribute('color',ink);buffer.setDrawRange(0,0)
  const lines=new T.Mesh(buffer,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  lines.frustumCulled=false;scene.add(lines)
  let written=0
  const contacts=[new T.Vector3(),new T.Vector3()]
  const slopeAt=[0,0]
  const samplesAt=[new Float32Array(20),new Float32Array(20)]
  let frame=0
  const advance=(dt,skier,edge,impact,air,speed,transfer)=>{
    const leaving=air&&previous!==null
    const pressure=abs(edge)+.19*abs(transfer)
    if(!air||leaving){
      if(!leaving)skier.contacts(contacts,edge)
      if(leaving)impact=.88
      if(leaving||impact>.99)budget+=low?23:61
      const pair=samplesAt[frame++%2]
      for(let j=0;j<2;j++){
        const a=contacts[j],q=-a.z
        slopeAt[j]=clamp((terrain(a.x,q+.34)-terrain(a.x,q-.34))/.68,-1,.72)
        const side=j?1:-1,load=clamp(pressure*(.69-.41*side*edge)+impact*.58)
        const crust=.94+.09*sin(8.7*q+j)+.06*sin(17.2*q-j)
        pair[18+j]=(.24+.42*load)*crust
        const cut=(.024+.037*load)*crust
        for(let k=0;k<3;k++){
          const x=a.x+side*(k===0?-cut:k===1?cut:cut+.011+.028*load)
          const off=j*9+k*3
          pair[off]=x;pair[off+1]=terrain(x,q)+.018;pair[off+2]=-q
        }
      }
      if(previous&&Math.abs(previous[2]-pair[2])>4)previous=null
      if(previous){
        for(const base of [0,9])for(const k of [base,base+3]){
          const push=(p,i)=>{
            ink.setW(slot,p[base===0?18:19]*(k===base?1:.78))
            v.setXYZ(slot++,p[i],p[i+1],p[i+2])
          }
          push(previous,k);push(previous,k+3);push(pair,k)
          push(pair,k);push(previous,k+3);push(pair,k+3)
        }
        written=min(v.count,written+per)
        buffer.setDrawRange(0,written);slot%=v.count;v.needsUpdate=ink.needsUpdate=true
      }
      previous=leaving?null:pair
      budget+=dt*(low?.47:1)*(126+641*pressure+impact*1600)
      while(budget>=1){
        budget--
        const side=abs(edge)>.2&&rand()<.79?-Math.sign(edge):rand()<.5?-1:1
        const ski=contacts[side<0?0:1],a=ski.x+side*rand()*.083,d=-ski.z-rand()*.22
        const small=rand()<.71,energy=.18+pressure+impact*1.23
        const p=particles[cursor++%count]
        const momentum=speed*(.28+rand()*.41)
        // Carry the downhill component of the ski's velocity into the spray.
        const slope=slopeAt[side<0?0:1]
        Object.assign(p,{x:a,y:pair[(side<0?0:9)+4]+.041+slope*(d+ski.z),d,age:0,ttl:.21+rand()*.38,
          vx:side*(.83+rand()*5.86*energy),vy:.56+rand()*4.34*energy+momentum*slope,vz:momentum,
          r:small?8+rand()*32:153+rand()*261,opacity:small?.86:.30})
      }
    }else previous=null
    curl(dt,contacts,slopeAt,speed,edge,pressure,impact,!air||leaving)
    particles.forEach((p,i)=>{
      if(p.age>=1)return
      p.age=min(1,p.age+dt/p.ttl)
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy-=9.81*dt;p.d+=dt*p.vz
      coords.setXYZ(i,p.x,p.y,-p.d)
      size.setXY(i,p.r*(.55+1.45*p.age),p.opacity*(1-p.age))
    })
    size.needsUpdate=coords.needsUpdate=true
  }
  advance.clear=()=>{
    previous=null;written=slot=frame=cursor=budget=0;buffer.setDrawRange(0,0)
    for(const p of particles)p.age=1
    size.array.fill(0);size.needsUpdate=true
    curl(.51,contacts,slopeAt,0,0,0,0,false)
  }
  return advance
}
export function lens(renderer,low){
  if(low)return null
  const target=new T.WebGLRenderTarget(1280,720,{samples:2})
  target.texture.colorSpace=T.SRGBColorSpace
  const screen=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const mat=new T.ShaderMaterial({
    uniforms:{frame:{value:target.texture},amount:{value:.02}},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D frame;uniform float amount;varying vec2 vUv;
      void main(){
        vec2 ray=vUv-vec2(.5,.535);
        float ring=smoothstep(.24,.68,length(ray*vec2(1.16,.9)));
        vec2 delta=ray*amount*ring;
        float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
        vec3 rgb=texture2D(frame,vUv).rgb*.24;
        for(int i=0;i<8;i++)rgb+=texture2D(frame,vUv-delta*(float(i)+phase)*.125).rgb*.095;
        float l=dot(rgb,vec3(.21,.72,.07));
        rgb=mix(vec3(l),rgb,1.093);
        rgb=rgb*(1.023-ring*.145)-.006;
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  screen.add(quad)
  return {
    resize(w,h){target.setSize(w,h)},
    render(scene,camera,amount){
      mat.uniforms.amount.value=amount
      renderer.setRenderTarget(target);renderer.render(scene,camera)
      renderer.setRenderTarget(null);renderer.render(screen,cam)
    },
    dispose(){target.dispose();mat.dispose();quad.geometry.dispose()}
  }
}
