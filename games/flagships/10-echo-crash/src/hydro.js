import * as T from 'three'
import {V,Kit,mat} from './geo.js'
import {rng} from './config.js'

// Hydro installation in local metres. The bays, chutes and water are transformed together.
const concrete=mat(0xaa9e88,.82),wet=mat(0x746e60,.52),deep=mat(0x383933,.72),
  rust=mat(0xd56527,.53,.28,.112),rustTrim=mat(0x863e24,.61,.31,.046),metal=mat(0x4a4640,.51,.57),
  steel=mat(0xbbbbb7,.33,.63),rail=mat(0xffa413,.44,.38,.12),light=mat(0xffbb51,.22,.06,7)
function industrial(tex){
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})
  m.customProgramCacheKey=()=> 'hydro-1'
  m.onBeforeCompile=s=>{
    s.uniforms.dirt={value:tex}
    s.vertexShader='attribute vec3 surface;varying vec3 surfaceV,pLocal,nLocal;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pLocal=position;nLocal=normal;surfaceV=surface;`)
    s.fragmentShader='uniform sampler2D dirt;varying vec3 surfaceV,pLocal,nLocal;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vec2(abs(nLocal.x)>.7?pLocal.z:pLocal.x, abs(nLocal.y)>.8?pLocal.z:pLocal.y);
      vec3 grain=texture2D(dirt,p*.038).rgb;
      vec3 runoff=texture2D(dirt,p*vec2(.011,.00064)).rgb;
      float stripe=texture2D(dirt,p*vec2(.055,.0014)).g;
      vec3 stains=texture2D(dirt,p*.00131).rgb;
      float erosion=.33*stains.g+.34*runoff.g+.22*stripe+.11*grain.g;
      float pigment=.52+erosion*.65+.26*(grain.b-.48)+.47*(stains.r-.45);
      // Formwork joints, tie holes, capillary marks and damp aggregate at the waterline.
      bool masonry=surfaceV.g<.1&&surfaceV.x>.5;
      vec2 panel=p/vec2(3.,2.1);
      vec2 uv=abs(fract(panel+.05)-.5);
      vec2 edge=smoothstep(.48-fwidth(panel)*.45,.5+fwidth(panel)*.45,uv);
      float holes=1.-smoothstep(.019,.036+length(fwidth(panel)),length(uv-.36));
      if(masonry){
        pigment*=1.-.21*max(edge.x,edge.y)-.26*holes;
        pigment*=1.-.49*smoothstep(.53,.716,erosion);
        vec3 damp=mix(vec3(.38,.47,.29),vec3(.21,.246,.186),stains.r);
        diffuseColor.rgb*=mix(damp,vec3(1.),smoothstep(.0,1.9,pLocal.y+2.*erosion-1.55));
      } else if(surfaceV.g>.3){
        pigment*=1.-.54*smoothstep(.587,.74,erosion);
      }
      diffuseColor.rgb*=max(.16,pigment);
      totalEmissiveRadiance=surfaceV.b*diffuseColor.rgb;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(surfaceV.r+.26*(grain.r-.5),.1,1.);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=surfaceV.g;')
      .replace('#include <normal_fragment_maps>','normal=normalize(normal+(grain-.5)*(masonry?.132:.066));')
  }
  return m
}
function handrail(k,a,b,height=1.07){
  const v=V(...a),u=V(...b),steps=Math.ceil(v.distanceTo(u)/1.87)
  for(let i=0;i<=steps;i++){
    const p=v.clone().lerp(u,i/steps)
    k.box(p.x,p.y+height/2,p.z,.068,height,.068,rail)
  }
  for(const dy of [.06,.51,height])k.beam([a[0],a[1]+dy,a[2]],[b[0],b[1]+dy,b[2]],.065,.074,rail)
}
function lamp(root,map,x,y,z,size=2){
  const m=new T.SpriteMaterial({map,color:0xffa530,opacity:.63,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const s=new T.Sprite(m)
  s.position.set(x,y,z);s.scale.set(size,size*.61,1);root.add(s)
}

// A ballistic sheet accelerates along each spillway. The same flow phase drives
// displacement, lateral breakup and the fine foam filaments in the fragment stage.
function discharge(root,noise,clock,low,sun){
  const sheet=new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{clock,field:{value:noise},sun:{value:sun}},
    vertexShader:`
      varying vec2 flow;varying float jitter;varying vec3 xyz;
      uniform sampler2D field;uniform float clock;
      void main(){
        float f=1.-uv.y;
        vec2 t=vec2(position.x*.012,(f-clock*.371)*.021);
        vec3 n=texture2D(field,t).xyz-.5;
        float scatter=texture2D(field,t*vec2(3.1,2.27)).r-.5;
        jitter=n.r+.45*scatter;
        vec3 p=position;
        p.z+=(.23+3.48*f)*jitter;
        p.y+=(.17+1.91*f)*(n.b+.26*scatter);
        p.x+=f*(n.z*.47+n.g*1.96);
        flow=vec2(position.x,f);
        xyz=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(xyz,1.);
      }`,
    fragmentShader:`
      varying vec2 flow; varying float jitter; varying vec3 xyz;
      uniform sampler2D field;uniform float clock;uniform vec3 sun;
      void main(){
        float f=flow.y;
        vec2 p=vec2(flow.x*.0041,(f-clock*.371)*.019);
        vec3 curl=texture2D(field,p*.65).rgb-.5;
        p.x+=(curl.r+.36*jitter)*.006;
        float clump=texture2D(field,p*vec2(2.4,2.)).r;
        float froth=texture2D(field,p*vec2(6.,3.1)).g;
        float spray=texture2D(field,p*vec2(21.,7.41)).r;
        float ribbon=texture2D(field,p*vec2(3.,.6)).b;
        float column=texture2D(field,vec2(flow.x*.003,.137)).r;
        float textureFoam=smoothstep(.18,.79,.24*clump+.16*froth+.24*spray+.19*ribbon+.17*column+.35*jitter);
        float rim=pow(1.-abs(dot(normalize(cross(dFdx(xyz),dFdy(xyz))),normalize(cameraPosition-xyz))),2.);
        vec3 fill=mix(vec3(.064,.076,.108),vec3(.71,.682,.651),textureFoam);
        fill+=vec3(.28,.23,.175)*rim;
        fill*=mix(.19,.96,smoothstep(.06,.69,f));
        fill*=.76+.36*column;
        float run=texture2D(field,p*vec2(1.49,.35)).r;
        fill*=.57+.74*run;
        fill+=.057*smoothstep(.45,.88,f);
        gl_FragColor=vec4(fill,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})
  for(let i=-1;i<=1;i++){
    const g=new T.PlaneGeometry(11.4,1,low?20:48,low?24:54),a=g.attributes.position
    for(let j=0;j<a.count;j++){
      const f=1-g.attributes.uv.getY(j),u=a.getX(j)
      a.setXYZ(j,i*16.4+u*(1+f*.075),25.9-f*f*29.9,-4.61+f*20.45)
    }
    g.computeBoundingSphere()
    root.add(new T.Mesh(g,sheet))
  }
}

// Instanced spray, in groups with different elevations and drift speeds.
// Noise rolls upward through each lobe; the crown follows a slower current.
function spray(root,field,clock,low){
  const random=rng(8301),n=low?26:49
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  geo.instanceCount=n
  const cloud=[],state=[]
  for(let i=0;i<n;i++){
    const jet=i%3-1,high=i%4===0
    const x=jet*16.4+(random()-.5)*(high?31:18)
    const width=high?15+18*random():9+13*random()
    cloud.push(x,high?random()*15+4:random()*5.6,15.28+random()*(high?4:10),width)
    state.push(random()*113,high?.143:.283,.43+random()*.55,high?.28:.63)
  }
  geo.setAttribute('cloud',new T.InstancedBufferAttribute(new Float32Array(cloud),4))
  geo.setAttribute('state',new T.InstancedBufferAttribute(new Float32Array(state),4))
  const material=new T.ShaderMaterial({uniforms:{field:{value:field},clock},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 cloud,state; uniform float clock; varying vec2 q; varying vec4 look;
      void main(){
        q=uv;look=state;
        float phase=clock*state.w+state.x;
        vec3 p=cloud.xyz+vec3(sin(phase)*2.,sin(phase*.91)*1.42,cos(phase)*2.);
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.xy+=position.xy*cloud.w*vec2(1.,state.z);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 q;varying vec4 look; uniform sampler2D field;uniform float clock;
      void main(){
        vec2 a=(q-.5)*2.;
        float d=dot(a,a);if(d>1.)discard;
        vec2 uv=(q-vec2(.033,.122)*clock*look.w)*.014+look.x*.05;
        vec3 curl=texture2D(field,uv*.68).rgb;
        uv+=curl.xy*.003;
        float pulp=.37*curl.z+.27*texture2D(field,uv*1.74).r+.19*texture2D(field,uv*4.2).g+.17*texture2D(field,uv*9.9).b;
        float edge=smoothstep(.246,.795,pulp+.113-.542*d)*(1.-d);
        vec3 tone=mix(vec3(.119,.153,.21),vec3(.858,.816,.792),pulp+.29*a.y-.126);
        gl_FragColor=vec4(tone,edge*look.y);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})
  const mesh=new T.Mesh(geo,material);mesh.frustumCulled=false;root.add(mesh)
}


// Integrate a bounded turbulent density field along each eye ray. Local metres
// keep the spray anchored to the jet when driving past, including in mirrors.
function fogBanks(scene,rig,noise,clock,sun,low){
  const geometry=new T.BoxGeometry(2,2,2)
  function bank(root,center,radii,opacity,flow,seed){
    const plume=root===rig
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.FrontSide,
      uniforms:{field:{value:noise},clock,lightDir:{value:sun},span:{value:V(...radii)},
        offset:{value:seed},weight:{value:opacity},speed:{value:V(...flow)}},
      defines:{STEPS:low?6:12,JET:plume?1:0},
      vertexShader:`
        varying vec3 entry,localEye,direction;
        uniform vec3 span;
        void main(){
          entry=position;
          localEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
          vec4 w=modelMatrix*vec4(position,1.);
          direction=w.xyz-cameraPosition;
          gl_Position=projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader:`
        uniform sampler2D field;
        uniform vec3 span,speed,lightDir;
        uniform float clock,offset,weight;
        varying vec3 entry,localEye,direction;
        float weather(vec3 p){
          vec3 k=floor(p),v=fract(p);
          v=v*v*(3.-2.*v);
          vec2 a=k.xy+vec2(31.,173.)*k.z+v.xy+.5;
          float first=textureLod(field,a/512.,0.).r;
          float next=textureLod(field,(a+vec2(31.,173.))/512.,0.).r;
          return mix(first,next,v.z);
        }
        void main(){
          // Solve the ellipsoid entry & exit in normalized local coordinates.
          vec3 d=normalize(entry-localEye);
          float b=dot(d,entry),q=b*b+1.-dot(entry,entry);
          if(q<=0.)discard;
          float chord=2.*sqrt(q);
          float delta=chord/float(STEPS);
          float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
          vec3 stepV=d*delta;
          vec3 pos=entry+d*(-b-.5*chord)+stepV*(.32+phase*.36);
          float ds=length(stepV*span);
          vec3 dir=normalize(direction);
          float scatter=pow(max(dot(dir,lightDir),.0),15.);
          vec3 tint=vec3(1.,.705,.411)*(.33*scatter+.025);
          float optical=0.,sunlit=0.;
          for(int i=0;i<STEPS;i++){
            vec3 p=pos*span-clock*speed;
            #if JET == 1
              p*=vec3(.256,.218,.167);
            #else
              p*=vec3(.087,.162,.095);
              p.y+=.43*sin(p.x*1.37+offset)+.6*cos(p.x*1.92+offset);
            #endif
            p+=vec3(offset,offset*.623,offset*.937);
            float broad=weather(p);
            float curl=weather(p.zxy*2.27+broad*1.17+clock*.13);
            float v=.49*broad+.313*curl+.197*weather(p.yzx*4.96+curl-.17*clock);
            float edge=dot(pos,pos);
            #if JET == 1
              float rho=smoothstep(.271,.702,v+.126-.387*edge-.146*pos.y);
              float bright=smoothstep(-.39,.57,pos.y+.68*curl-.31*edge+.61*(v-.56));
            #else
              float rho=smoothstep(.343,.702,v+.066-.337*edge);
              float bright=smoothstep(-.45,.89,pos.y+.75*curl-.37*edge);
            #endif
            float tau=rho*smoothstep(.0,.38,1.-edge)*ds*weight;
            #if JET == 1
              tau*=.12+1.54*weather(p*8.72+vec3(curl*1.58,0.,v*3.));
            #endif
            optical+=tau;
            sunlit+=tau*bright;
            pos+=stepV;
          }
          float coverage=1.-exp(-optical);
          if(coverage<.003)discard;
          float glow=sunlit/optical;
          #if JET == 1
            vec3 color=mix(vec3(.126,.151,.184),vec3(.51,.535,.584),glow);
          #else
            vec3 color=mix(vec3(.073,.086,.114),vec3(.404,.427,.471),glow);
          #endif
          gl_FragColor=vec4(color+tint*(.19+.79*glow),coverage);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(geometry,mat)
    mesh.position.set(...center);mesh.scale.set(...radii)
    root.add(mesh)
  }
  for(let i=-1;i<=1;i++){
    bank(rig,[16.4*i,3.21+i*.41,18.1],[13.9,9.8+Math.sin(i*4)*2.,6.7],.214,[.98,1.88,.6],19.1*i+8)
  }
  bank(rig,[16.4,4.8,20.7],[26,14.6,6.6],.061,[1.79,1.36,.81],28)
  bank(rig,[7,1.,23.3],[36,4.8,5.2],.124,[1.67,.44,.75],174)
  // Pockets of slow-moving valley fog, scaled in world metres.
  bank(scene,[-55,48,-111],[36,12,13],.034,[.63,.16,.19],71)
  bank(scene,[-25,32,-92],[32,13,14],.024,[.56,.24,.24],38)
  bank(scene,[18,8,-121],[42,9,15],.012,[.68,.05,.15],97)
  bank(scene,[86,33,-89],[46,13,16],.024,[-.51,.13,.26],62)
  if(!low){
    bank(scene,[-4,47,-163],[47,10,14],.018,[.84,.16,.25],16)
    bank(scene,[67,11,-61],[27,11,11],.026,[-.65,.17,.26],119)
  }
}

function dam(scene,m,field,clock,foam,low,sun){
  const rig=new T.Group()
  rig.position.set(-61.1,0,-54);rig.rotation.y=.71
  scene.add(rig)
  const k=new Kit()
  k.box(0,15.41,-8.14,60,40,5.6,deep)
  // Gate piers and the sloping toe walls holding the spillways.
  for(let i=0;i<=3;i++){
    const x=(i-1.5)*16.4
    k.box(x,15,-2.79,4.47,40.6,8.55,concrete)
    k.box(x,34.61,-2.32,4.88,.52,8.55,wet)
    k.box(x,35.115,-2.32,4.61,.61,8.28,concrete)
    k.box(x,35.58,-2.32,4.93,.31,8.64,steel)
    k.box(x,15.04,1.69,3.89,39,.46,wet)
    // Trapezoidal section with a mossy slant face.
    const bottom=17.5
    for(const s of [-1,1]){
      const X=x+s*1.64
      k.quad([X,-4,1.68],[X,26,1.68],[X,26,3.3],[X,-4,bottom],concrete)
      k.beam([X,-3,bottom-.45],[X,26,3.3],.17,.24,concrete)
      k.box(x+s*2.07,17,1.68,.16,34,.25,deep)
    }
    k.quad([x-1.65,-4,bottom],[x+1.65,-4,bottom],[x+1.65,26,3.3],[x-1.65,26,3.3],wet)
    k.box(x,25.96,2.13,3.55,.37,2.43,concrete)
    for(let y=5;y<25;y+=5)k.box(x,y,3.35+(26-y)*.473,3.34,.13,.19,deep)
    if(i===3)break
    const c=x+8.2
    k.box(c,32.47,-2.99,12.22,5.38,7.92,concrete)
    k.box(c,32.01,-2.966,12.15,4.23,7.87,wet)
    k.box(c,29.672,-2.62,12.2,.24,6.98,deep)
    k.box(c,34.89,-2.98,12.29,.28,8.32,wet)
    k.box(c,32.82,1.02,12.14,.098,.14,deep)
    k.box(c,29.55,.33,2.9,.21,.43,light)
    lamp(rig,foam,c,29.49,.68,4.8)
    for(let s of [-1,1]){
      k.box(c+5.8*s,14.4,-.2,.32,29.91,.38,metal)
      k.box(c+5.91*s,14.81,-1.18,.18,29.4,1.26,deep)
    }
  }
  for(const side of [-1,1]){
    const x=side*35.25
    k.box(x,15,-3.1,17.4,40,8,concrete)
    k.box(x,34.91,-2.97,17.8,.55,8.66,wet)
    k.box(x,35.45,-2.97,17.78,.55,8.91,concrete)
    for(let j=0;j<5;j++)k.box(side*(27+j*3.87),14,1.09,.17,38,.29,wet)
  }
  handrail(k,[-43.7,35.17,1.73],[43.7,35.17,1.73])
  for(let x=-42;x<43;x+=9.8){
    k.box(x,36.88,1,.095,3.94,.091,steel)
    k.box(x,38.86,1,.6,.31,.54,metal)
    k.box(x,38.83,1.32,.401,.186,.119,light)
    if(!low)lamp(rig,foam,x,38.86,1.39,1.65)
  }
  // Pump conduits bend into the auxiliary plant. Landings and ladder cage carry scale.
  for(const s of [-1,1]){
    const X=s*31.26
    k.box(X,2,4.14,8.4,7.46,8.65,wet)
    k.box(X,5.66,4.19,8.8,.3,8.88,concrete)
    handrail(k,[X-4.27,5.8,8.36],[X+4.27,5.8,8.36])
    for(let z of [2.3,5.7]){
      const x=X+s*(z-2)
      k.beam([x,5.33,z],[x,15.03,z],1.33,1.33,steel,true)
      for(let y=6;y<15;y+=2.32)k.beam([x,y,z],[x,y+.12,z],1.56,1.56,metal,true)
      for(let j=0;j<6;j++){
        const p=t=>[x+s*(1-Math.cos(t*Math.PI/12)),15+Math.sin(t*Math.PI/12),z]
        k.beam(p(j),p(j+1),1.334,1.334,steel,true)
      }
      k.beam([x+s,16,z],[X+s*12,16,z],1.326,1.326,steel,true)
      const outlet=X+s*11.79
      k.beam([outlet,16,z],[outlet,1.45,z],1.35,1.35,steel,true)
      for(const y of [3,7.35,11.57,15.49])k.beam([outlet,y,z],[outlet,y+.159,z],1.58,1.58,metal,true)
      k.box(outlet,1.07,z,2.21,2.16,2.34,wet)
    }
    for(let y of [17.1,27.71]){
      k.box(X,y,2.45,8,.22,3.29,metal)
      handrail(k,[X-3.91,y+.11,4.02],[X+3.91,y+.11,4.02])
    }
    for(const d of [-.38,.38])k.box(X+d,20.75,4.22,.069,29.9,.069,rail)
    for(let y=6;y<35;y+=.53)k.box(X,y,4.23,.82,.058,.058,metal)
  }
  k.mesh(rig,m)
  discharge(rig,field,clock,low,sun)
  fogBanks(scene,rig,field,clock,sun,low)
  spray(rig,field,clock,low)
}
function tower(scene,m,foam,low,race){
  const rig=new T.Group(),k=new Kit()
  rig.position.set(race?59:33.86,0,race?25:25.2);rig.rotation.y=.06;rig.scale.y=.857
  scene.add(rig)
  for(const x of [-8.73,8.73]){
    k.box(x,1.29,0,4.22,3.3,10.81,wet)
    k.box(x,2.82,0,4.36,.29,11.1,concrete)
    k.box(x,2.99,0,4.51,.123,11.12,metal)
    for(const s of [-1,1]){
      k.beam([x+.88*s,3.04,4.27*s],[x,15.2,.74*s],1.58,1.48,rust)
      for(const side of [-1,1]){
        k.beam([x+side*.844+.88*s,3.04,4.27*s],[x+side*.844,15.2,.74*s],.135,1.68,rustTrim)
        handrail(k,[x+side*1.74,3.06,0],[x+side*1.74,3.06,s*5.37])
      }
      for(let t of [.04,.19,.49,.735,.948]){
        const y=3.04+12.16*t,z=s*(4.27-3.53*t)
        k.box(x+.88*s*(1.-t),y,z,1.96,.135,1.86,rustTrim,[s*-.264,0,0])
        if(!low)for(let p=-.72;p<=.75;p+=.36)k.box(x+.88*s*(1.-t)+p,y+.18,z+s*.797,.073,.073,.092,metal)
      }
      handrail(k,[x-1.74,3.06,5.37*s],[x+1.74,3.06,5.37*s])
      k.box(x,1.55,5.43*s,.54,.8,.18,metal)
      k.box(x,1.59,5.56*s,.35,.48,.09,rail)
    }
    const X=x-1.12
    for(const s of [-1,1])k.beam([X+s*.39,3.06,5.14],[X+s*.39,16.64,1.48],.056,.056,rail)
    for(let j=0;j<41;j++)k.box(X,3.11+.334*j,5.13-.09*j,.831,.054,.076,metal)
    for(let y of [7.7,12.13]){
      const z=5.86-.269*(y-3.06)
      k.box(X,y,z,1.93,.153,1.48,rustTrim)
      handrail(k,[X-.88,y,z+.69],[X+.88,y,z+.69],.958)
      for(let s of [-1,1])handrail(k,[X+s*.88,y,z+.69],[X+s*.88,y,z-.72],.958)
    }
    for(let j=0;j<11;j++){
      k.box(x-.73,.17+.268*j,8.6-j*.298,1.1,.123,.333,metal)
    }
    for(const s of [-1,1]){
      const a=x-.73+.545*s
      k.beam([a,.89,8.6],[a,3.8,5.34],.06,.063,rail)
      k.beam([a,.041,8.6],[a,2.83,5.34],.103,.111,rustTrim)
      for(let j=0;j<11;j+=3)k.box(a,.53+.268*j,8.6-j*.298,.065,.91,.065,rail)
    }
  }
  k.box(0,15.46,0,23,1.86,3.78,rust)
  for(let y of [14.51,16.41])k.box(0,y,0,23.43,.158,4.21,rustTrim)
  for(let x=-11.34;x<11.7;x+=1.31){
    k.box(x,15.46,1.93,.077,1.89,.221,rustTrim)
    for(let y of [14.77,16.15])k.box(x,y,2.06,.085,.099,.061,metal)
  }
  for(let x=-9;x<=9;x+=3.6){
    k.box(x,14.37,1,.8,.103,.56,light)
    k.box(x,14.3,1.14,.71,.091,.42,light)
    lamp(rig,foam,x,14.19,1.38,2.11)
  }
  handrail(k,[-11.58,16.5,2.04],[11.58,16.5,2.04],.89)
  handrail(k,[-11.58,16.5,-2.04],[11.58,16.5,-2.04],.89)
  const x=5.63
  k.box(x,16.99,0,6.98,.98,4.05,wet)
  k.box(x,17.47,0,7.08,.085,4.15,metal)
  k.box(x,18.41,0,6.94,1.92,3.99,mat(0x564838,.13,.61,.36))
  k.box(x,19.49,0,7.54,.27,4.42,metal)
  k.box(x,19.64,0,7.61,.084,4.49,steel)
  for(let s of [-1,1]){
    for(let i=0;i<=7;i++)k.box(x-3.47+i*.991,18.46,2.023*s,.082,1.99,.081,metal)
    for(let i=0;i<7;i++){
      const X=x-2.984+i*.991
      k.box(X,18.46,2.003*s,.863,1.84,.024,mat(i%3?0x997354:0xdb9854,.13,.34,i%3?.24:.89))
      k.box(X,19.02,2.032*s,.713,.041,.034,light)
    }
    for(let i=0;i<=4;i++)k.box(x+3.487*s,18.46,i-2,.084,1.99,.081,metal)
  }
  for(let h of [22.1,23.47])k.box(x+1.86,19.64+(h-19.64)/2,h-22.2,.07,h-19.64,.065,metal)
  k.mesh(rig,m)
}
function viaduct(scene,m){
  const k=new Kit(),pos=x=>[x,27.2+.157*x,-135+Math.sin(x*.015)*15]
  for(let i=-5;i<6;i++){
    const x=i*35+4,y=pos(x)[1],z=pos(x)[2]
    k.box(x,y/2-8,z,3.91,y+15,7.1,concrete)
    for(const s of [-1,1]){
      k.box(x+s*1.64,y/2-8,z,.581,y+15,7.58,wet)
      const v=t=>{const q=pos(x+s*t*12.3);q[1]-=1.3+6.3*(1-t)**2;return q}
      for(let j=0;j<7;j++){
        const a=v(j/7),b=v((j+1)/7)
        for(let side of [-1,1])k.quad([a[0],a[1],a[2]+3.6*side],[b[0],b[1],b[2]+3.6*side],[b[0],pos(b[0])[1],b[2]+3.6*side],[a[0],pos(a[0])[1],a[2]+3.6*side],concrete)
      }
    }
    for(let j=0;j<5;j++){
      const a=pos(x+j*7),b=pos(x+j*7+7)
      k.beam(a,b,2.2,8.7,concrete)
      k.beam([a[0],a[1]+1.19,a[2]+4.27],[b[0],b[1]+1.19,b[2]+4.27],.57,.34,wet)
      k.beam([a[0],a[1]+1.52,a[2]+4.22],[b[0],b[1]+1.52,b[2]+4.22],.095,.109,rail)
      k.box(a[0],a[1]+1.27,a[2]+4.23,.112,.54,.145,wet)
    }
    k.box(x,y+2.85,z+4.07,.102,3.61,.108,steel)
    k.box(x,y+4.61,z+4.01,.437,.21,.352,light)
  }
  k.mesh(scene,m,false)
}
export function hydro(scene,m,noise,clock,foam,low,sun=V(.218,.234,-1).normalize(),race=false){
  const aged=industrial(noise)
  dam(scene,aged,noise,clock,foam,low,sun)
  tower(scene,aged,foam,low,race)
  viaduct(scene,aged)
}
