import * as T from 'three'
import {rng} from './config.js'

// All ridgelines and river cuts are fixed to the terrain in metres.
// Finer horizontal spacing at the two shoulders keeps the contact line legible.
const sat=x=>Math.min(1,Math.max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
const smooth=x=>x*x*(3-2*x)
const gate=(x,a,b)=>smooth(sat((x-a)/(b-a)))
const rand=rng(853),lut=Float32Array.from({length:65536},()=>rand()-.5)
function n(x,y){
  const a=Math.floor(x),b=Math.floor(y),f=smooth(x-a),g=smooth(y-b)
  const i=(a+b*137)&65535
  return mix(mix(lut[i],lut[(i+1)&65535],f),mix(lut[(i+137)&65535],lut[(i+138)&65535],f),g)
}
function height(x,z){
  const ax=Math.abs(x),d=84-z
  const cw=13*n(.065*x,.039*z)+8*n(.17*x,.08*z)+29*n(.019*x,.023*z)
  const fold=Math.abs(x-(.166*d+8*Math.sin(z*.025))+cw*.57)
  const w=z+26*n(x*.031,z*.016)+18*n(x*.054,z*.048)
  const mouth=Math.max(0,fold-5)
  const wall=Math.min(1,mouth*.018)
  const g1=(45+cw*.68+16*n(.038*x,.025*z)-Math.abs(w+94)*.44)*Math.min(1,mouth*.0195)
  const g2=(87+cw+29*n(.029*x,.026*z)-Math.abs(w+229)*.59)*Math.min(1,.14+mouth*.0095)
  const g3=(157+cw+33*n(.014*x,.017*z)-Math.abs(w+429)*.75)*Math.min(1,.614+.0037*Math.abs(x-.234*d+34*n(.02*x,.02*z)))
  const side=(.247*Math.min(510,ax)+cw*.57+(z>0?30:0))*gate(ax,75,130)
  const back=(77+cw-Math.abs(z-194)*.46)*gate(z,112,148)
  const small=4*n(x*.35,z*.23)+1.8*n(x*.95,z*.52)
  const bowl=gate(-z,33,74)
  // The river cuts between two spurs; overlap the foothills with the higher peaks.
  const spur=(65+.52*cw+9*n(x*.042,z*.056)-.47*Math.abs(w+137)-.264*Math.abs(x+83))*gate(mouth,9,57)
  const dome=(64+.47*cw+9*n(x*.044,z*.03)-.54*Math.abs(w+149)-.39*Math.abs(x-95))*gate(mouth,25,64)
  const ridge=Math.max(side,back,Math.max(g1,g2,g3,spur,dome)*bowl)
  const verge=gate(z,20,42)*gate(ax,13.3,41)
  const lift=Math.min(12,(ax-13)*.32+cw*.126+1.1)
  const slope=verge*lift*(x>0?gate(z,30,63):gate(z,22,44))
  // Excavate the concrete reservoir and run-out below all three spillways.
  const u=.75836*(x+61.1)-.65183*(z+54),v=.65183*(x+61.1)+.75836*(z+54)
  const cut=gate(Math.abs(u),36,50)+gate(-v,9,37)+gate(v,27,46)
  return mix(-3,Math.max(-3,ridge-3+small*wall*gate(ridge,0,15),slope-.3+.37*small*verge),sat(cut))
}

const atmosphere=`
uniform vec3 keyDir;
uniform sampler2D noiseMap;
float grain(vec2 p){return texture2D(noiseMap,p/512.).r;}
vec3 aerial(vec3 c,vec3 P){
  vec3 dir=P-cameraPosition;
  float r=length(dir);
  float facing=max(0.,dot(normalize(dir),keyDir));
  vec2 cloudPoint=P.xz*vec2(.047,.032)+P.y*vec2(-.086,.115)+grain(P.xz*.18)*.31;
  float strip=grain(cloudPoint)*.47+.34*grain(cloudPoint*2.23)+.19*grain(P.xz*.38+P.y*.81);
  float valley=exp(-P.y*.039)*smoothstep(75.,180.,r);
  float depth=1.-exp(-.00091*max(0.,r-55.)-.316*valley*(.22+strip));
  vec3 haze=vec3(.136,.165,.197)+vec3(.204,.126,.071)*pow(facing,30.);
  float veil=smoothstep(.615,.879,strip)*smoothstep(75.,178.,r)*(1.-smoothstep(45.,85.,P.y));
  return mix(c,haze,depth)+vec3(.421,.178,.058)*pow(facing,135.)*depth+vec3(.068,.063,.061)*veil;
}
`
const finish=`
  gl_FragColor=vec4(aerial(lit,P),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
function ledgeMaterial(uniforms){
  return new T.ShaderMaterial({uniforms,side:T.DoubleSide,clipping:true,vertexShader:`
    varying vec3 P,N;
    #include <clipping_planes_pars_vertex>
    void main(){
      vec4 p=vec4(position,1.);
      N=normal;
      #ifdef USE_INSTANCING
       N=normalize(mat3(instanceMatrix)*normal);
       p=instanceMatrix*p;
      #endif
      P=p.xyz;
      vec4 mvPosition=viewMatrix*p;
      gl_Position=projectionMatrix*mvPosition;
      #include <clipping_planes_vertex>
    }`,fragmentShader:atmosphere+`
    varying vec3 P,N;
    #include <clipping_planes_pars_fragment>
    vec4 cut(vec2 uv){
      uv+=vec2(.19*uv.y,-.28*uv.x);
      vec2 q=uv+vec2(grain(uv*.36)*.51,grain(uv*1.65)*.235);
      vec4 s=texture2D(noiseMap,q*vec2(.016,.0041));
      vec3 flake=texture2D(noiseMap,uv*.078).rgb-.5;
      float v=grain(uv*vec2(1.3,.198))*.43+s.r*.33+.21*grain(uv*vec2(4.,11.))+.15*flake.g;
      float crevice=abs(s.g-.5)+.26*flake.b;
      v*=.62+.38*smoothstep(.0,.13,crevice);
      return vec4(v,s.b+.34*flake.g,s.r+.54*flake.g,s.g+.27*flake.r);
    }
    void main(){
      #include <clipping_planes_fragment>
      vec3 norm=normalize(N);
      vec3 w=pow(abs(norm),vec3(3.5));w/=w.x+w.y+w.z;
      vec4 s=w.x*cut(P.zy)+w.y*cut(P.xz)+w.z*cut(P.xy);
      float v=s.r;
      float cleft=smoothstep(.08,.32,v)*smoothstep(.025,.25,s.g);
      float turf=grain(P.xz*.68+P.y*.71)+.49*(s.b-.5)+v*.18;
      float moss=smoothstep(.8,1.51,norm.y*.91+turf)*(1.-smoothstep(47.,126.,P.y));
      vec3 dry=mix(vec3(.051,.061,.082),vec3(.26,.239,.208),v);
      vec3 green=mix(vec3(.018,.031,.016),vec3(.116,.134,.034),smoothstep(.38,.96,turf));
      vec3 base=mix(dry,green,moss);
      vec3 nor=normalize(norm+(s.gba-.49)*1.08);
      float direct=max(0.,dot(nor,keyDir));
      float shade=.48+.52*smoothstep(.21,.86,grain(P.xz*.147+P.y*.1));
      vec3 sun=vec3(1.7,1.01,.43)*direct*shade*(.57+.43*smoothstep(0.,4.,P.y));
      vec3 sky=vec3(.254,.298,.348)*(.5+.5*clamp(norm.y,0.,1.));
      float snow=.39*grain(P.xz*.089)+.25*grain(P.yz*.37)+.36*grain(P.xy*vec2(.32,.052)+P.z*.023);
      float glacier=.83*smoothstep(105.,155.,P.y)*smoothstep(1.167,1.41,snow+norm.y+.56*(v-.49));
      vec3 lit=mix(base,vec3(.71,.768,.854),glacier)*(sky+sun)*(.49+1.22*v)*(.29+.71*cleft);
      lit*=mix(.56,1.,smoothstep(-.34,1.21,P.y));
      `+finish})
}

// Separate branch whorls, bare gaps and broken crowns retain their silhouettes
// when projected to just a few pixels at the opposite end of the valley.
function branches(){
  const r=rng(1717),canvas=document.createElement('canvas')
  canvas.width=2048;canvas.height=512
  const ctx=canvas.getContext('2d')
  for(let tree=0;tree<8;tree++){
    const x=tree*256+128
    function twig(px,py,qx,qy,w,col){
      ctx.strokeStyle=col;ctx.lineWidth=w
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(qx,qy);ctx.stroke()
    }
    // Flared, irregular broadleaf crowns break up the long stands of spruce.
    if(tree>=5){
      const leaf=['#17231f','#26322c','#3f4935','#575c35','#80743a','#ba9745']
      twig(x,110,x,505,8,'#463831')
      for(let j=0;j<53;j++){
        const w=(r()-.5)*2,b=245+(r()-.55)*290*Math.sqrt(1-w*w)
        const cx=x+82*w,cy=b-32+tree*3.2
        twig(x,419-j*2,cx,cy,2.8,'#4a4237')
        for(let k=0;k<135;k++){
          const t=r()*6.283,spread=Math.sqrt(r()),dx=Math.cos(t)*spread,dy=Math.sin(t)*spread
          const c=Math.min(5,Math.max(0,Math.floor((r()*.86+.38+w*.23+dx*.26-dy*.52+.41*(tree-6))*2.32)))
          ctx.fillStyle=leaf[c]
          ctx.beginPath();ctx.ellipse(cx+dx*34,cy+dy*67,r()*5+2,r()*8+3,t,0,6.284);ctx.fill()
        }
      }
      continue
    }
    twig(x,19,x,508,4,'#54463a');twig(x,290,x,509,7,'#3d352e')
    const leaf=['#19211e','#223329','#2f422e','#3e5032','#494f30','#70692f','#a38341']
    const base=[413,366,428,336,383][tree]
    for(let j=0;j<111;j++){
      const k=1-j/111,b=Math.floor(base*k/13)*13+9+r()*6,s=j%2?1:-1
      const profile=[.89,.66,1.14,.79,.71][tree]
      const len=(1+109*Math.pow(k,profile))*(.19+.81*r())*(tree===4?.86+.21*Math.sin(21*k):1)
      const drop=(.14+r()*.39)*len
      const light=r()*2.24+.54*s+1.31*(1-k)
      twig(x,b,x+s*len,b+drop*.75,2.1,'#263423')
      for(let t=0;t<=28;t++){
        const a=t/28,y=b+drop*(a-a*a*.23)+r()*4
        const x0=x+s*a*len
        const y0=y+(.42-r())*len*.215
        const tone=Math.min(6,Math.floor(Math.max(0,light+r()*2+1.4*a)))
        twig(x0,y,x0+s*(2+r()*8),y0+2+r()*11,2+r()*1.7,leaf[Math.max(0,tone-2)])
        twig(x0,y,x0+s*(1+r()*6),y0-1-r()*11,1+r()*1.88,leaf[tone])
      }
    }
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}
function stands(scene,trees,uniforms,low){
  const map=branches()
  const m=new T.ShaderMaterial({uniforms:{...uniforms,needles:{value:map}},side:T.DoubleSide,clipping:true,vertexShader:`
    varying vec3 P;
    varying vec2 leafUV;
    varying vec3 tint;
    #include <clipping_planes_pars_vertex>
    void main(){
      leafUV=vec2((uv.x+floor(instanceColor.b))*.125,uv.y);
      vec4 p=instanceMatrix*vec4(position,1.);
      float edge=dot(normalize(instanceMatrix[0].xyz),vec3(.218,0.,-1.));
      float rim=smoothstep(-.05,.46,position.x*edge)*uv.y;
      tint=vec3(.57,.83,1.03)*instanceColor.r+vec3(1.54,.947,.48)*(instanceColor.g+rim*.45);
      tint*=.24+uv.y*.99;
      P=p.xyz;
      vec4 mvPosition=viewMatrix*p;
      gl_Position=projectionMatrix*mvPosition;
      #include <clipping_planes_vertex>
    }`,fragmentShader:atmosphere+`
    varying vec3 P;
    varying vec2 leafUV;
    varying vec3 tint;
    uniform sampler2D needles;
    #include <clipping_planes_pars_fragment>
    void main(){
      #include <clipping_planes_fragment>
      vec4 texel=texture2D(needles,leafUV);
      if(texel.a<.39)discard;
      vec3 lit=texel.rgb*tint*vec3(.89,.783,.967);
      lit+=vec3(.009,.013,.017)*leafUV.y;
    `+finish})
  m.map=map
  const count=low?2:3
  const inst=new T.InstancedMesh(new T.PlaneGeometry(1,1),m,trees.length*count)
  const obj=new T.Object3D(),r=rng(874)
  trees.forEach(([x,y,z,h,exposure],i)=>{
    const stand=n(x*.089,z*.07)
    const broad=y<44&&r()<.089+stand*.49
    const variation=broad?5+Math.floor(3*r()):Math.floor(5*r())
    const width=h*((broad?.67:.307)+(broad?.42:.3)*r()),cool=.47+r()*.51,lit=exposure*(.08+.81*r())
    const lean=(r()-.5)*.173
    const stature=broad?(z>0?.63:.86):1
    obj.position.set(x,y+(broad?.341:.422)*h*stature,z)
    obj.scale.set(width*stature*(broad?.84:1),(broad?h*.78:h)*stature,1)
    for(let q=0;q<count;q++){
      obj.rotation.set(lean*.68,i*1.428+q*Math.PI/count,lean,"ZXY")
      obj.updateMatrix()
      inst.setMatrixAt(i*count+q,obj.matrix)
      inst.setColorAt(i*count+q,new T.Color(cool,lit,variation))
    }
  })
  inst.frustumCulled=false
  scene.add(inst)
}

// Sample the rendered triangles, including the excavation around the racing paddock.
// Inverting the non-uniform row spacing limits a query to the cells touching its jittered row.
function surfaceSampler(grid,count){
  const p=grid.attributes.position,ix=grid.index.array
  const index=(v,fn)=>{
    let lo=-1,hi=1
    for(let i=0;i<13;i++){
      const mid=(lo+hi)*.5
      if(fn(mid)>v)hi=mid;else lo=mid
    }
    return Math.floor((1+lo)*.5*count)
  }
  return (x,z)=>{
    const col=index(x,a=>68*a+447*a*Math.abs(a)**1.88)
    const row=index(z-26,b=>114*b+(b<0?462:166)*b*Math.abs(b)**1.64)
    for(let j=row-1;j<=row+1;j++)for(let i=col-1;i<=col+1;i++)for(let k=0;k<6;k+=3){
      const id=(i+j*count)*6+k,A=ix[id],B=ix[id+1],C=ix[id+2]
      const a=p.getX(A),b=p.getZ(A),dx=x-a,dz=z-b
      const u=p.getX(B)-a,v=p.getZ(B)-b,s=p.getX(C)-a,t=p.getZ(C)-b
      const inv=1/(u*t-v*s),q=(dx*t-dz*s)*inv,r=(u*dz-v*dx)*inv
      if(q>=0&&r>=0&&q+r<=1)return p.getY(A)*(1-q-r)+p.getY(B)*q+p.getY(C)*r
    }
    return -3
  }
}
function blocks(scene,m,low,race,ground){
  const r=rng(993),obj=new T.Object3D(),rocks=[]
  for(let i=0;i<(low?460:1080);i++){
    const s=r()>.5?1:-1,z=19+r()*91
    const x=s*((race?51:12.5)+Math.pow(r(),1.7)*32)
    if(x>0&&x<(race?74:49)&&z<(race?38:29))continue
    const clearance=20-Math.hypot(Math.min(0,Math.abs(x)-32),Math.min(0,z-34))
    if(clearance<.6)continue
    const size=Math.min(clearance*.49,.14+r()**2*(Math.abs(x)<22?1.45:2.73))
    rocks.push([x,Math.max(-size*.44,ground(x,z)-size*.38),z,size])
  }
  for(let i=0;i<(low?94:245);i++){
    const x=6+r()*132-10
    const z=-58-38*r()+x*.18
    const size=1+r()*8
    const y=ground(x,z)
    if(race&&z> -46&&Math.abs(x)<59)continue
    if(y>0)rocks.push([x,y-size*.4,z,size])
  }
  const geo=new T.IcosahedronGeometry(1,1)
  const pos=geo.attributes.position
  const wrinkle=v=>Math.sign(v)*Math.pow(Math.abs(v),.62)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const f=.94+n(x*1.5+y*3,z*2)*.26
    pos.setXYZ(i,wrinkle(x)*f+.17*y,wrinkle(y)*f,wrinkle(z)*f)
  }
  geo.computeVertexNormals()
  const inst=new T.InstancedMesh(geo,m,rocks.length)
  rocks.forEach(([x,y,z,s],i)=>{
    obj.position.set(x,y,z);obj.rotation.set(.22*r()-.11,r()*.76,.53*r()-.34)
    obj.scale.set(s*(.61+.3*r()),s*(.56+.66*r()),s*(.67+.36*r()))
    obj.updateMatrix();inst.setMatrixAt(i,obj.matrix)
  })
  inst.frustumCulled=false;scene.add(inst)
}
export function mountains(scene,material,low,sun,noise,race=false){
  const clearance=(x,z)=>Math.min(Math.max(Math.abs(x)-45,Math.abs(z-32)-64),Math.max(Math.abs(x-59)-12,Math.abs(z-25)-10))
  const uniforms={noiseMap:{value:noise},keyDir:{value:sun}}
  const m=ledgeMaterial(uniforms)
  const r=rng(721),trees=[]
  const count=low?148:238
  const grid=new T.PlaneGeometry(1,1,count,count)
  const pts=grid.attributes.position
  for(let i=0;i<pts.count;i++){
    const a=(pts.getX(i)+(.5-r())*.53/count)*2
    const b=(pts.getY(i)+(.5-r())*.53/count)*2
    const x=68*a+447*a*Math.abs(a)**1.88
    const z=26-114*b-(b>0?462:166)*b*Math.abs(b)**1.64
    const y=race?mix(-3,height(x,z),gate(clearance(x,z),7,19)):height(x,z)
    pts.setXYZ(i,x,y,z)
    const middle=z< -32&&x> -137&&x<162&&z> -268
    const near=z>13&&z<154
    if(y>1.7&&y<101&&z> -322&&Math.abs(x)<253&&(near||z< -33||Math.abs(x)>97)){
      if(near&&Math.abs(x)<24&&z<68)continue
      if(near&&x<0&&x> -56&&z<42)continue
      if(near&&x>0&&x<51&&z<46)continue
      const thicket=sat(.56+n(x*.031,z*.037)*1.41+n(x*.098,z*.066)*.62)
      const treeLine=gate(y,65,96+19*n(x*.049,z*.06))
      if(r()<treeLine||r()>(middle?.39+.69*thicket:near?.18+.26*thicket:.11+.78*thicket))continue
      const dy=height(x+1,z)-y,dz=height(x,z+1)-y
      if(Math.abs(dy)+Math.abs(dz)>1.76&&r()>.48)continue
      let h=(4.4+r()*7.32)*(.72+gate(y,1,42)*.29)*(.77+.31*thicket)*(1-.54*treeLine)*(1-.17*gate(y,33,68))
      if(near&&Math.abs(x)<41)h*=.7
      const lit=sat(.32-.295*dy+.209*dz+n(x*.037,z*.047)*.83)
      trees.push([x,y-.43,z,h,lit])
      // Off-grid siblings are sampled on neighbouring faces rather than repeated at equal spacings.
      const family=middle&&(z< -68||x>32&&z< -40)&&i>count+1&&i%(count+1)>0?(low?1:3.52)*(.18+thicket):0
      for(let j=r();j<family;j++){
        const a=r(),b=r()*(1-a)
        const at=k=>mix(pts[k](i),pts[k](i-1),a)+b*(pts[k](i-count-1)-pts[k](i))
        const sy=at('getY'),sx=at('getX'),sz=at('getZ')
        if(sy>1.2&&Math.abs(sy-y)<5)trees.push([sx,sy-.37,sz,h*(.53+.64*r()),lit*(.7+.45*r())])
      }
    }
  }
  const ground=surfaceSampler(grid,count)
  for(let i=0;i<(low?164:360);i++){
    const z=34+r()*74
    const x=(r()>.5?1:-1)*(18+r()*18)
    if(race&&clearance(x,z)<18)continue
    const y=ground(x,z)
    if(y<.66||Math.abs(x)<24&&z<48)continue
    const h=(1+r()*4.7)*gate(z,32,71)+.84
    trees.push([x,y-.31,z,h,.17+r()*.49])
  }
  // Keep the gate faces and the pump pipes clear of crossing tree crowns.
  for(let i=trees.length-1;i>=0;i--){
    const [x,y,z,h]=trees[i]
    const u=.75836*(x+61.1)-.65183*(z+54),v=.65183*(x+61.1)+.75836*(z+54)
    if((Math.abs(u)<46+.28*h&&v> -13&&v<8+.29*h)||(race&&clearance(x,z)<8))trees.splice(i,1)
  }
  grid.computeVertexNormals()
  const terrain=new T.Mesh(grid,m)
  scene.add(terrain)
  blocks(scene,m,low,race,ground)
  if(!race)groundcover(scene,low,uniforms)
  stands(scene,trees,uniforms,low)
}

// Wet verge. Seeded blades, stems and lichen share a single opaque mesh.
// Clearance uses the same quarter circles as the barriers.
function groundcover(scene,low,uniforms){
  const random=rng(4710)
  const points=[],rgb=[]
  function blade(x,y,z,h,w,tilt,lit,flower){
    const a=random()*6.28,bx=Math.cos(a)*w,bz=Math.sin(a)*w
    const tx=x+tilt*Math.cos(a+.5),tz=z+tilt*Math.sin(a+.5)
    points.push(x-bx,y,z-bz,x+bx,y,z+bz,tx,y+h,tz)
    const l=random()*.69+.31
    rgb.push(.016,.021,.008,.029*l,.037*l,.012*l,lit*l*.226,lit*l*.307,lit*l*.081)
    if(flower){
      points.push(tx-w,y+h,tz+w,tx+w,y+h,tz-w,tx,y+h+w*2,tz)
      rgb.push(.7,.27,.01,.68,.38,.02,1.,.67,.087)
    }
  }
  for(let i=0;i<(low?2320:6810);i++){
    const z=14+random()*96
    const x=(i%2===0?1:-1)*(12.1+random()**1.9*26)
    const clearance=20-Math.hypot(Math.min(0,Math.abs(x)-32),Math.min(0,z-34))
    if(clearance<.21||Math.abs(x-22)<2.1&&Math.abs(z-20)<6.2)continue
    const u=n(x*.21,z*.24)
    if(u<-.23)continue
    const wide=.21+random()*.72,h=(.13+random()**2*.41)*(1+u),sun=.62+u
    for(let j=0;j<8;j++){
      const px=x+(random()-.5)*wide,pz=z+(random()-.5)*wide
      const y=Math.max(0,height(px,pz))-.047
      blade(px,y,pz,h*(.54+.85*random()),.015+.04*random(),h*(random()-.5)*1.35,sun,random()<.03)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexColors:true,clipping:true,
    vertexShader:`varying vec3 P,grass;
    #include <clipping_planes_pars_vertex>
    void main(){
      P=position;grass=color;
      vec4 mvPosition=viewMatrix*vec4(P,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <clipping_planes_vertex>
    }`,fragmentShader:atmosphere+`
    varying vec3 P,grass;
    #include <clipping_planes_pars_fragment>
    void main(){
      #include <clipping_planes_fragment>
      vec3 lit=grass*vec3(.921,.74,.82);
    `+finish})
  scene.add(new T.Mesh(g,m))
}
