import * as T from 'three'
import {V} from './geo.js'
export function road(scene,texture,sun,low){
  const rt=new T.WebGLRenderTarget(720,405,{type:low?T.UnsignedByteType:T.HalfFloatType})
  const virtual=new T.PerspectiveCamera(),v=V(),clip=new T.Plane(V(0,1,0),-.008)
  const car=new T.Vector4()
  const mat=new T.MeshStandardMaterial({roughness:.68})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{grit:{value:texture},mirror:{value:rt.texture},car:{value:car},sun:{value:sun}})
    s.vertexShader='varying vec3 street;varying vec4 proj;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n street=(modelMatrix*vec4(position,1.)).xyz;proj=gl_Position;')
    s.fragmentShader=`
      varying vec3 street; varying vec4 proj;
      uniform vec4 car;uniform sampler2D grit;uniform sampler2D mirror;uniform vec3 sun;
      float line(float q,float width) {float aa=min(1.,fwidth(q))*.51;return 1.-smoothstep(width-aa,width+.001+aa,abs(q));}
    `+s.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=street.xz;
      float x=abs(p.x),z=p.y;
      float rim=length(min(vec2(0.),vec2(x-32.,z-34.)))-20.;
      if(x>=32.)rim=14.-z;
      if(z>=34.)rim=12.-x;
      rim=min(rim,z+19.);
      vec3 chips=texture2D(grit,p*.14).rgb-.5;
      vec3 aggregate=texture2D(grit,p*vec2(.043,.063)).rgb-.5;
      vec2 film=texture2D(grit,p*vec2(.006,.014)).rg-.5;
      vec3 strata=texture2D(grit,p*vec2(.0016,.0042)).rgb-.5;
      float scale=texture2D(grit,p*.00047).b;
      float lanePolish=exp(-pow(abs(x-1.24)*2.48,2.))+.52*exp(-pow(abs(x-3.64)*2.6,2.));
      float wet=smoothstep(.451,.68,scale*.77+.09+strata.x*.56+.25*film.r+.21*aggregate.b+.16*chips.g-.06*lanePolish);
      float gritMask=.83+.42*chips.r+.24*aggregate.r+.25*strata.b;
      vec3 bitumen=vec3(.036,.042,.052)*gritMask*(1.-.53*wet-.22*lanePolish);
      float stripes=line(rim-2.,.097);
      stripes+=line(rim-2.44,.026);
      float lane=line(x-4.85,.076)*step(mod(z,6.),3.)*smoothstep(20.,32.,z);
      float track=length(vec2(x-26.,max(0.,26.-z)))-26.;
      if(x>26.)track=-z;
      float split=line(track,.096)*step(mod(z+x,4.),2.45)*(1.-smoothstep(77.5,78.1,z));
      float center=line(z-3.4,.065)+line(z+2.4,.065);
      center*=step(mod(x,7.),3.5)*step(z,10.);
      float grid=line(z-78.,.075)*line(x-2.6,.7)+line(x-3.23,.061)*line(z-78.,2.9);
      float worn=smoothstep(.0,.52,gritMask-.43+aggregate.g*.69+film.r*.22);
      vec3 base=mix(bitumen,vec3(.79,.76,.67),clamp(stripes+lane+center+grid,0.,1.)*worn);
      base=mix(base,vec3(.95,.456,.052),split*worn);
      float soil=smoothstep(-.36,.13,-rim+chips.b*.48);
      float river=step(z,-19.35);
      if(river>.5){soil=0.;wet=.85;base=vec3(.018,.056,.066);}
      diffuseColor.rgb=mix(base,vec3(.085,.096,.048)*(.83+strata.g+chips.r),soil);
      wet*=1.-soil;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.87,.35,wet);')
      .replace('#include <normal_fragment_maps>','normal=normalize(normal+chips*(.21-.17*wet));')
      .replace('#include <opaque_fragment>',`
        vec2 st=proj.xy/proj.w*vec2(.5,-.5)+.5;
        vec3 ray=normalize(cameraPosition-street);
        float graze=pow(1.-ray.y,3.);
        float amt=(.012+.364*wet+.105*graze)*(1.-soil);
        vec2 delta=(chips.xy+.55*strata.xy)*vec2(.016,.069)*(1.18-1.04*wet);
        delta+=river*vec2(strata.g*.011,chips.r*.034+.021*sin(p.y*4.1+strata.b));
        vec3 reflected=texture2D(mirror,st+delta).rgb;
        vec3 sheen=texture2D(mirror,st-delta*.66).rgb;
        vec3 ref=reflect(-ray,vec3(0.,1.,0.));
        float glint=exp(-dot((ref.xz-sun.xz)*vec2(25.,12.),(ref.xz-sun.xz)*vec2(25.,12.)))*exp(-abs(ref.y-sun.y)*3.5);
        vec3 glow=vec3(1.,.42,.123)*glint*(1.06+chips.x+1.64*aggregate.g+strata.r);
        outgoingLight*=.515+.416*chips.g+.339*aggregate.b+.168*film.g;
        outgoingLight=mix(outgoingLight,reflected*.68+sheen*.32+glow,amt);
        float shoulder=smoothstep(6.55,12.,x)*smoothstep(17.,33.,z);
        outgoingLight*=1.-.25*shoulder*(.81+strata.g);
        outgoingLight*=1.-.38*(1.-wet)*smoothstep(.0,1.,aggregate.g+.38+chips.r);
        // Bright lenses scatter through the thin film of water toward the camera.
        vec2 off=p-car.xy;
        float across=abs(dot(off,car.wz));
        float aft=dot(off,vec2(-car.z,car.w));
        vec2 axis=vec2(-car.z,car.w);
        float viewRear=max(0.,dot(axis,ray.xz));
        float dy=aft-2.31;
        float dx=across-.527;
        float streak=exp(-15.*dx*dx-1.3*dy*dy)*smoothstep(-.18,.19,dy)*viewRear;
        outgoingLight+=vec3(.52,.001,.003)*streak*(.34+.73*wet)*max(0.,.46+aggregate.g+chips.b);
        if(river>.5)outgoingLight=mix(outgoingLight,vec3(.015,.069,.075),.46);
        #include <opaque_fragment>`)
  }
  const obj=new T.Mesh(new T.PlaneGeometry(600,530).rotateX(-Math.PI/2),mat)
  obj.receiveShadow=true;scene.add(obj)
  return {rt,obj,reflect(renderer,cam,hero){
    car.set(hero.x,hero.z,Math.sin(hero.a),Math.cos(hero.a))
    const h=cam.position.y
    virtual.copy(cam);virtual.position.y=-h
    cam.getWorldDirection(v);v.y*=-1
    virtual.up.set(-cam.up.x,cam.up.y,-cam.up.z)
    virtual.lookAt(v.add(virtual.position))
    renderer.clippingPlanes=[clip];obj.visible=false
    renderer.setRenderTarget(rt);renderer.render(scene,virtual)
    renderer.setRenderTarget(null);obj.visible=true;renderer.clippingPlanes=[]
  }}
}

