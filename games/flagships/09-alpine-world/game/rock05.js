// Runtime bedrock, talus and snow cornices. The original snow and
// collision surfaces are read only. All measurements are metres.
export function rockSystem(T,scene,terrain,centre,mobile,narrows,stream,own) {
  const {sin,cos,abs,pow,min,max,floor,PI} = Math
  const tau = PI*2
  function shape(permanent=true){
    const p=[],uv=[],c=[],faces=[]
    return {
      vertex(x,y,z,u,v,r,g,b){
        p.push(x,y,z);uv.push(u,v);c.push(r,g,b);return p.length/3-1
      },
      quad(a,b,d,e){faces.push(a,b,d,b,e,d)},
      triangle(a,b,d){faces.push(a,b,d)},
      build(){
        const geom=new T.BufferGeometry()
        if(permanent)own(geom)
        for(const [name,array,size] of [['position',p,3],['color',c,3],['uv',uv,2]]){
          geom.setAttribute(name,new T.Float32BufferAttribute(array,size))
        }
        geom.setIndex(faces);geom.computeVertexNormals();geom.computeBoundingSphere()
        return geom
      }
    }
  }

  // A repeatable relief tile in linear space. Two populations of joints
  // interrupt the finer cleavage. RG stores signed slopes, B stores stone
  // colour with pore occlusion, A stores the local shelf height for snow.
  function granite(){
    const n=mobile?256:512, pixels=new Uint8Array(n*n*4)
    const height=new Float32Array(n*n), rnd=stream(7117)
    const lattice=Float32Array.from({length:256*256},()=>rnd()-.5)
    function noise(x,y,w,h){
      x*=w;y*=h
      const i=floor(x),j=floor(y)
      const a=i&(w-1),b=(i+1)&(w-1),c=(j&(h-1))<<8,d=((j+1)&(h-1))<<8
      x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y)
      return (1-y)*((1-x)*lattice[c+a]+x*lattice[c+b])+y*((1-x)*lattice[d+a]+x*lattice[d+b])
    }
    // Warp only the tips of a fault. Placement is periodic at tile edges.
    function breakage(x,y,w,h){
      x*=w;y*=h
      const i=floor(x),j=floor(y)
      let first=8,second=8,salt=0
      for(let v=j-1;v<=j+1;v++)for(let u=i-1;u<=i+1;u++){
        const key=(u&(w-1))+((v&(h-1))<<8)
        const ax=u+.5+lattice[key]*.84-x,ay=v+.5+lattice[key+103]*.95-y
        const metric=ax*ax+ay*ay
        if(metric<first){second=first;first=metric;salt=lattice[key+44]}
        else if(metric<second)second=metric
      }
      const dist=second-first
      return (.92+.63*salt)*(max(0,1-2.7*dist)*.35+max(0,1-14*dist)*.65)-salt*.24
    }
    const byte=x=>max(0,min(255,x*255))
    for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
      const u=i/n,v=j/n
      const block=noise(u,v,4,4),scab=noise(u,v,16,16)
      const crumb=noise(v,u,64,64),chips=noise(u,v,128,128),sand=noise(v,u,256,256)
      const shear=.011*scab+.0048*crumb+.0027*chips+.0011*sand
      const x=u+.044*block+.021*noise(v,u,8,8)+shear
      const y=v+.013*noise(u,v,4,8)+.018*noise(v,u,16,8)+shear*.69
      const flake=noise(x,y,16,64),blade=noise(x,y,32,128)
      const crack=breakage(x+.2*y-.2*v,y,4,8),split=breakage(x,y,16,32)
      const quartz=max(0,1-abs(noise(x,y,8,32))*34)*(.52+block)
      const spalls=.34*abs(flake)+.22*abs(blade)+.089*crumb+.072*chips+.052*sand
      const height0=.48+.28*block+.35*scab-.47*crack-.19*split+spalls
      height[k]=height0
      pixels[k*4+2]=byte(.49+.32*block+.31*scab+.21*flake+.15*crumb+.19*chips+.21*sand+.29*quartz-.36*crack-.27*split+.24*(rnd()-.5))
      pixels[k*4+3]=byte(height0)
    }
    const mask=n-1
    for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
      const l=height[n*j+((i-1)&mask)],r=height[n*j+((i+1)&mask)]
      const b=height[n*((j-1)&mask)+i],t=height[n*((j+1)&mask)+i]
      const amplify=mobile?.99:1.37
      pixels[k*4]=byte(.5+(l-r)*amplify)
      pixels[k*4+1]=byte(.5+(b-t)*amplify)
      const occlusion=height[n*j+((i-5)&mask)]+height[n*j+((i+5)&mask)]+height[n*((j-5)&mask)+i]+height[n*((j+5)&mask)+i]
      pixels[k*4+2]=byte(pixels[k*4+2]/255+.56*(height[k]-.25*occlusion))
    }
    const tex=own(new T.DataTexture(pixels,n,n,T.RGBAFormat))
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
    tex.anisotropy=mobile?2:6;tex.needsUpdate=true
    // Weathering tile, 2.4 m in the world. Fissures sort the rock into
    // irregular blocks; a few intrusions cross joint boundaries. Keep the
    // fine grain off the warped coarse coordinates to preserve mip detail.
    let minerals
    if(!mobile){
      const m=512,mask=m-1,data=new Uint8Array(m*m*4),bump=new Float32Array(m*m)
      for(let j=0,k=0;j<m;j++)for(let i=0;i<m;i++,k++){
        const u=i/m,v=j/m
        const body=noise(u,v,4,4),vein=noise(v,u,8,8)
        const chip=noise(u,v,64,64),fine=noise(v,u,256,256),gravel=rnd()-.5
        const shear=.01*noise(v,u,16,32)+.004*chip+.0019*fine
        const x=u+.018*body+.009*vein+shear
        const y=v+.012*body+.006*vein+.64*shear
        const feldspar=noise(x,y,16,32),flakes=noise(y,x,128,32)
        const grain=noise(x,y,128,128)
        const split=breakage(x,y,4,8),scatter=breakage(y,x,16,16)
        const streak=abs(noise(y,x,16,2)+.082*vein+.084*flakes+.064*chip)
        const silica=max(0,1-18*streak)*(.48+.56*vein)*max(0,.54+1.61*body)
        const oxide=.47+.58*vein+.31*body+.38*feldspar+.26*flakes-.18*split-.064*scatter
        const brittle=max(0,.36-feldspar*.48)
        const nick=.38*abs(feldspar)+.13*chip+.16*grain+.075*fine
        const ridge=.24*silica+.21*flakes+nick+.064*gravel
        const cracks=.46*split+.45*scatter*brittle
        bump[k]=ridge-cracks
        data[k*4+2]=byte(oxide+.094*gravel)
        data[k*4+3]=byte(.443+.91*silica+.18*chip+.145*fine+.29*grain+.17*gravel-.83*cracks)
      }
      for(let j=0,k=0;j<m;j++)for(let i=0;i<m;i++,k++){
        const l=bump[j*m+((i-1)&mask)],r=bump[j*m+((i+1)&mask)]
        const b=bump[((j-1)&mask)*m+i],t=bump[((j+1)&mask)*m+i]
        data[k*4]=byte(.5+(l-r)*1.26)
        data[k*4+1]=byte(.5+(b-t)*1.26)
        data[k*4+3]=byte(data[k*4+3]/255+.61*(bump[k]-.25*(l+r+b+t)))
      }
      minerals=own(new T.DataTexture(data,m,m,T.RGBAFormat))
      minerals.wrapS=minerals.wrapT=T.RepeatWrapping
      minerals.generateMipmaps=true;minerals.minFilter=T.LinearMipmapLinearFilter
      minerals.magFilter=T.LinearFilter;minerals.anisotropy=5;minerals.needsUpdate=true
    }

    const mat=own(new T.MeshStandardMaterial({
      map:tex,vertexColors:true,roughness:1,metalness:0
    }))
    mat.onBeforeCompile=shader=>{
      if(minerals)shader.uniforms.patinaMap={value:minerals}
      shader.vertexShader='varying vec3 cliffWorld;varying vec2 grain;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec4 cliff=vec4(position,1.);
        #ifdef USE_INSTANCING
          cliff=instanceMatrix*cliff;
        #endif
        cliffWorld=(modelMatrix*cliff).xyz;
        grain=uv;

      `)
      shader.fragmentShader=`
        varying vec3 cliffWorld;varying vec2 grain;
        uniform sampler2D patinaMap;
        // The same crust drives colour, relief, weathering and roughness.
        vec4 strata(sampler2D atlas, vec2 uv){
          vec4 rock=texture2D(atlas,uv);
          ${mobile?'':`
            vec4 mica=texture2D(atlas,mat2(4.82,1.46,-1.67,4.78)*uv+vec2(.14,.63));
            rock.rg+=.53*(mica.rg-.5);
            rock.b+=.56*(mica.b-.46);
            rock.a+=.33*(mica.a-.5);
          `}
          return rock;
        }
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 ns=normalize((vec4(vNormal,0.)*viewMatrix).xyz);
        vec3 nf=normalize(cross(dFdx(cliffWorld),dFdy(cliffWorld)));
        vec3 plan=normalize(mix(ns,nf,.37));
        vec3 wt=ns*ns;
        wt/=max(.001,wt.x+wt.y+wt.z);
        vec3 xyz=cliffWorld+vec3(-82.,192.,121.);
        // Regional foliation rises diagonally through every individual
        // rock face. A second family of steep frost joints cuts across it.
        // Grains above two belong to the opposite side of the valley.
        // Encode type per connected shell so each uses its own snow retention.
        float spall=step(11.,grain.y);
        float loose=step(5.,grain.y)-spall;
        float host=grain.y-6.*loose-12.*spall;
        float dip=host>2.?-.493:.551;
        float mineral=host>2.?host-3.:host;
        vec3 p=vec3(xyz.x-.08*xyz.y,xyz.y+dip*xyz.z+.09*xyz.x,-xyz.z+.21*xyz.y);
        vec2 fold=vec2(p.z+.61*p.x,p.y-.19*p.x);
        vec4 macro=texture2D(map,fold*.028+vec2(.05,.496));
        vec4 fissure=texture2D(map,mat2(.034,.017,-.011,.026)*fold+macro.ba*vec2(.013,.021));
        // The banded fabric bends round resistant lenses. Both warp fields
        // are in world metres, so the rock remains stable between frames.
        vec2 bends=vec2(.39*fold.x+.61*fold.y,.77*fold.x-.18*fold.y);
        p.y+=.34*sin(bends.x+.93*sin(.66*bends.y))+.155*sin(1.72*bends.y);
        p.y+=.25*(fissure.a-.46)+.094*(macro.b-.43);
        p+=vec3(.13,.174,-.11)*(macro.a-.5);
        vec4 layerX=strata(map,p.zy*vec2(.135,.161));
        vec4 layerY=strata(map,p.xz*.122);
        vec4 layerZ=strata(map,p.xy*vec2(.126,.191));
        vec3 relief=wt.x*vec3(0.,layerX.g-.5,.5-layerX.r)
          +wt.y*vec3(layerY.r-.5,0.,.5-layerY.g)+wt.z*vec3(layerZ.r-.5,layerZ.g-.5,0.);
        vec2 rock=layerX.ba*wt.x+layerY.ba*wt.y+layerZ.ba*wt.z;
        vec4 bed=texture2D(map,vec2(.063*(p.z+.57*p.x),.215*p.y)+vec2(.005,.038)*macro.b);
        vec4 lam=texture2D(map,vec2(.143*(p.z-.44*p.x),.385*p.y)+vec2(.035,.084)*bed.a);
        vec4 plane=texture2D(map,mat2(.031,.068,-.111,.053)*fold+rock.y*.009);
        float bedding=clamp(.37*bed.a+.23*lam.b+.19*lam.a+.21*plane.a,0.,1.);
        float frac=clamp(.72*fissure.a+.28*macro.b+.085*(lam.a-.51),0.,1.);
        float divide=smoothstep(.279,.489,frac);
        float layer=smoothstep(.241,.456,bedding);
        float vein=1.-smoothstep(.008,.095,abs(plane.a-.486));
        float oxide=smoothstep(.24,.66,.62*macro.b+.17*rock.y+.38*mineral-.095);
        float earth=clamp(.063+.715*rock.x+.37*(macro.a-.412)+.155*lam.b,0.,1.);
        // Granite cut by pale silica veins and a warmer oxidized crust.
        float rind=oxide, pits=rock.y;
        vec3 flakeNormal=relief*.23;
        ${mobile?'':`
        vec3 planeCoord=vec3(xyz.x+.146*xyz.z,xyz.y+dip*.51*xyz.z-.061*xyz.x,-xyz.z+.11*xyz.y)*.42;
        vec4 mX=texture2D(patinaMap,planeCoord.zy);
        vec4 mZ=texture2D(patinaMap,planeCoord.xy);
        vec4 mY=texture2D(patinaMap,planeCoord.xz);
        vec3 ww=wt*wt;
        ww/=max(.001,ww.x+ww.y+ww.z);
        vec4 chip=mX*ww.x+mY*ww.y+mZ*ww.z;
        rind=smoothstep(.135,.91,chip.b);
        pits=chip.a;
        flakeNormal=ww.x*vec3(0.,mX.g-.5,.5-mX.r)+ww.z*vec3(mZ.r-.5,mZ.g-.5,0.)+ww.y*vec3(mY.r-.5,0.,.5-mY.g);
        `}
        float enamel=smoothstep(.547,.802,pits);
        float decay=1.-smoothstep(.17,.42,pits);
        float rust=smoothstep(.29,.76,.62*oxide+.38*rind+.179*(fissure.a-.5));
        vec3 granite=mix(vec3(.132,.153,.181),vec3(.246,.205,.153),rust);
        granite=mix(granite,vec3(.36,.32,.243),.26*smoothstep(.71,.97,rind)*oxide);
        vec3 stone=mix(granite,vec3(.41,.39,.354),.61*enamel);

        // Split grain across fresh faces. Silica veins follow fractures but
        // terminate independently of the iron-stained outer rind.
        float fiss=abs(plane.a-.547+.088*(bed.b-.5));
        float shear=1.-smoothstep(.008,.054,fiss);
        float crystal=1.-smoothstep(.005,.036,abs(fissure.a-.375));
        float tint=.527+.124*vein+.314*plane.b+.217*bed.a+.098*lam.g;
        tint*=1.-.43*shear*smoothstep(.33,.51,macro.b);
        tint+=.35*crystal*smoothstep(.38,.55,plane.a);
        float cleft=(.43+.57*layer)*(.25+.75*divide);
        stone*=(.2+1.14*earth+.64*earth*earth)*cleft*tint*(.82+.43*plane.b);
        vec3 fault=vec3(.35*fissure.r,fissure.g,-fissure.r)-vec3(.175,.5,-.5);
        fault.y+=.31*(bed.g-.48)+.28*(lam.g-.49);
        stone*=.82+.52*pits-.255*decay;
        vec3 raked=normalize(plan+relief*.89+fault*.51+flakeNormal*.92);
        // Powder bridges small hairline cracks; larger faults remain
        // exposed just below the wind lip. Accumulation falls off rapidly
        // on vertical faces even when their interpolated normal tilts up.
        float up=ns.y;
        float crust=.36*(rock.y-.49)+.44*(macro.a-.47)+.38*(plane.a-.502)+.24*(bed.a-.48);
        float hold=1.13*up+1.27*crust+.34*(grain.x-.34)+.114*(bedding-.5)+.138*(pits-.43);
        float shelf=.85*grain.x+.55*crust+.095*(pits-.43);
        float snow=max(smoothstep(.546,.734,hold),smoothstep(.421,.726,shelf));
        // Wind and thaw strip small fragments before the summit snow.
        float strip=smoothstep(.222,.49,grain.x+crust*.55+.17*(pits-.37));
        snow*=mix(1.,strip,loose);
        snow*=mix(1.,smoothstep(.32,.67,.32*up+.56*grain.x+.58*crust+.31*pits),spall);
        float wind=1.-smoothstep(.035,.22,abs(hold-.64));
        float rim=1.-.35*smoothstep(.32,.54,hold)*(1.-snow);
        vec3 powder=vec3(.804,.871,1.)*(.845+.11*rock.y+.111*plane.b+.065*rock.x+.118*pits);
        diffuseColor.rgb=mix(stone*rim*diffuseColor.rgb,powder*mix(vec3(1.),diffuseColor.rgb,.59),snow);
        float vault=clamp(.96+.31*raked.y+.136*plan.y+.163*(rock.y-.45),.51,1.);
        float stoneAO=mix(vault,.96,snow);
        stoneAO*=1.-.064*wind;
        vec3 snowNormal=normalize(mix(ns,vec3(0.,1.,0.),.22)+.107*relief+.119*flakeNormal);
        vec3 rockNormal=normalize(mix(raked,snowNormal,snow));
      `).replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=mix(.979-.238*earth-.238*enamel,.79,snow);
      `).replace('#include <normal_fragment_maps>',`
        normal=normalize(mat3(viewMatrix)*rockNormal);
      `).replace('#include <opaque_fragment>',`
        outgoingLight*=stoneAO;
        float overcast=1.-smoothstep(.020,.133,reflectedLight.directDiffuse.r);
        // Snow bounced light reaches exposed faces, not deep fractures.
        float transmission=clamp(.81+.28*dot(rockNormal,normalize(vec3(.44,.73,-.87)))+.32*vault,.66,1.36);
        vec3 frostFill=vec3(.78,.91,1.)*(.014+.065*stoneAO);
        vec3 iceFill=vec3(1.23,1.102,.98)*(.091+.143*stoneAO)*transmission;
        outgoingLight+=diffuseColor.rgb*overcast*mix(iceFill,frostFill,snow);
        #include <opaque_fragment>
      `)
    }
    return mat
  }
  const stoneMat=granite()
  // Spalled off the cliff rather than cut as cubes. A slant fracture
  // removes one end of each wedge. A flared skirt runs into the bank.
  function crag(type){
    const s=shape(),n=mobile?9:13,rnd=stream(1793+type*53)
    const points=Array.from({length:n},(_,i)=>{
      const a=tau*(i+rnd()*.34)/n,r=.76+.23*rnd()
      const x=r*cos(a),z=r*sin(a)
      const split=smooth(1-abs(x+.54*z-.17)*3.5)
      return {x,z,h:rnd()*.22-.12,split,light:.82+rnd()*.24-.32*split}
    })
    const levels=[[-2.64,.16,.29,1],[-.97,.62,.52,.72],[-.41,.71,.61,.29],[-.18,.75,.65,.04],
      [.07,.81,.91,.013],[.23,.64,.98,.026],[.29,.56,.94,.049],[.42,.4,1,.17]]
    let previous
    for(const [e,r,shade,snow] of levels){
      const ring=[]
      for(let j=0;j<n;j++){
        const p=points[j]
        const sheer=type?.26*p.x-.14*p.z:-.28*p.x-.14*p.z
        const cap=saturate(.51+e)
        const extent=r+.16*(rnd()-.5)-cap*.21*p.split
        const x=p.x*extent+.16*cap,z=p.z*extent-.11*cap
        const y=e+p.h+sheer-.26*p.split*cap+.063*(rnd()-.5)-.13
        const v=shade*p.light
        ring.push(s.vertex(x,y,z,snow,.45,v*.96,v,v*1.03))
      }
      if(previous)for(let j=0;j<n;j++){
        const next=(j+1)%n
        s.quad(previous[j],ring[j],previous[next],ring[next])
      }
      previous=ring
    }
    const top=s.vertex(.16,.382,-.11,.48,.58,.94,.97,1)
    for(let j=0;j<n;j++)s.triangle(previous[j],top,previous[(j+1)%n])
    return s.build()
  }

  // One connected folded outcrop per side. The cross-cutting joints alter
  // the actual wall and its shadow, including where two streaming tiles meet.
  const walls=new T.Group()
  walls.name='Serac pass · granite shelves'
  scene.add(walls)
  const fracture=stream(5057)
  const seams=Float32Array.from({length:16384},()=>fracture()*2-1)
  const saturate=x=>min(1,max(0,x))
  const smooth=x=>(x=saturate(x),x*x*(3-2*x))
  function faults(x){
    const i=floor(x),u=x-i
    return seams[i&16383]*(1-u)+seams[(i+1)&16383]*u
  }
  // Piecewise planar relief. Each octahedral facet shares corners with
  // its neighbours. A mild warp keeps successive plates out of register.
  function strata(x,y){
    const i=floor(x),j=floor(y),k=i+317*j
    x-=i;y-=j
    const a=seams[(k+1)&16383],b=seams[(k+317)&16383]
    return x+y<1 ? seams[k&16383]*(1-x-y)+x*a+y*b
                 : seams[(k+318)&16383]*(x+y-1)+(1-y)*a+(1-x)*b
  }
  // Ground contact follows the same break lines and diagonals as the
  // snow surface. Bake the contact field once per tile, never per frame.
  const shadeMat=own(new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute float strength; varying float amount; varying vec2 radial;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        radial=strength>0.?uv:vec2(0.); amount=(strength>0.?strength:uv.x)*(1.-smoothstep(33.,82.,-eye.z));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float amount; varying vec2 radial;
      void main(){
        float contact=1.-smoothstep(.12,1.,dot(radial,radial));
        gl_FragColor=vec4(.009,.013,.029,contact*amount);
      }`
  }))
  const stepSize=24/(mobile?28:42)
  const verge=Array.from({length:10},(_,i)=>i===0?12.5:13+(i-1)*1.12+pow((i-1)/14,4)*99)
  // Match the actual triangulated snowbank, including the reflected
  // diagonal on the left. Evaluating continuous terrain alone can leave a
  // small chip apparently floating on a convex bank.
  function apron(side,start){
    const stride=verge.length,first=floor((start-16)/stepSize)
    const levels=new Float32Array((Math.ceil(88/stepSize)+4)*stride)
    levels.fill(NaN)
    function at(i,j){
      const k=(i-first)*stride+j
      if(!Number.isFinite(levels[k])){
        const d=i*stepSize
        levels[k]=terrain(centre(d)+side*verge[j],d)
      }
      return levels[k]
    }
    function sample(d,u){
      const line=d/stepSize,i=floor(line),y=line-i
      let j=0
      while(j<stride-2&&u>verge[j+1])j++
      const x=saturate((u-verge[j])/(verge[j+1]-verge[j]))
      const a=at(i,j),b=at(i,j+1),c=at(i+1,j),e=at(i+1,j+1)
      if(side>0)return x+y<=1?a+(b-a)*x+(c-a)*y:e+(c-e)*(1-x)+(b-e)*(1-y)
      return x<y?a+(c-a)*y+(e-c)*x:a+(b-a)*x+(e-b)*y
    }
    return {at,sample}
  }

  function grounding(side,start,contacts,apronGrid){
    const first=Math.round(start/stepSize),n=Math.round((start+56)/stepSize)-first
    const m=verge.length,field=new Float32Array(m*(n+1))
    let painted=false
    for(const {u,q,r,z,alpha} of contacts){
      if(z)continue
      const lo=max(0,Math.ceil((q-r)/stepSize)-first)
      const hi=min(n,floor((q+r)/stepSize)-first)
      for(let j=1;j<m-1;j++){
        const dx=(verge[j]-u)/r
        if(abs(dx)>=1)continue
        for(let i=lo;i<=hi;i++){
          const dz=((i+first)*stepSize-q)/r
          const value=alpha*smooth(1-dx*dx-dz*dz)
          const k=i*m+j
          if(field[k]<value){field[k]=value;painted=true}
        }
      }
    }
    if(!painted)return null
    const p=[],uv=[],idx=[]
    for(let i=0;i<=n;i++){
      const q=(i+first)*stepSize,cx=centre(q)
      for(let j=0;j<m;j++){
        const x=cx+side*verge[j],k=i*m+j
        p.push(x,terrain(x,q),-q)
        uv.push(field[k],0)
        if(i&&j){
          if(side>0)idx.push(k-m-1,k-m,k-1,k-m,k,k-1)
          else idx.push(k-m,k-m-1,k,k-m-1,k-1,k)
        }
      }
    }
    // Each small contact needs a fragment falloff, even where a single
    // snow triangle covers a whole rock. Reuse the original triangle split
    // and vertex heights, with local coordinates in projected stone radii.
    const amp=Array(p.length/3).fill(0)
    for(const {u,q,r,z,alpha} of contacts){
      if(!z)continue
      const lo=floor((q-z)/stepSize),hi=Math.ceil((q+z)/stepSize)
      const left=max(0,verge.findIndex(v=>v>u-r)-1)
      const right=verge.findIndex(v=>v>=u+r)
      if(right<=left)continue
      for(let i=lo;i<=hi;i++){
        const d=i*stepSize,cx=centre(d)
        for(let j=left;j<=right;j++){
          const k=p.length/3,stride=right-left+1,u0=verge[j]
          p.push(cx+side*u0,apronGrid.at(i,j),-d)
          uv.push((u0-u)/r,(d-q)/z)
          amp.push(alpha)
          if(i>lo&&j>left){
            if(side>0)idx.push(k-stride-1,k-stride,k-1,k-stride,k,k-1)
            else idx.push(k-stride,k-stride-1,k,k-stride-1,k-1,k)
          }
        }
      }
    }

    const g=new T.BufferGeometry()
    g.setIndex(idx)
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setAttribute('strength',new T.Float32BufferAttribute(amp,1))
    const msk=new T.Mesh(g,shadeMat)
    msk.renderOrder=-5
    return msk
  }

  function cliff(side,index){
    const s=shape(false),start=56*index
    let power=0
    for(let i=-1;i<=57;i+=2)power=max(power,narrows(side,start+i))
    if(power<.17)return null
    const columns=mobile?64:144,rows=mobile?28:60
    const grid=[],contacts=[],apronGrid=apron(side,start)
    for(let i=-1;i<=columns+1;i++){
      const q=start+i*56/columns,cx=centre(q),strength=narrows(side,q)
      const dz=q+side*143,base=terrain(cx,q)
      const height=strength*(18.7+3.1*smooth((q-173)/38))
      const foot=15.23+4.1*(1-strength)**2+1.38*faults(.063*dz)+.56*faults(.167*dz+13)
      const slope=.34+.113*faults(.042*dz+167)+.079*faults(.074*dz)
      const y0=base-.44-15.4*(1-strength)**2
      const jag=4.47*faults(.064*dz)+2.75*faults(.174*dz+157)+1.04*faults(.394*dz+937)+.45*faults(1.091*dz)
      const dip=side<0?-.18:.864
      const intercept=.29+.31*faults(.028*dz+171)
      const rift=1.17*faults(.078*dz+47)+.29*faults(.232*dz+113)
      const peak=height*(1.03+.108*faults(.034*dz+418))+jag*strength
      const row=[]
      const terrainY=[]
      for(let r=0;r<=7;r++)terrainY.push(terrain(cx+side*(12.7+2*r),q))
      const add=(e,d,snow,shade,hue)=>{
        const edge=13.24+.89*smooth(.56+1.18*faults(.33*dz+.186*e))+.18*faults(1.17*dz+.29*e)
          +.62*abs(strata(.178*dz+.084*e,.371*e))+.23*strata(.86*dz+.24*e,.59*e)
          +.42*smooth(.5+2.7*strata(.239*dz-.037*e,.267*e+.131*dz))
        const off=max(12.91,edge+.5*(d-edge+Math.sqrt((d-edge)**2+.86)))
        const u=max(0,min(6.99,(off-12.7)/2)),k=floor(u)
        const y=y0+e
        const z=terrainY[k]+(terrainY[k+1]-terrainY[k])*(u-k)
        const lip=smooth(.54+faults(.37*dz+45)+.46*strata(.216*dz,.54*e))
        const root=(!mobile&&abs(y-z)<2.7&&off<22)?apronGrid.sample(q,off):z
        const ground=smooth((1.09+.57*lip-(y-root))*.842)
        // Thaw leaves an undercut at the toe. Drifts form only where
        // a shelf meets snow, always as part of the wall itself.
        const drift=ground*(.09+.68*lip)*smooth((off-12.84)*1.28)
        const bank=max(12.73,off-drift)
        const cover=.23+.29*lip+.146*strata(1.3*dz,.73*e)
        row.push({q,x:cx+side*bank,y,off:bank,depth:y-root,snow:max(snow,cover*ground),shade:shade*(1-.36*ground),hue:side<0?hue+3:hue})
      }
      add(-16,foot+5,1,.4,.2)
      for(let j=0;j<=rows;j++){
        const t=j/rows
        const summit=smooth((t-.928)*13.89)
        // Two opposed dips, measured from a centre line already dropping
        // 31 cm per metre. Geometry, drift and the grain field all follow
        // the same fractures. Noise erodes only the ends of the planes.
        const e=peak*t+.086*strata(dz*1.73,j*.72)*strength
        const grain=strata(.18*dz,.19*e)
        const chip=strata(.78*dz+173,.68*e)
        const u=dz+intercept*e+.43*grain+.097*chip
        const v=e-dip*dz+rift+.37*strata(.12*dz,.16*e)+.08*chip
        const cross=u-.34*v+.46*faults(.282*u+403)
        // The broadest planes are exposed ribs. A fractured outer skin
        // shears across each rib, leaving a root below its lee side.
        const buttress=1.97*strata(.071*u+301,.046*v)+.98*faults(.138*u+72)
        const throat=abs(strata(.104*u+.018*v,.048*v+832))
        const gully=smooth(1-2.67*throat)
        const chisel=faults(.238*u+.014*v+78)+.28*grain
        const seam=abs(faults(.146*v+384)+.16*faults(.156*u+44)+.07*grain)
        const block=abs(strata(.186*cross+236,.132*v))
        const cleft=smooth(1-5.14*block)
        const rim=smooth((.25-seam)*5.87)
        const bed=faults(.263*v+615)
        const joint=abs(faults(.34*u+.024*v+13)+.18*grain)
        const fracture=smooth(1.-4.3*joint)
        const grainBed=faults(.692*v+.059*u+691)
        const pluck=.39*strata(.416*u,.367*v)+.217*chip+.214*grainBed
        const spur=strata(.13*dz+771,.177*e)
        const lip=smooth(.45+2.93*spur+grainBed*.42)
        const fins=smooth(1.-3.26*abs(strata(.418*u+.042*e,.144*v+231)))
        const slab=smooth(.52+2.38*bed+.39*chisel+.38*grain)
        const tooth=smooth(.4+2.3*strata(.17*dz+.044*e,.561*e+.032*u+41))
        const bevel=1.58*lip+1.08*slab+.91*tooth+.73*fins-2.08
        const relief=buttress+1.68*gully-.87*abs(chisel)+.59*chisel+.55*bed+.28*grain
          +.89*rim+.59*cleft+.53*fracture+pluck+bevel-.51
        const margin=(strength*1.31-.13)*(1.0-.23*summit)
        const off=foot+e*slope+margin*relief+.53*summit-(.48+.73*faults(.17*dz))*(1-smooth(t*1.42))
        const drift=smooth(.41-.56*bed+.48*grain+.14*grainBed)
        const snow=.078+.67*gully*drift+.23*rim+.097*cleft+.17*lip+.124*slab+.77*summit
        const shade=1.09-.106*gully-.26*cleft-.24*rim-.14*fracture-.067*bed
        const hue=.47+.39*bed+.18*grain+.126*grainBed
        add(e,off,snow,shade,hue)
      }
      const crest=row[row.length-1].off
      for(const [d,h,snow,light] of [[.5,.31,1,1],[1.3,.47,1,1],[4.1,.71,1,1],[8,-.72,1,.91],[13,-3.6,1,.82],[16,-22,.98,.72]]){
        add(peak+h*strength,crest+d,snow,light,.26)
      }
      grid.push(row)
    }
    let prev
    for(let i=1;i<grid.length-1;i++){
      const row=grid[i],out=[]
      for(let j=0;j<row.length;j++){
        const {q,x,y,off,depth,snow,shade,hue}=row[j]
        if(j>1&&j<=rows+1&&off<24&&depth>-.52&&depth<2.5){
          const amount=smooth((2.5-depth)*.391)
          contacts.push({q,u:off-.23,r:1.44+1.32*amount,alpha:.52*amount})
        }
        let cavity=0
        if(j>1&&j<=rows){
          const lap=4*off-grid[i-1][j].off-grid[i+1][j].off-row[j-1].off-row[j+1].off
          cavity=smooth(lap*(mobile?.278:.446))
        }
        // Long relief shadows in clefts survive outside the live shadow map.
        let recess=0
        if(j>4&&j<rows-2){
          const near=off-.5*(grid[i-1][j].off+grid[i+1][j].off)
          const far=off-.5*(row[j-4].off+row[j+3].off)
          recess=smooth(.74*max(0,near)+.57*max(0,far))
        }
        const l=shade*(1-.31*cavity)*(1-.32*recess)
        out.push(s.vertex(x,y,-q,snow+.12*cavity,hue,l,l,l))
      }
      if(prev)for(let j=1;j<out.length;j++){
        if(side>0)s.quad(prev[j-1],prev[j],out[j-1],out[j])
        else s.quad(prev[j],prev[j-1],out[j],out[j-1])
      }
      prev=out
    }

    // Splintered stone at exposed arrises. Each fan contains plates with
    // the same dip. All plates are rooted through an existing wall vertex
    // and close behind it; the front edge casts onto the lower plates.
    if(!mobile){
      // Follow the wall under each spall. Limit the protrusion either
      // side of a rib so the corner never trails out as a thin spike.
      const surface=(q,h)=>{
        const at=(n)=>{
          const row=grid[n]
          let a=1,b=rows+1
          while(b-a>1){const j=(a+b)>>1;if(row[j].y<h)a=j;else b=j}
          const w=saturate((h-row[a].y)/max(.004,row[b].y-row[a].y))
          return row[a].off+(row[b].off-row[a].off)*w
        }
        const f=max(.001,min(columns+1.999,(q-start)*columns/56+1))
        const i=floor(f)
        return at(i)*(1-f+i)+at(i+1)*(f-i)
      }
      const shard=stream(index*977+side*113+5351)
      for(let f=0;f<68;f++){
        const i=3+floor(shard()*(columns-6)),j=3+floor(shard()*(rows-4))
        const src=grid[i][j]
        if(src.depth<1.2||j>rows-4||src.off<13.74||src.off>25)continue
        const dip=(side<0?-.45:.55)+.54*(shard()-.5)
        const n=1+floor(4*shard())
        const size=.49+shard()**1.46*1.27
        const offset=shard()-.5
        for(let p=0;p<n;p++){
          const v=grid[i+(p?floor(shard()*5)-2:0)][j+p-1]
          if(!v||v.depth<.86||v.off<13.67)continue
          const scale=size/(1+.31*p)
          const a=scale*(.385+.275*shard())
          const b=scale*(.32+.31*shard())
          const c=min(v.off-13.21,scale*(.14+.295*shard()))
          const hue=v.hue+12
          const cool=.72+shard()*.31
          const cut=.22+shard()*.37
          const cant=.32*offset+.18*(shard()-.5)
          const points=[[-.99,-.4],[-cut,-.94],[.94,-.69],[1,.15],[.43,.81],[-.78,.63]]
          const ring=[]
          for(const [u,w] of points){
            const z=a*(u+(.28+.71*offset)*w+.29*(shard()-.5))
            const h=b*(w+.49*(shard()-.5))+z*(dip+.14*offset)
            const light=cool*(.89+.17*w)
            const grain=.056+(w>.4?.36:.01)*shard()
            const depth=.67-.21*w+u*cant+.22*shard()
            const point=(r,d,k,acc)=>{
              const q=v.q+z*r
              const face=surface(q,v.y+h*r)
              const offset=max(face-c*.88,min(face+.17,v.off-c*d))
              const x=centre(q)+side*max(12.96,offset)
              return s.vertex(x,v.y+h*r,-q,acc,hue,k,k,k)
            }
            ring.push([point(1.13,-1.24,.32,w>.4?.68:.15),
              point(1.06,.03,.53,w>.4?.64:.07),
              point(.92,depth*.79,light*.78,grain),point(.69+u*.127,depth,light,grain*.38)])
          }
          const center=s.vertex(v.x-side*c*.76,v.y,-v.q,.09,hue,cool,cool,cool)
          const back=s.vertex(v.x+side*1.86*c,v.y,-v.q,.04,hue,.4,.4,.4)
          for(let h=0;h<6;h++){
            const l=ring[h],r=ring[(h+1)%6]
            const u=side>0?l:r,w=side>0?r:l
            for(let k=1;k<4;k++)s.quad(u[k-1],u[k],w[k-1],w[k])
            s.triangle(u[3],center,w[3]);s.triangle(u[0],w[0],back)
          }
        }
      }
    }

    // Boulders collect beside the clifftoe. Broken plates spill out of the
    // downhill end of each fan. A beveled shoulder keeps snow above the cap,
    // while the foot of each stone extends under the actual rendered bank.
    const gravel=stream(index*197+side*31+959)
    function scree(q,u,len,width,h,strike,dip){
      const bank=apronGrid.sample(q,u)-.057*h
      const large=len>.46,chip=len<.185
      const n=mobile?(large?9:6):(large?15:chip?7:10)
      const azimuth=tau*gravel(),rise=.43+.37*gravel(),pitch=.49*gravel()-.245
      const color=(chip?1.11:.81)+.34*gravel(),warm=6.15+.73*gravel()+(side<0?3:0)
      const bare=gravel(),dust=(.11+.86*bare)*min(1,.024+2.45*len)
      const squareness=1.96+1.74*gravel()
      const cut=.36+.53*gravel(),lean=.13+.19*gravel()
      const centerH=bank+h*rise*.93
      const top=s.vertex(centre(q)+side*u,centerH,-q,.12+dust*.84,warm,color,color,color)
      let prev,first
      for(let k=0;k<=n;k++){
        let ring
        if(k<n){
          const t=tau*(k+.28*gravel())/n
          const co=cos(t),si=sin(t)
          const plane=pow(pow(abs(co),squareness)+pow(abs(si),squareness),-1/squareness)
          const cleave=smooth((sin(t+azimuth)-cut)*3)
          const r=plane*(.89+.11*gravel()-.21*cleave)
          const flank=(si+co*strike)*r,axis=co*r
          const depth=q+len*axis,offset=max(12.63,u+width*flank)
          const base=apronGrid.sample(depth,offset)
          const tilt=h*(dip*axis+pitch*flank-.12*cleave+.17*(gravel()-.5))
          const crown=centerH+.27*(base-bank)+tilt
          const light=color*(.91+.16*gravel()-.16*cleave)
          const weather=.7+.36*gravel()-.31*cleave
          const add=(a,y,ao,snow)=>{
            const z=q+len*axis*a,x=max(12.63,u+width*flank*a)
            const shade=light*ao
            return s.vertex(centre(z)+side*x,y,-z,snow,warm,shade,shade,shade)
          }
          const lip=lean+.23*gravel()
          ring=[add(.89,min(bank,base)-.36-len*.72,.35,.03),
                add(1,min(crown-.27*h,base+h*(.06+.18*gravel())),.53,.036)]
          if(!chip)ring.push(add(.96-.049*cleave,crown-(lip+.067)*h,.79,.094*dust))
          ring.push(add(.82+.09*gravel(),crown-.137*h,.93,.052+.41*dust*weather))
          if(large||(!chip&&!mobile))ring.push(add(.64+.11*gravel(),crown-.052*h,.99,.084+.66*dust*weather))
          if(large&&!mobile)ring.push(add(.34+.12*gravel(),.4*crown+.6*centerH,1,.13+.71*dust))
          if(!k)first=ring
        }else ring=first
        if(prev){
          const l=side<0?ring:prev,r=side<0?prev:ring
          for(let j=1;j<l.length;j++)s.quad(l[j-1],l[j],r[j-1],r[j])
          s.triangle(l.at(-1),top,r.at(-1))
        }
        prev=ring
      }
      contacts.push({q,u,r:width*1.28+.061,z:len*1.22+.069,alpha:.17+min(.29,len*.66)})
    }
    const fans=mobile?8:19
    for(let i=0;i<fans;i++){
      const q0=start+(i+gravel())*56/fans,wall=narrows(side,q0)
      if(wall<.49)continue
      const len=(.335+gravel()**1.65*1.27)*(.68+.34*wall)
      const root=13.31+gravel()*1.51
      const dip=gravel()*.39-.335,angle=.72*(gravel()-.5)
      const n=mobile?4:6+floor(6*gravel())
      for(let j=0;j<n;j++){
        const scale=len*(j?(.27+.92*gravel())/(1+.88*j):1)
        const q=q0+1.77*(gravel()-.25)*Math.sqrt(j)
        const width=scale*(.41+gravel()*.48),h=scale*(.45+gravel()*.63)
        const u=max(12.68+width,root+.61*width+1.43*(gravel()-.5)-.068*j)
        scree(q,u,scale,width,h,angle+.23*(gravel()-.5),dip+.133*(gravel()-.5))
      }
    }


    // The finest fraction settles at the foot of the main fans.
    if(!mobile){
      const grit=stream(index*347+side*43+274)
      for(let i=0;i<13;i++){
        const q0=start+grit()*56
        if(narrows(side,q0)<.51)continue
        const d=12.92+grit()*1.37
        for(let j=0;j<6;j++){
          const q=q0+2.69*(grit()-.39),u=max(12.82,d+1.04*(grit()-.51))
          const width=.033+.129*grit()**2.26
          scree(q,u,width,width*(.43+.47*grit()),width*(.29+grit()*.72),.58*grit()-.22,-.19)
        }
      }
    }
    const geom=s.build()
    const mesh=new T.Mesh(geom,stoneMat)
    mesh.receiveShadow=!mobile;mesh.castShadow=!mobile
    const contact=grounding(side,start,contacts,apronGrid)
    if(contact)mesh.add(contact)
    return mesh
  }
  const installed=new Map()
  const build=i=>[cliff(-1,i),cliff(1,i)].filter(Boolean)
  function release(pair){
    for(const m of pair){
      walls.remove(m)
      m.traverse(o=>o.geometry?.dispose())
    }
  }
  let next=null,ticket=null
  function clearPending(){
    if(ticket!==null)globalThis.cancelIdleCallback(ticket)
    if(next?.pair)release(next.pair)
    ticket=next=null
  }
  own({dispose(){
    clearPending()
    for(const pair of installed.values())release(pair)
    installed.clear()
  }})
  function moveWalls(distance){
    const first=floor(distance/56)-1,last=first+(mobile?4:6)
    for(const [i,pair] of installed){
      if(i<first||i>last){
        release(pair)
        installed.delete(i)
      }
    }
    for(let i=first;i<=last;i++)if(!installed.has(i)){
      const ready=next?.i===i&&next.pair
      const pair=ready||build(i)
      if(ready)next=null
      for(const m of pair)walls.add(m)
      installed.set(i,pair)
    }
    // A streaming boundary comes every 56 metres. Use an idle interval
    // to prepare exactly one more tile. Seeks can still load directly.
    if(next?.i!==last+1&&globalThis.requestIdleCallback&&globalThis.cancelIdleCallback){
      clearPending()
      next={i:last+1}
      ticket=globalThis.requestIdleCallback(()=>{
        ticket=null
        next.pair=build(next.i)
      },{timeout:1150})
    }
  }

  const stones=[crag(0),crag(1)]
  return {stoneMat,stones,walls,moveWalls}
}
