import {icefall} from './icefall.js'
import {frostMap,mountainSurface,glacierShader} from './geology.js'
import {width,rows,heights} from './alpine-massif.js'

import {datum,centre,terrain,narrows,lip,TAKE,smooth as blend} from './src/course.js'
const {sin,cos,abs,PI,max,min,floor}=Math
export const mobile=typeof matchMedia==='function'&&matchMedia('(pointer:coarse) and (max-width:1100px)').matches
export async function mountainImage(){
  const baked=new Image()
  baked.src=(mobile?'./alpine-crags-lite.jpg':'./alpine-crags.jpg')
  await baked.decode()
  return baked
}
export function world(T,scene,baked){
  const makeMap=(size,paint)=>{
    const c=document.createElement('canvas');c.width=c.height=size
    const g=c.getContext('2d');paint(g,size)
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
    return tex
  }
  let seed=51
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const noise=makeMap(256,(g,n)=>{
    const px=g.createImageData(n,n)
    for(let i=0;i<px.data.length;i+=4){
      const a=rnd()*256;px.data.set([a,a,a,255],i)
    }
    g.putImageData(px,0,0)
  })
  noise.colorSpace=T.NoColorSpace
  const sky=new T.Mesh(new T.SphereGeometry(3400,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{grain:{value:noise},dusk:{value:0}},
    vertexShader:`varying vec3 vRay;
      void main(){ vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`
      varying vec3 vRay;uniform sampler2D grain;uniform float dusk;
      float n(vec2 p){return texture2D(grain,p/256.,-8.).r;}
      void main(){
        vec3 d=normalize(vRay);
        vec3 sunDir=normalize(vec3(-.386,.164,-.908));
        float e=max(0.,d.y);
        float s=length(d-sunDir);
        float light=exp(-s*3.7);
        vec3 blue=mix(vec3(1.,.764,.623),vec3(.205,.505,.755),smoothstep(.025,.345,e));
        blue=mix(blue,vec3(.054,.224,.45),smoothstep(.34,.78,e));
        vec2 p=d.xz/max(.045,e)*vec2(1.7,4.9);
        float f=.47*n(p)+.23*n(p*2.3)+.16*n(p*4.5)+.09*n(p*9.)+.05*n(p*19.);
        float clouds=smoothstep(.51,.74,f)*smoothstep(.032,.13,e);
        blue=mix(blue,mix(vec3(1.,.79,.68),vec3(.93,.89,.88),smoothstep(.15,.34,e)),clouds*.94);
        blue=mix(blue,vec3(1.,.66,.31),light*.8)+vec3(1.,.81,.4)*(.17*light+.45*exp(-s*14.));
        blue+=vec3(1.,.88,.57)*(.014/max(.003,s)-.008);
        blue=mix(blue,vec3(1.,1.,.95),1.-smoothstep(.027,.029,s));
        float star=smoothstep(.997,1.,n(floor(d.xz*963.+d.y*130.)))*smoothstep(.1,.42,e);
        vec3 polar=mix(vec3(.92,.42,.34),vec3(.108,.255,.534),smoothstep(.0,.143,e));
        polar=mix(polar,vec3(.029,.041,.166),smoothstep(.128,.523,e))+.76*star+vec3(.28,.047,.01)*light;
        polar+=vec3(.07,.57,.5)*sin(3.14*clamp((e-.13-sin(d.x*9.)*.052)*3.15,0.,1.))*smoothstep(.16,.61,f)*.68;
        polar+=vec3(.28,.73,.9)*(.5*exp(-s*12.)+.48*(1.-smoothstep(.013,.016,s)));
        gl_FragColor=vec4(mix(blue,polar,dusk),1.);
      }`
  }))
  sky.renderOrder=-100
  scene.add(sky)
  // Same polar grid and UVs as EveningCirque.blend. Follow only part of the
  // descent so that mountain silhouettes shift behind the much faster treeline.
  const packed=Uint8Array.from(atob(heights),ch=>ch.charCodeAt(0))
  const y=new DataView(packed.buffer), pos=[],uv=[],indices=[]
  const step=mobile?2:1,span=(width-1)/step+1
  for(let j=0;j<rows;j+=step)for(let i=0;i<width;i+=step){
    const k=i+j*width,u=i/(width-1),v=j/(rows-1),a=u*4.8-2.4,r=65+2665*v
    pos.push(sin(a)*r,y.getInt16(2*k,true)/32,-cos(a)*r)
    uv.push((u*4096+.5)/4097,(v*1024+.5)/1025)
    const b=pos.length/3-1
    if(i&&j)indices.push(b-span-1,b-span,b,b-span-1,b,b-1)
  }
  const massif=new T.BufferGeometry()
  massif.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  massif.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  massif.setIndex(indices)
  const rockTex=new T.Texture(baked);rockTex.needsUpdate=true
  rockTex.colorSpace=T.SRGBColorSpace;rockTex.anisotropy=4
  const crags=new T.Mesh(massif,new T.MeshBasicMaterial({map:rockTex,fog:false,side:T.DoubleSide}))
  crags.scale.y=.976
  const mineral=frostMap(T,mobile)
  mountainSurface(crags.material,mineral,sky.material.uniforms.dusk,mobile)
  scene.add(crags)
  const shards=icefall(scene,mobile,mineral)
  const pisteMap=makeMap(1024,(g,n)=>{
    g.fillStyle='#eff6ff';g.fillRect(0,0,n,n)
    for(let i=0;i<4400;i++){
      const x=rnd()*n,y=rnd()*n
      g.fillStyle=i%2?'#9bb4da19':'#ffffff7a'
      g.beginPath();g.ellipse(x,y,rnd()*1.9,rnd()*13,.05,0,2*PI);g.fill()
    }
    for(let i=0;i<12;i++){
      const x=rnd()*n,p=rnd()*PI*2,r=40+rnd()*135
      for(const add of [-9,9])for(const diff of [0,2.8]){
        for(let wrap=-1;wrap<=1;wrap++){
          g.beginPath()
          for(let y=0;y<=n;y+=2)g.lineTo(x+n*wrap+add+diff+r*sin(y/n*2*PI+p),y)
          g.strokeStyle=diff?'#ffffffbd':'#82a1c841';g.lineWidth=diff?2:3;g.stroke()
        }
      }
    }
  })
  const snow=new T.MeshStandardMaterial({map:pisteMap,color:0xe3edff,roughnessMap:pisteMap,bumpMap:pisteMap,bumpScale:mobile?.008:.013,roughness:.93})
  snow.onBeforeCompile=shader=>{
    shader.uniforms.snowNoise={value:noise};shader.uniforms.erosion={value:mineral}
    shader.vertexShader='varying vec3 ws;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nws=position;')
    shader.fragmentShader='varying vec3 ws;uniform sampler2D snowNoise;uniform sampler2D erosion;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=ws.xz;
      vec3 ray=normalize(ws-cameraPosition);
      float flake=texture2D(snowNoise,p*.173,-.2).r;
      float dune=texture2D(snowNoise,p*.0029).r;
      float fine=texture2D(snowNoise,p*vec2(.04,.014)).r;
      float sheen=pow(max(0.,dot(ray.xz,normalize(vec2(-.46,-1.)))),14.);
      // The near corduroy follows the piste centre; suppress it before it
      // can alias on the horizon. Slant changes with wind-scoured deposits.
      float u=p.x-5.*sin(-p.y*.019)-8.*sin(-p.y*.0107)-2.35*sin(-p.y*.031)-10.6*sin(-p.y*.0046);
      float track=1.-smoothstep(7.7,12.5,abs(u));
      float nearField=1.-smoothstep(4.,15.,distance(ws,cameraPosition));
      float phase=(u+sin(p.y*.38)*.026+dune*.07)*45.;
      float rib=(.044*sin(phase)+.021*cos(phase*2.))*track*nearField;
      float lip=smoothstep(.22,.82,dune)*smoothstep(.47,.8,fine);
      // Anchored cloud shadows keep the bowls cool below the sunlit shoulders.
      float shade=smoothstep(-.28,.42,sin(p.y*.119+p.x*.161+dune*1.8)+.47*cos(p.y*.212-p.x*.126));
      outgoingLight*=mix(vec3(.69,.83,.98),vec3(1.03,1.01,1.),shade);
      outgoingLight*=.755+.13*flake+.13*dune+.108*fine+rib*1.21;
      outgoingLight+=vec3(.028,.046,.078)*lip;
      outgoingLight+=vec3(1.,.58,.175)*(sheen*(.22+.28*dune));
      outgoingLight+=vec3(.83,.92,1.)*smoothstep(.89,1.,flake)*.55;
      float gorge=smoothstep(1104.,1152.,-p.y)*(1.-smoothstep(1423.,1493.,-p.y));
      ${glacierShader}
      #include <opaque_fragment>`)
  }
  const columns=[]
  for(let i=-40;i<=40;i++){
    const a=abs(i)
    columns.push(Math.sign(i)*(a<26?a*.5:13+(a-26)*1.12+Math.pow((a-26)/14,4)*99))
  }
  const segLen=24, rowsPer=mobile?28:42,cols=columns.length, faces=[]
  for(let j=0;j<rowsPer;j++)for(let i=0;i<cols-1;i++){
    const k=j*cols+i
    faces.push(k,k+1,k+cols,k+1,k+1+cols,k+cols)
  }
  function segment(){
    const geom=new T.BufferGeometry(),n=cols*(rowsPer+1)
    geom.setIndex(faces)
    geom.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3))
    geom.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
    const mesh=new T.Mesh(geom,snow)
    mesh.receiveShadow=true;scene.add(mesh)
    return (idx)=>{
      if(mesh.userData.idx===idx)return
      mesh.userData.idx=idx
      const attr=geom.attributes
      for(let j=0;j<=rowsPer;j++){
        const d=idx*segLen+j*segLen/rowsPer
        for(let i=0;i<cols;i++){
          const u=columns[i],x=centre(d)+u,k=j*cols+i
          attr.position.setXYZ(k,x,terrain(x,d),-d)
          attr.uv.setXY(k,u/19,d/26)
        }
      }
      attr.position.needsUpdate=attr.uv.needsUpdate=true
      geom.computeVertexNormals();geom.computeBoundingSphere()
    }
  }
  const segments=Array.from({length:mobile?10:13},segment)
  const lift=chairlift(T,scene)
  // Wisps of spindrift slide across the lip, with their own world-space
  // depth and parallax. They gather at the edges and never cover a gate.
  const fieldCount=mobile?44:128,windGeo=new T.BufferGeometry()
  const xyz=new T.BufferAttribute(new Float32Array(fieldCount*3),3).setUsage(T.DynamicDrawUsage)
  const sp=new T.BufferAttribute(new Float32Array(fieldCount*2),2).setUsage(T.DynamicDrawUsage)
  windGeo.setAttribute('position',xyz);windGeo.setAttribute('sizeAlpha',sp)
  const spindrift=new T.Points(windGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'attribute vec2 sizeAlpha;varying float alpha;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(67.,sizeAlpha.x/max(.6,-p.z));alpha=sizeAlpha.y*smoothstep(2.,5.,-p.z);}',
    fragmentShader:'varying float alpha;void main(){vec2 uv=gl_PointCoord-.5;uv.y=(uv.y-.12*uv.x)*2.9;float fall=max(0.,1.-dot(uv,uv)*4.);gl_FragColor=vec4(1.,.966,.91,alpha*fall*fall);}'
  }))
  spindrift.frustumCulled=false;scene.add(spindrift)
  function gusts(d,t){
    let idx=0;while(lip(idx)<d-5)idx++
    const horizon=(d>1023&&d<1104)?TAKE:lip(idx)
    const fade=1-blend((horizon-d-30)/47)
    spindrift.visible=fade>.001
    if(!spindrift.visible)return
    for(let i=0;i<fieldCount;i++){
      const f=(i*.61803+t*(.34+.16*(i%3)))%1,side=i%2?1:-1
      const dest=horizon-2.1+sin(i*.31)*2.6
      const x=centre(dest)+side*(4+4.2*sin(i*41)**2)+5.5*(f-.5)
      const h=terrain(x,dest)+.13+sin(PI*f)*(.29+.91*abs(cos(i*44)))
      xyz.setXYZ(i,x,h,-dest)
      sp.setXY(i,i%4?158:1190,fade*sin(PI*f)*(i%4?.68:.25))
    }
    xyz.needsUpdate=sp.needsUpdate=true
  }
  return {
    update(d,t,camera,blue=0){
      sky.material.uniforms.dusk.value=blue;crags.material.color.setRGB(1-.62*blue,1-.43*blue,1-.14*blue)
      sky.position.copy(camera.position)
      lift(d,t);gusts(d,t);shards(d,blue)
      crags.position.set(0,datum(d)+min(23,d*.019)-16,-d+min(105,.095*d))
      const base=floor(d/segLen)-1
      for(let i=0;i<segments.length;i++)segments[(base+i+segments.length)%segments.length](base+i)
    },
    dispose(){noise.dispose();mineral.dispose()}
  }
}


// An aerial tramway crosses the ridge. Both lanes share a cable profile and
// move in opposite directions. The next span is placed beyond the fog line.
function chairlift(T,scene){
  const root=new T.Group()
  const steel=new T.MeshLambertMaterial({color:0x283749})
  const vermilion=new T.MeshStandardMaterial({color:0xe63519,roughness:.38})
  const panes=new T.MeshStandardMaterial({color:0x152e43,roughness:.14,metalness:.39})
  const trim=new T.MeshLambertMaterial({color:0xffeada})
  const box=new T.BoxGeometry()
  const add=(group,mat,x,y,z,w,h,d)=>{
    const m=new T.Mesh(box,mat);m.scale.set(w,h,d);m.position.set(x,y,z)
    group.add(m);return m
  }
  const h=x=>.00084*x*x+.07*x
  const cars=[]
  for(const sign of [-1,1]){
    const pts=[]
    const lane=sign*3.8
    for(let x=-148;x<=148;x+=3)pts.push(new T.Vector3(x,h(x),lane))
    const cable=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),62,.055,5,false),steel)
    root.add(cable)
    for(let i=0;i<4;i++){
      const group=new T.Group()
      add(group,steel,0,-.93,0,.122,1.97,.14)
      add(group,steel,0,-.12,0,1.25,.22,.34)
      add(group,vermilion,0,-2,0,2.56,.36,2.2)
      add(group,panes,0,-2.71,0,2.48,1.09,2.08)
      add(group,trim,0,-3.28,0,2.51,.107,2.09)
      add(group,vermilion,0,-3.63,0,2.45,.62,2.07)
      add(group,steel,0,-4,0,2.14,.13,1.81)
      root.add(group);cars.push({group,i,lane,sign})
    }
  }
  for(const x of [-66,64]){
    add(root,steel,x,h(x)-101,0,.94,200,1.06)
    add(root,steel,x,h(x)-.24,0,1.86,.66,11)
    for(const sign of [-1,1])add(root,steel,x,h(x)-2,sign*1.59,.45,5.38,.48).rotation.x=sign*.71
  }
  root.rotation.y=.35;scene.add(root)
  return (d,t)=>{
    const q=[121,629,896,1568].find(v=>v>d-36)??3000
    root.position.set(centre(q),datum(q)+31,-q)
    root.visible=q-d<250
    for(const {group,i,lane,sign} of cars){
      const x=((i*42+t*5.4)%168-84)*sign
      group.position.set(x,h(x),lane);group.rotation.z=.035*sin(i+t*1.23)
    }
  }
}
