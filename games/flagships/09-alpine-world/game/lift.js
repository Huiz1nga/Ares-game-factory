import {terrain,centre,baseY} from './src/course.js'

// X runs along the haul rope, +Z faces the summit. Each crossing stays in
// its own frame, including during replay cuts and reversals. Metres, seconds.
// A planar gallery only sees a hemisphere. Record the outward sector once
// during the loading rehearsal. Reconstructing the view from linear depth
// gives parallax close to the facade, without another draw pass during play.
export function facadeProbe(T,eye,yaw,width,aspect=1.64){
  const camera=new T.PerspectiveCamera(104,aspect,.33,3850)
  camera.position.fromArray(eye)
  camera.lookAt(eye[0]+Math.sin(yaw),eye[1],eye[2]+Math.cos(yaw))
  camera.updateMatrixWorld(true)
  const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const units={
    glassViewport:{value:view},glassColor:{value:null},glassDepth:{value:null},glassReady:{value:0}
  }
  let target
  function record(renderer,scene){
    if(target)return
    const height=Math.round(width/aspect)
    const half=renderer.extensions.has('EXT_color_buffer_float')
    target=new T.WebGLRenderTarget(width,height,{
      type:half?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:true,
      minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,
      depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)
    })
    renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera)
    units.glassColor.value=target.texture;units.glassDepth.value=target.depthTexture;units.glassReady.value=1
  }
  function release(){
    target?.dispose();target=null
    units.glassColor.value=units.glassDepth.value=null;units.glassReady.value=0
  }
  const fragment=`
    uniform mat4 glassViewport;
    uniform float glassReady;
    uniform sampler2D glassColor,glassDepth;
    vec4 localScene(vec3 pos,vec3 direction){
      vec4 p=glassViewport*vec4(pos,1.);
      vec4 r=glassViewport*vec4(direction,0.);
      vec2 ray=r.xy/max(.014,r.w);
      vec2 delta=clamp(p.xy-ray*p.w,vec2(-2.45),vec2(2.45));
      vec2 start=.5+.5*ray;
      // Estimate the hit on the reflected scene, then reproject from the
      // actual pane. Limit parallax across depth edges and around holes.
      vec2 uv=start+.016*delta;
      float depth=texture2D(glassDepth,uv).r;
      float k=clamp(3.030303-3.030043*depth,0.,.16);
      uv=start+.5*delta*k;
      float fine=texture2D(glassDepth,uv).r;
      float k2=clamp(3.030303-3.030043*fine,0.,.16);
      uv=start+.5*delta*(k+clamp(k2-k,-.014,.014));
      vec2 crop=abs(uv-.5);
      float w=(1.-smoothstep(.432,.495,max(crop.x,crop.y)))*smoothstep(.161,.485,r.w);
      vec3 color=texture2D(glassColor,uv,.462).rgb;
      return vec4(color,w*glassReady);
    }
  `
  return {record,release,fragment,units}
}

export function chairlift(T,scene,mobile=false,rockTex=null){
  const {min,max,abs,sin,cos,PI,hypot,atan,sqrt}=Math
  const red=0xef3922,edging=0xa31b17,soot=0x212d39,iron=0x495464,zinc=0xa4acac,
    ivory=0xffefd5,snow=0xe5effc,bronze=0xb28758,rubber=0x131620
  const concrete=[.89,0,-2],timber=[.75,0,-3],enamel=[.35,.31,-4]
  const coat=[.34,.25,0],steel=[.43,.51,0],lamp=[.53,.02,1.86],tint=[.13,.41,-1]
  const lane=2.61,turn=22.1,bay=8.12,yaw=atan(.245),cx=cos(yaw),sx=sin(yaw)
  // One solid batch per span. The finish interpolator carries roughness,
  // metallic response and lamp flux. Negative flux denotes smoked glazing.
  const dusk={value:0}
  const solid=new T.MeshStandardMaterial({vertexColors:true})
  // Repeatable aggregate, brushed metal and sawn grain. One tile carries
  // roughness, abrasion and slope in four packed linear channels. UVs are
  // projected in local metres so the timber and aggregate never swim.
  function grain(){
    const size=mobile?128:256,pixels=new Uint8Array(size*size*4)
    let seed=722195
    const h=new Float32Array(size*size)
    for(let j=0;j<h.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      h[j]=seed/4294967296
    }
    const at=(x,y)=>h[(x&(size-1))+size*(y&(size-1))]
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(x+size*y)*4
      pixels[i]=255*at(x,y)
      pixels[i+1]=127+112*(at(x+1,y)-at(x-1,y))
      pixels[i+2]=127+112*(at(x,y+1)-at(x,y-1))
      pixels[i+3]=255*(.26*at(x,y)+.29*at(x,y-1)+.3*at(x,y+1)+.15*at(x,y+2))
    }
    const m=new T.DataTexture(pixels,size,size,T.RGBAFormat)
    m.wrapS=m.wrapT=T.RepeatWrapping;m.magFilter=T.LinearFilter
    m.minFilter=T.LinearMipmapLinearFilter;m.generateMipmaps=true;m.anisotropy=4
    m.needsUpdate=true
    return m
  }
  solid.liftGrain=grain()
  solid.onBeforeCompile=s=>{
    s.uniforms.liftDusk=dusk;s.uniforms.liftMap={value:solid.liftGrain}
    s.vertexShader='attribute vec3 finish;varying vec3 coat;varying vec3 liftP;varying vec3 faceN;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=finish;liftP=position;faceN=normal;')
    s.fragmentShader='varying vec3 coat;varying vec3 liftP;varying vec3 faceN;uniform float liftDusk;uniform sampler2D liftMap;\n'+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float u=dot(liftP.xz,vec2(1.,1.)), h=liftP.y;
        float side=step(.71,abs(faceN.y));
        vec2 uv=mix(vec2(u,h),liftP.xz,side);
        float wood=1.-step(.49,abs(coat.z+3.));
        vec2 proj=mix(uv,vec2(uv.x+.009*sin(h*2.25+u*3.87)+.004*cos(u*14.+h*4.7),h*.042),wood);
        vec4 rough=texture2D(liftMap,proj*.0126);
        vec4 grain=texture2D(liftMap,proj*vec2(.583,.396));
        vec4 grime=texture2D(liftMap,proj*vec2(.054,.036));
        float pores=grain.r-.5;
        float pattern=(rough.a-.5)*.36+(grime.r-.5)*.23+(grain.a-.5)*.46;
        roughnessFactor=clamp(coat.x+.18*pattern+.125*pores,.083,1.);`)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=coat.y;')
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 bump=vec3(grain.gb-.5,0.)+.51*vec3(grime.gb-.5,0.);
        float relief=mix(.065,.23,step(coat.z,-1.5)*step(-3.47,coat.z));
        normal=normalize(normal+relief*mix(bump,vec3(bump.x*.76,bump.y*.14,0.),wood));`)
      .replace('#include <opaque_fragment>',`

        if(coat.z < -1.5){
          if(coat.z < -4.5){
            // Drift cap under direct sun with a powder fringe.
            float shade=smoothstep(10.09,10.61,h+.19*pattern);
            outgoingLight*=.952+.113*shade+.19*pattern+.098*pores;
          }else if(coat.z < -3.5){
            float frost=smoothstep(10.005,10.167,h-2.091*step(11.,h)+pattern*.116);
            float leak=.11*smoothstep(9.01,9.37,h);
            float stripe=exp(-11.92*abs(h-9.93)+.12*pattern);
            outgoingLight*=.69+leak+.284*pattern+.085*pores;
            outgoingLight+=vec3(.041,.027,.017)*stripe;
            outgoingLight*=1.-.53*exp(-8.74*abs(h-10.134));
            outgoingLight+=vec3(.024,.0012,.0008)+vec3(.1,.116,.142)*frost;
          }else if(coat.z < -2.5){
            float sunshade=smoothstep(3.85,4.62,h)*(1.-smoothstep(7.77,9.04,h-2.06*step(6.,liftP.z)));
            float shine=liftP.z>6.?exp(-.83*abs(h-10.14)-.91*abs(liftP.x-24.12)):exp(-.71*abs(h-7.74)-.9*abs(liftP.x-25.61));
            outgoingLight*=.71+.36*sunshade+.94*pattern+.16*pores;
            outgoingLight+=diffuseColor.rgb*vec3(.99,.49,.12)*(.147*sunshade+.54*shine)*(.88+pattern);
          }else{
            // Concrete lifts, recessed tie sockets, bleed marks and trickles
            // below each shutter joint. Fade narrow features below a pixel.
            float px=max(.003,fwidth(u)+fwidth(h));
            vec2 grid=(uv+vec2(.673,.044))/vec2(1.37,1.11);
            vec2 joint=abs(fract(grid+.5)-.5);
            vec2 offset=(abs(fract(grid)-.5)-vec2(.357,.329))*vec2(1.37,1.11);
            float seam=1.-smoothstep(.001,.011+px*.5,min(joint.x,joint.y));
            float hole=1.-smoothstep(.016,.023+px*.36,length(offset));
            float stain=exp(-112.*abs(offset.x)-5.4*abs(offset.y));
            float alcove=smoothstep(.028,1.266,h)*(1.-smoothstep(2.63,3.45,h));
            float ao=.71+.22*alcove+.086*smoothstep(-1.7,.3,h);
            ao*=1.-(.27*seam+.68*hole+.115*stain)*(1.-side)*(1.-smoothstep(.018,.123,px));
            float inclusions=smoothstep(.84,.97,grain.r);
            outgoingLight*=vec3(.936,.956,1.)*ao*(.966+.61*pattern+.19*pores-.4*inclusions);
            float wall=1.-smoothstep(.2,1.,abs(liftP.x-15.36));
            float wash=exp(-2.08*min(abs(liftP.z-2.6),abs(liftP.z+3.83))-1.84*abs(h-2.2));
            outgoingLight+=vec3(.36,.137,.038)*wall*wash;
          }
        }else if(coat.z < -.5){
          vec3 r=inverseTransformDirection(reflect(normalize(-vViewPosition),normal),viewMatrix);
          float a=atan(r.x,r.z);
          float ridge=smoothstep(.045,.184,r.y+.052*cos(7.*a)+.04*sin(17.*a));
          outgoingLight=.41*outgoingLight+mix(vec3(.022,.024,.042),vec3(.053,.112,.203),ridge)*(.62-.46*liftDusk);
        }else {
          outgoingLight*=.979+.209*pattern;
          outgoingLight+=diffuseColor.rgb*coat.z*(1.27+.52*liftDusk);
        }
        if(h>0.){
          // Approximate the stationary fluorescent strips with light lobes
          // local to the ceiling and side rails. No extra real-time lights.
          if(liftP.x>15.61&&liftP.x<27.39&&abs(liftP.z)<5.346&&h>.02&&h<3.199&&abs(coat.z+2.)>.31&&coat.z> -4.){
            float wall=exp(-1.52*abs(h-2.73));
            float task=.36+.27*cos(liftP.z*5.2+liftP.x*4.71);
            outgoingLight+=vec3(.97,.473,.112)*(diffuseColor.rgb+.032)*(.17+wall+task*.51);
          }
          if(liftP.x>11.38&&liftP.z>6.21&&liftP.z<13.96&&h>4.77&&h<11.159){
            
            float ceiling=exp(-1.78*abs(h-10.42));
            float menuLight=exp(-1.71*abs(liftP.z-7.96)-1.376*abs(h-8.79));
            // The metal skins on the turnstiles catch narrow lines of
            // reflected fluorescent light. Darken joints and floor contacts.
            vec3 q=abs(liftP-vec3(19.263,5.479,8.25));
            float gx=abs(fract((liftP.x-17.104)/1.426+.5)-.5)*1.426;
            float seat=min(abs(liftP.x-14.026),abs(liftP.x-20.338));
            float gate=1.-smoothstep(2.18,2.51,q.x);
            float contact=length(max(vec2(gx-.103,q.z-.659),vec2(0.)));
            float floorAO=1.-.79*gate*exp(-5.8*contact);
            floorAO*=1.-.77*exp(-3.88*length(max(vec2(seat-1.218,abs(liftP.z-11.32)-.23),vec2(0.))));
            floorAO*=1.-.56*exp(-8.8*abs(liftP.z-12.81))*smoothstep(11.661,12.62,liftP.z);
            vec3 m=normalize(vViewPosition);
            vec3 reflected=inverseTransformDirection(reflect(-m,normal),viewMatrix);
            float env=.74*smoothstep(.16,.76,reflected.y)+.079;
            float reflection=.021+env+.42*pow(max(0.,cos(reflected.y*15.21)),8.);
            outgoingLight+=coat.y*reflection*vec3(.361,.339,.259)*gate*exp(-abs(h-5.58)-.89*q.z);
            outgoingLight+=vec3(1.,.663,.329)*(diffuseColor.rgb+.031*coat.y)*(.119+.74*ceiling+.39*menuLight);
            if(abs(h-4.91)<.026){
              vec2 tile=abs(fract(liftP.xz/.68)-.5);
              float seam=smoothstep(.479,.497,max(tile.x,tile.y));
              outgoingLight+=vec3(.043,.052,.063)*(1.+pattern)*env;
              outgoingLight*=floorAO*(1.-.51*seam);
            }
            if(liftP.z>13.52&&liftP.x>21.812&&wood>.5){
              float strip=abs(fract((liftP.x-21.807)*7.826)-.5);
              float runoff=sin(liftP.x*83.7+pattern*.846)*.066+.127*grime.a;
              float edge=.493*exp(-1.44*abs(h-10.933))+.319*exp(-1.195*abs(h-4.965));
              float darken=smoothstep(.347,.469,strip);
              outgoingLight*=.847+.781*pattern+.78*runoff-.36*darken-edge;
              float underSign=smoothstep(22.461,22.762,liftP.x)*(1.-smoothstep(25.344,25.79,liftP.x))*smoothstep(6.935,7.361,h)*(1.-smoothstep(9.529,10.046,h));
              outgoingLight*=1.-.233*underSign;
              outgoingLight+=vec3(.29,.148,.046)*exp(-2.182*abs(h-10.481)-1.59*abs(liftP.x-24.21));
            }
          }
          if(liftP.x>14.36&&liftP.x<27.41&&h>4.02&&h<9.085){
            float ab=abs(liftP.z);
            float wall=exp(-1.08*abs(ab-4.42));
            float radial=abs(length(vec2(liftP.x-22.1,ab))-2.36);
            float halo=exp(-1.26*radial);
            float strip=exp(-2.24*abs(h-8.393))*wall+.149*halo;
            outgoingLight+=vec3(1.,.556,.253)*(diffuseColor.rgb+.11*coat.y)*(.106+1.94*strip);
            outgoingLight+=vec3(.096,.063,.028)*coat.y*(.57+.85*halo);
          }
        }else{
          float tooth=abs(dot(normalize(vViewPosition),normal));
          float rim=pow(max(0.,1.-tooth),3.);
          outgoingLight+=vec3(.146,.108,.059)*coat.y*(.53+.292*sin(u*6.86)+2.61*rim);
          outgoingLight+=vec3(.205,.186,.15)*rim*step(.18,coat.y);
        }
        #include <opaque_fragment>`)
  }

  // Shared landscape reflection for moving curved windows and flat glazing.
  // The panoramic panes have a neutral blue smoker tint and a darker frit at
  // the rim. The cabins behind the station wall remain independently visible.
  // Reproject the same polar height field that draws the cirque. Each texel
  // stores the nearest visible radial UV and a coverage weight. This avoids
  // both a second scene pass and a frozen picture on a moving, curved shell.
  function reflectedCirque(){
    if(!rockTex)return null
    const mountain=scene.children.find(m=>m.material?.map===rockTex)
    const samples=mountain?.geometry.attributes.position
    if(!samples)return null
    // Uniform polar rows, ordered in increasing radius.
    let n=1
    const radius=i=>hypot(samples.getX(i),samples.getZ(i))
    while(n<samples.count&&radius(n)<radius(0)+1)n++
    if(samples.count%n||n<32)return null
    const rows=samples.count/n,levels=mobile?72:144,bytes=new Uint8Array(n*levels*4)
    for(let i=0;i<n;i++){
      let peak=-1,top=-1
      for(let j=0;j<rows;j++){
        const k=i+j*n,grade=(samples.getY(k)*mountain.scale.y-13)/radius(k)
        const row=(grade+.425)*levels
        for(let p=top+1;p<=min(levels-1,Math.floor(row));p++){
          const base=(i+p*n)*4
          const v=(j-(row-p)/(row-peak))/(rows-1)
          bytes[base]=max(0,min(255,Math.round(v*255)))
          bytes[base+1]=255
        }
        top=max(top,Math.floor(row))
        peak=row
      }
    }
    const projection=new T.DataTexture(bytes,n,levels,T.RGBAFormat)
    projection.magFilter=T.LinearFilter;projection.minFilter=T.LinearMipmapLinearFilter
    projection.generateMipmaps=true;projection.needsUpdate=true
    return projection
  }
  const windowGlass=new T.MeshStandardMaterial({color:0x213043,metalness:.18,roughness:.102,transparent:true,opacity:.41,depthWrite:false})
  windowGlass.ridgeLookup=reflectedCirque()
  windowGlass.cirqueMap=rockTex
  const facets=[]
  if(!mobile){
    const spot=(x,y,z,angle)=>facadeProbe(T,[centre(58)+cx*x+sx*z,y-20.5,-58+cx*z-sx*x],yaw+angle,1024)
    const front=spot(18.47,7.612,14.468,.11)
    const side=spot(10.532,7.244,10.22,-1.821)
    facets.push(front,side)
  }
  windowGlass.userData.facets=facets
  windowGlass.onBeforeCompile=s=>{
    if(facets.length){
      Object.assign(s.uniforms,facets[0].units)
      for(const [k,u] of Object.entries(facets[1].units)) s.uniforms[k.replace("glass","flank")]=u
      const other=facets[1].fragment.replaceAll("glass","flank").replace("localScene","sideScene")
      s.fragmentShader="#ifndef USE_INSTANCING\n"+facets[0].fragment+other+"\n#endif\n"+s.fragmentShader
    }
    s.uniforms.liftDusk=dusk
    s.uniforms.liftCirque={value:rockTex||solid.liftGrain}
    s.uniforms.liftLookup={value:windowGlass.ridgeLookup||solid.liftGrain}
    s.uniforms.liftGate={value:new T.Vector2(centre(58),-58)}
    s.vertexShader='varying vec3 glassP;varying float bayLight;uniform vec2 liftGate;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      glassP=position;
      bayLight=0.;
      #ifdef USE_INSTANCING
        vec2 offset=instanceMatrix[3].xz-liftGate;
        bayLight=smoothstep(12.,19.,dot(vec2(.9713,-.238),offset))*(1.-smoothstep(8.,15.,abs(offset.y)));
      #endif`)
    s.fragmentShader='varying vec3 glassP;varying float bayLight;uniform float liftDusk;uniform sampler2D liftLookup;uniform sampler2D liftCirque;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r=inverseTransformDirection(reflect(normalize(-vViewPosition),normal),viewMatrix);
      float a=atan(r.x,-r.z);
      float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      // Fold the short unseen rear sector into the existing backdrop.
      float u=.5+sign(a)*min(abs(a),1.518*(3.141593-abs(a)))*.2083333;
      float grade=r.y/max(length(r.xz),.01);
      vec2 distant=texture2D(liftLookup,vec2(u,grade+.425)).rg;
      vec3 stone=texture2D(liftCirque,vec2(u,distant.x/max(.03,distant.y))).rgb;
      vec3 peak=mix(vec3(.013,.021,.036),stone,.54);
      float edge=cos(a*65.)*.013+cos(141.*a)*.009+.016*sin(a*16.)+.005*sin(422.*a);
      float grove=(1.-smoothstep(-.074,-.069,grade-edge))*smoothstep(-.24,-.16,grade);
      vec3 alpine=mix(peak,vec3(.014,.024,.038),grove);
      vec3 sky=mix(vec3(.501,.382,.258),vec3(.065,.131,.267),smoothstep(.103,.53,r.y));
      vec3 vista=mix(sky,alpine,smoothstep(.17,.79,distant.y));
      vista=mix(vista,vec3(.154,.179,.214),1.-smoothstep(-.34,-.16,r.y));
      vec3 sunset=vec3(3.1,1.43,.47)*pow(max(dot(r,normalize(vec3(-.505,.149,-.85))),0.),466.);
      float peripheral=0.;
      if(glassP.y<0.){
        float border=min(-1.985-glassP.y,glassP.y+3.516);
        peripheral=1.-smoothstep(.018,.086,border);
        diffuseColor.a=.805+.158*peripheral+.057*fresnel-.258*bayLight;
      }else{
                // Angle-dependent coating bounded by the dark gasket. The tint
        // varies slightly between laminated panels of the boarding gallery.
        float row=step(4.,glassP.y);
        float panel=(glassP.x-(glassP.z>0.?15.53:19.61))/1.31;
        float mullion=abs(fract(panel+.5)-.5)*1.31;
        float transom=min(abs(glassP.y-5.238),abs(glassP.y-7.912));
        float rim=1.-smoothstep(.052,.16,min(mullion,transom));
        float line=1.-smoothstep(.009,.031,abs(glassP.y-8.654));
        float coating=cos(9.51*floor(panel)+.3*floor(glassP.y));
        float tilt=.83+.11*coating;
        float frost=smoothstep(.351,.711,cos(a*572.)*.09+cos(a*37.1)*.05+rim*.536);
        float sunHill=grade+.048*sin(a*8.)+.019*cos(a*3.3);
        float topSlope=.043+.03*sin(9.65*a)+.014*cos(a*46.)+.005*sin(a*192.);
        float pine=abs(fract(a*14.52)-.5);
        float crest=.083*cos(floor(a*14.52)*3.31)+topSlope;
        float needles=(crest-sunHill)*2.34+.057*sin(a*297.+grade*185.);
        float fir=(1.-smoothstep(needles-.059,needles+.018,pine))*smoothstep(-.131,-.047,sunHill);
        vec3 slope=mix(vec3(.137,.193,.261),vec3(.016,.03,.057),fir);
        vista=mix(vista,slope,.91*(1.-smoothstep(topSlope-.046,topSlope+.028,sunHill)));
        vista*=mix(1.,tilt*1.734,row);
        vista+=row*(line*vec3(.31,.244,.171)+frost*vec3(.13,.14,.15));
        diffuseColor.a=.31+.351*fresnel+row*(.097+.112*rim+.046*coating);
      }
      vec3 reflected=(vista*(.598+.372*fresnel)+sunset)*(.83-.615*liftDusk);
      // At the terminal the reflected sky gives way to the soffit strips.
      float band=1.-smoothstep(.008,.026,abs(r.y-.452-.11*sin(a*3.)));
      vec3 soffit=vec3(.013,.014,.022)+band*vec3(.25,.154,.07);
      reflected=mix(reflected,soffit,bayLight*.875);
${mobile?"":`
      #ifndef USE_INSTANCING
      if(glassP.y>.0&&glassP.z>4.9){
        vec3 worldEye=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
        float drift=.0064*sin(79.*floor(glassP.x/1.31)+5.067*floor(glassP.z/1.515));
        vec3 dir=normalize(r+vec3(drift,.5*drift,-drift*.777));
        vec4 gallery=localScene(worldEye,dir),sideWall=sideScene(worldEye,dir);
        float side=1.-smoothstep(11.2,12.3,glassP.x);
        vec4 detail=mix(gallery,sideWall,side);
        float gasket=smoothstep(.484,.499,abs(fract((glassP.x+glassP.z)*.763)-.5));
        vec3 tint=mix(vec3(.72,.831,.951),vec3(.173,.247,.38),liftDusk);
        float gloss=.347+.281*fresnel;
        reflected=mix(reflected,detail.rgb*tint*(.687+drift*9.3),detail.a);
        diffuseColor.a=mix(diffuseColor.a,gloss+.065*gasket,detail.a*.96);
      }
      #endif
`}
      outgoingLight=.57*outgoingLight+reflected*(1.-.74*peripheral);
      #include <opaque_fragment>`)
  }

  function panes(){
    const {shell,geometry}=batch()
    shell(0,0,[[-3.5,1.2,1.11,soot,tint],[-3.02,1.23,1.14,soot,tint],
      [-2.49,1.18,1.09,soot,tint],[-1.974,1.004,.914,soot,tint]],.25,mobile?2:3)
    return geometry()
  }

  const cube=new T.BoxGeometry(),yUp=new T.Vector3(0,1,0),temp=new T.Vector3(),mat=new T.Matrix4(),q=new T.Quaternion(),nm=new T.Matrix3()
  const tube=new T.CylinderGeometry(.5,.5,1,mobile?6:10),colors=new Map()
  function batch(){
    const pos=[],normal=[],color=[],finish=[],index=[]
    function vertex(x,y,z,a,b,c,hex,surface=[.81,0,0]){
      let col=colors.get(hex)
      if(!col){col=new T.Color(hex);colors.set(hex,col)}
      pos.push(x,y,z);normal.push(a,b,c);color.push(col.r,col.g,col.b);finish.push(...surface)
    }
    function piece(shape,x,y,z,w,h,l,hex,surface,rot){
      if(!rot)q.identity()
      mat.compose(temp.set(x,y,z),q,new T.Vector3(w,h,l))
      nm.getNormalMatrix(mat)
      const {position:p,normal:n}=shape.attributes,offset=pos.length/3
      for(let i=0;i<p.count;i++){
        const point=temp.fromBufferAttribute(p,i).applyMatrix4(mat)
        const a=point.x,b=point.y,c=point.z
        temp.fromBufferAttribute(n,i).applyNormalMatrix(nm)
        vertex(a,b,c,temp.x,temp.y,temp.z,hex,surface)
      }
      if(shape.index)for(const k of shape.index.array)index.push(k+offset)
      else for(let i=0;i<p.count;i++)index.push(i+offset)
    }
    const box=(...v)=>piece(cube,...v)
    function link(a,b,width,hex=iron,depth=width,round=false,surface=steel){
      const axis=temp.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),length=axis.length()
      q.setFromUnitVectors(yUp,axis.normalize())
      piece(round?tube:cube,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,width,length,depth,hex,surface,true)
    }
    // Rounded rectangular loft. Normals follow both the corner radii and the
    // vertical shoulder of the shell. Corner strips can carry a second trim.
    function shell(x,z,profile,radius,steps,cap,drift=0){
      const cols=4*(steps+1)
      function point(k,level,top=0){
        const [h,w,d,hex,surface]=profile[level]
        const j=k%(steps+1),side=Math.floor(k/(steps+1)),angle=(side+j/steps)*PI/2
        const a=cos(angle),b=sin(angle),u=side===0||side===3?1:-1,v=side<2?1:-1
        const nx=(w-radius)*u+radius*a,nz=(d-radius)*v+radius*b
        const next=profile[min(level+1,profile.length-1)],prior=profile[max(0,level-1)]
        const slope=(prior[1]-next[1])/(next[0]-prior[0]),p=1/sqrt(1+slope*slope)
        const ripple=drift>0&&level>0?drift*(.43*sin(nx*4+nz)+.39*sin(nz*2.79)+.16*cos(nx*7)) : 0
        const curve=surface===tint&&steps>1?.284:0
        vertex(x+nx,h+ripple,z+nz,top?0:a*p+nx*curve,top||slope*p,top?0:b*p+nz*curve,hex,surface)
      }
      for(let j=0;j<profile.length-1;j++){
        const base=pos.length/3
        // Duplicate horizontal seams for lacquer, rubber and window finishes.
        for(let i=0;i<cols;i++){
          point(i,j);point(i,j+1)
          const a=base+i*2,b=base+((i+1)%cols)*2
          index.push(a,a+1,b,b,a+1,b+1)
        }
      }
      if(cap)for(const sign of [-1,1]){
        const j=sign<0?0:profile.length-1,base=pos.length/3
        vertex(x,profile[j][0],z,0,sign,0,cap,profile[j][4])
        for(let k=0;k<cols;k++){
          point(k,j,sign)
          const a=base+1+k,b=base+1+(k+1)%cols
          if(sign>0)index.push(base,b,a)
          else index.push(base,a,b)
        }
      }
    }
    function geometry(){
      const g=new T.BufferGeometry()
      for(const [attr,values] of Object.entries({position:pos,normal,color,finish}))g.setAttribute(attr,new T.Float32BufferAttribute(values,3))
      g.setIndex(index);g.computeBoundingSphere()
      return g
    }
    return {box,link,piece,shell,geometry}
  }
  function car(detail){
    const {box,link,piece,shell,geometry}=batch()
    const k=mobile?2:3
    if(!detail){
      shell(0,0,[[-4,.98,.90,red],[-3.58,1.18,1.1,red],[-3.50,1.21,1.13,soot,tint],[-2.86,1.23,1.14,soot,tint],[-1.95,.99,.90,soot,tint],[-1.84,.94,.85,red]],.19,1,edging)
      box(0,-.91,0,.122,1.88,.119,iron)
      box(0,0,0,.75,.17,.21,soot)
      return geometry()
    }
    // A second instanced batch holds the panoramic glass. The interior
    // benches are real and stay fixed to the car through the turn.
    shell(0,0,[
      [-4.06,.91,.82,soot,steel],[-4.01,1,.91,edging,coat],[-3.91,1.08,.99,red,coat],
      [-3.58,1.19,1.10,red,coat],[-3.554,1.196,1.106,rubber],[-3.495,1.2,1.11,rubber]
    ],.25,k,soot)
    shell(0,0,[[-1.997,1.01,.92,soot],[-1.93,.986,.896,rubber],
      [-1.83,.94,.85,red,coat],[-1.78,.85,.76,red,coat]
    ],.235,k,soot)
    for(const s of [-1,1]){
      box(.803*s,-3.421,0,.459,.102,1.839,0x7a3125)
      box(.824*s,-3.499,0,.532,.094,1.839,rubber)
      box(.998*s,-3.203,0,.116,.392,1.753,0x5f261f)
      box(.992*s,-2.997,0,.152,.058,1.774,rubber)
      box(.79*s,-2.673,0,.036,.039,1.83,zinc,steel)
      for(const z of [-.887,.887])box(.79*s,-2.33,z,.042,.734,.042,zinc,steel)
      box(.587*s,-2.006,0,.061,.034,1.341,0xf9d39a,[.35,.07,.282])
      for(const a of [-1,1])box(.838*s,-3.196,.9*a,.373,.055,.062,soot)
    }

    // Swept corner stiles share tangent normals at each bend. They return
    // into the roof seal and sill instead of ending in square exposed cuts.
    const outline=[[-4.002,.891],[-3.911,.994],[-3.56,1.106],[-3.19,1.137],[-3.01,1.142],[-2.66,1.118],[-2.468,1.088],[-2.164,1.002],[-1.986,.922],[-1.889,.888],[-1.831,.816],[-1.822,.744]]
    for(const s of [-1,1]){
      const count=mobile?4:7
      for(const side of [-1,1]){
        const points=[],indices=[],norm=[]
        for(let j=0;j<outline.length;j++){
          const [y,d]=outline[j]
          for(let i=0;i<count;i++){
            const theta=i*2*PI/count*side*s
            const nx=.7071*(cos(theta)-sin(theta)),nz=.7071*(cos(theta)+sin(theta))
            points.push(side*(d+.092*nx),y,s*(d-.066+.079*nz))
            const next=outline[min(j+1,outline.length-1)],prior=outline[max(j-1,0)]
            const ny=-(next[1]-prior[1])/(next[0]-prior[0])*(nx+nz)
            norm.push(nx*side,ny,nz*s)
            if(j>0){
              const a=(j-1)*count+i,b=(j-1)*count+(i+1)%count
              indices.push(a,a+count,b,b,a+count,b+count)
            }
          }
        }
        const rib=new T.BufferGeometry()
        rib.setAttribute('position',new T.Float32BufferAttribute(points,3))
        rib.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
        rib.setIndex(indices)
        piece(rib,0,0,0,1,1,1,red,[.228,.302,.014])
        rib.dispose()
      }
      for(let i=1;i<outline.length;i++){
        const [u,v]=outline[i]
        if(!mobile||i%2||i===outline.length-1){
          const [l,w]=outline[mobile&&i>1?i-2:i-1]
          link([0,l,s*(w+.011)],[0,u,s*(v+.011)],.031,rubber,.038)
        }
      }

      if(!mobile){
        for(const sign of [-1,1])link([s*.90,-3.61,sign*1.122],[s*.90,-3.098,sign*1.156],.057,soot,.072)
        box(0,-4.063,s*.666,1.48,.057,.13,iron,steel)
        for(let j=0;j<2;j++)box(0,-4.076,s*(.21+j*.18),1.29,.052,.111,soot)
      }
      box(0,-3.938,s*.985,1.38,.045,.058,ivory,steel)
      for(let j=0;j<3;j++)box(s*1.10,-3.928+j*.048,0,.089,.029,1.21,edging)
      for(const side of [-1,1]){
        box(s*.59,-1.701,side*.48,.117,.17,.12,iron,steel)
        box(s*1.16,-3.74,side*.72,.042,.042,.042,zinc,steel)
      }
      box(s*.59,-1.62,0,.135,.10,1.1,iron,steel)
      box(0,-1.62,s*.48,1.34,.12,.13,zinc,steel)
    }
    box(0,-1.57,0,1.23,.12,.182,iron,steel)
    if(!mobile)for(const s of [-1,1]){
      box(0,-1.62,.559*s,.997,.033,.026,rubber)
      for(const x of [-.584,.584]){
        box(x,-1.723,.477*s,.171,.041,.195,soot)
        box(x,-1.546,.488*s,.094,.071,.107,zinc,steel)
        box(x,-1.608,.558*s,.061,.062,.048,bronze,steel)
      }
      box(.082*s,-.726,.493,.027,.092,.183,rubber)
      box(.083*s,-.738,.488,.064,.049,.077,zinc,steel)
      box(.05*s,-.708,.58,.036,.053,.044,bronze,steel)
      box(.051*s,-1.597,.069,.078,.078,.243,rubber)
    }
    const arm=[[0,-1.57,0],[0,-1.55,.223],[0,-1.47,.37],[0,-1.33,.465],[0,-1.17,.49],[0,-.17,.49],[0,.065,.37],[0,.067,0]]
    for(let i=1;i<arm.length;i++)link(arm[i-1],arm[i],.149,zinc,.112)
    box(0,-.72,.49,.19,.08,.16,iron,steel)
    box(0,-1.54,0,.22,.23,.28,zinc,steel)
    return geometry()
  }
  function grip(){
    const {box,link,piece,geometry}=batch()
    box(0,.071,0,.83,.116,.23,soot,steel)
    for(const z of [-.132,.132])box(0,.093,z,.79,.056,.033,zinc,steel)
    if(!mobile){
      for(const s of [-1,1]){
        link([s*.256,.133,-.15],[s*.256,.133,.15],.213,iron,.213,true)
        link([s*.256,.133,-.161],[s*.256,.133,.161],.09,bronze,.09,true)
        box(s*.42,.04,0,.12,.111,.146,zinc,steel)
      }
      box(0,.192,0,.43,.098,.178,iron,steel)
      const collar=new T.CylinderGeometry(.5,.5,1,8,1,true)
      for(const s of [-1,1]){
        for(const z of [-1,1]){
          box(s*.29,.093,z*.151,.321,.066,.051,zinc,steel)
          q.setFromUnitVectors(yUp,temp.set(0,0,1))
          piece(collar,s*.256,.133,z*.159,.156,.022,.156,zinc,steel,true)
          box(s*.256,.133,z*.176,.069,.067,.025,bronze,steel)
        }
        box(s*.462,.016,0,.115,.09,.121,iron,steel)
        box(s*.474,.039,0,.038,.116,.162,zinc,steel)
        box(s*.474,.031,.081,.034,.046,.026,bronze,steel)
      }
      collar.dispose()
    }
    return geometry()
  }
  function pylon(b,x,floor,rope,hero){
    const {box,link,piece}=b,h=rope(x),foot=floor+1,split=foot+(h-foot)*.59
    const radius=hero?1.08:.91
    box(x,floor-1.64,0,3.27,5.06,1.88,0x818997,concrete)
    box(x,floor+.89,0,3.29,.081,1.9,snow)
    for(const s of [-1,1]){
      box(x+radius*s,foot,0,.694,.27,.72,iron,steel)
      link([x+radius*s,foot,0],[x,split,0],.46,zinc,.46,true)
      for(let j=0;j<4;j++){
        const p=i=>[x+radius*s*(1-i/4),foot+(split-foot)*i/4,0]
        const end=p(j+1);end[0]=2*x-end[0]
        link(p(j),end,.095,iron)
      }
      const z=s*lane
      link([x,h-1.38,0],[x,h+1.17,z*.68],.21,zinc)
      // Roller supports are inboard. The hanger passes outboard of the rollers.
      const hanger=z-s*.309
      box(x,h+.21,hanger,.18,1.92,.136,zinc,steel)
      link([x-1.51,rope(x-1.51)-.52,hanger],[x+1.51,rope(x+1.51)-.52,hanger],.19,iron,.143)
      for(let n=-2;n<=2;n++){
        const xx=x+n*.604,y=rope(xx)-.297
        link([xx,y,z-.137],[xx,y,z+.137],.518,rubber,.518,true)
        if(hero&&!mobile)link([xx,y,z-.155],[xx,y,z+.155],.335,zinc,.335,true)
        box(xx,y,hanger,.13,.15,.49,iron,steel)
      }
    }
    piece(tube,x,(split+h)/2,0,.74,h-split+.48,.74,zinc,steel)
    for(const height of [split,split+(h-split)*.47,h-.22])piece(tube,x,height,0,.79,.165,.79,iron,steel)
    box(x,h+1.19,0,.46,.26,6.01,iron,steel)
    box(x,h+1.34,0,.48,.063,6.03,snow)
    box(x,h+.21,0,2.12,.18,3.53,iron,steel)
    if(!mobile){
      for(const s of [-1,1]){
        for(const a of [-1,0,1])box(x+s*.995,h+.72,a*1.65,.05,1.0,.05,iron,steel)
        for(const r of [.73,1.23])box(x+s*.995,h+r,0,.053,.05,3.42,zinc,steel)
        box(x+s*.271,(h+foot)/2,.51,.056,h-foot+.44,.053,iron,steel)
      }
      for(let y=foot;y<h;y+=2.61)box(x,y,.264,1.072,.079,.533,iron,steel)
      for(let y=foot;y<h;y+=.393)box(x,y,.51,.587,.042,.049,zinc,steel)
    }
  }
  function uphillHall(b,glazing){
    const {box,shell,link,piece}=b
    const F=13.624,X=11.773
    const dark=0x25303b,aluminum=0x899599,slab=0x8f9394
    // Rock-socketed foundations follow the surveyed drop behind the platform.
    for(let i=0;i<10;i++){
      const x=12.588+i*1.473
      const z=10.039
      const terrainAt=(a,f)=>terrain(centre(58)+cx*a+sx*f,58+sx*a-cx*f)+20.5
      const base=min(...[x-.81,x+.81].flatMap(a=>[6.42,9.8,13.39].map(f=>terrainAt(a,f))))-1.67
      box(x,(base+4.199)*.5,z,1.488,4.265-base,6.945,slab,concrete)
      box(x,2.708,F-.044,1.453,2.972,.174,i%3?0x676862:0x7b7a71,concrete)
      if(i>=2&&i<=6){
        box(x,2.584,F+.071,1.397,2.899,.10,0x333f47)
        box(x,2.741,F+.133,1.211,2.465,.052,0x17232d,tint)
        box(x,3.872,F+.213,1.163,.053,.092,0xffc08b,lamp)
        for(const h of [1.725,3.199])box(x,h,F+.176,1.32,.069,.092,dark,steel)
      }
    }
    box(19.21,4.43,10.04,15.97,.729,8.35,slab,concrete)
    box(19.21,4.78,10.04,16.02,.061,8.376,aluminum,steel)
    box(19.21,4.861,10.07,14.927,.081,7.176,0x3f4446)
    // Roof and soffit: double skin aluminium fascia with a rolled snow cap.
    shell(19.21,9.85,[
      [11.114,8.192,4.711,soot],[11.219,8.302,4.833,iron],
      [11.283,8.344,4.874,edging,enamel],[11.386,8.408,4.946,red,enamel],
      [12.127,8.408,4.946,0xcc241d,enamel],[12.191,8.373,4.932,edging,enamel],[12.223,8.351,4.896,soot]
    ],1.773,mobile?5:11,soot)
    shell(19.21,9.85,[
      [12.214,8.355,4.917,0x9eafd1,[.93,0,-5]],[12.405,8.392,4.951,snow,[.93,0,-5]],[12.582,8.326,4.849,snow,[.93,0,-5]],[12.736,8.178,4.721,snow,[.93,0,-5]],[12.91,7.641,4.232,snow,[.93,0,-5]]
    ],1.774,mobile?5:11,snow,.108)
    // Front oak rainscreen. Deep reveals and pale aluminium 07 on stand-offs.
    box(24.182,7.98,F-.29,4.759,6.362,.532,0x533323)
    box(26.404,7.98,9.974,.31,6.36,7.025,0x713a20,timber)
    for(let j=0;j<(mobile?18:37);j++){
      const n=mobile?18:37,x=21.807+4.727*(j+.5)/n
      box(x,7.981,F+.046,4.727*.88/n,6.21,.19,[0x92502b,0xc47b43,0xb87339,0x8b4726,0xab5d39][(5*j+Math.floor(j*2.2)+Math.floor(j/3))%5],timber)
    }
    const stroke=(a,h,b,y)=>link([23.92+a+(h-7.905)*.17,h,F+.267],[23.92+b+(y-7.905)*.17,y,F+.267],.303,ivory,.202,false,[.45,.05,.366])
    stroke(-1.32,7.49,-1.32,9.768);stroke(-.31,7.49,-.31,9.768)
    stroke(-1.467,7.64,-.169,7.64);stroke(-1.461,9.611,-.169,9.611)
    stroke(.166,9.612,1.602,9.612);stroke(1.46,9.641,.414,7.473)
    box(24.21,10.644,F+.27,1.426,.138,.414,dark,steel)
    box(24.21,10.574,F+.304,1.256,.042,.307,0xffc583,lamp)
    // Low-tint gallery glazing on two sides. Leave a walkable reveal between
    // the mullions and the original platform's windows.
    glazing.box((X+21.81)*.5,7.961,F,21.81-X,6.195,.057,0x233041)
    glazing.box(X,7.961,9.951,.057,6.196,7.361,0x233041)
    box(13.373,7.977,6.173,3.233,6.303,.157,0x352f2a)
    box(24.154,7.928,6.223,4.576,6.156,.161,0x463931)
    for(let wall=0;wall<2;wall++){
      const span=wall?7.392:21.81-X,n=wall?5:7
      function part(g,y,w,h,d,offset,c,k=steel){
        if(wall)box(X-offset,y,F-g,d,h,w,c,k)
        else box(X+g,y,F+offset,w,h,d,c,k)
      }
      for(const [h,thick] of [[4.96,.191],[6.448,.097],[9.942,.118],[10.96,.204]]){
        part(span/2,h,span,thick,.191,.04,dark)
        part(span/2,h+.034,span,.021,.024,.152,aluminum)
      }
      for(let j=0;j<=n;j++){
        const g=span*j/n
        part(g,7.98,.12,6.25,.20,.023,dark)
        part(g-.036,7.98,.019,6.228,.035,.127,0x809196)
        if(!mobile)for(const h of [5.001,6.448,9.941,10.879]){
          part(g,h,.171,.164,.074,.152,0x2b353b)
          part(g,h,.043,.051,.022,.201,0x83918a)
        }
        if(j===n)break
        part(g+.68,11.029,1.23,.162,.194,.36,dark)
        part(g+.68,10.944,1.115,.045,.136,.36,0xffcf93,lamp)
        if(!mobile)for(let k=0;k<6;k++)part(g+.127+.227*k,6.082,.082,.06,.023,.032,0xb4b3a0)
        part(g,5.291,.052,.982,.066,.54,aluminum)
        part(g+.68,5.761,1.47,.061,.068,.54,aluminum)
        for(const h of [5.193,5.477])part(g+.68,h,1.47,.027,.041,.54,iron)
        part(g+.73,4.831,1.391,.074,.292,.398,snow,[.83,0,-5])
      }
    }
    // Exposed cross-braced girders, ribbon lights and waiting benches.
    for(let j=0;j<5;j++){
      const x=12.793+j*2.708
      box(x,7.93,12.827,.237,6.192,.234,0x36444b,steel)
      box(x,5.155,12.827,.392,.514,.479,aluminum,steel)
      box(x,10.726,9.998,.228,.512,7.013,0x59676f,steel)
      box(x,10.469,10.481,.157,.043,5.275,0xffddad,lamp)
      link([x,9.023,12.825],[x,10.72,11.069],.141,aluminum)
      if(j<4){
        link([x,9.136,12.828],[x+1.161,10.627,12.828],.142,aluminum)
        link([x+2.708,9.136,12.828],[x+1.561,10.627,12.828],.142,aluminum)
      }
    }
    for(const y of [9.462,9.982,10.327])box(18.86,y,11.425,13.614,.092,.093,y<10?iron:0xffc48d,y<10?steel:lamp)
    // Seal the snow-side return wall underneath the gallery and key the
    // masonry into the original terminal. A slotted ventilation panel,
    // service hatch and wall lamps break up the large field of concrete.
    box(20.82,-3.209,6.118,10.938,14.547,.932,0x777675,concrete)
    box(13.793,2.136,6.634,3.927,4.098,.282,0x5e666a,concrete)
    box(11.778,2.474,9.823,.194,3.678,5.612,dark,steel)
    for(let j=0;j<6;j++){
      const z=7.544+j*.804
      box(11.662,2.327,z,.056,2.928,.752,j===0?0x374753:0x212d35,steel)
      box(11.616,3.82,z,.07,.106,.784,0x9a9891,steel)
      if(!mobile)for(let k=0;k<11;k++){
        box(11.579,3.639-.213*k,z,.131,.078,.716,0x51616d,steel)
        box(11.497,3.677-.213*k,z,.039,.023,.726,0x818887,steel)
      }
    }
    for(const z of [6.961,12.22]){
      box(11.467,3.432,z,.162,.697,.229,soot,steel)
      box(11.356,3.444,z,.074,.515,.153,0xffcb85,lamp)
      box(11.419,3.834,z,.402,.096,.333,iron,steel)
    }
    box(19.959,4.065,F+.537,13.742,.058,.121,0x354049,steel)
    box(11.211,4.682,9.93,.022,.047,8.02,iron,steel)
    box(18.893,4.649,F+.591,15.541,.047,.036,iron,steel)
    // Close joints over the two-sided curtain wall rather than leaving a
    // crack to the sky at the return corner.
    box(11.854,7.961,6.295,.242,6.268,.324,0x222933,steel)
    box(12.647,8.052,6.366,1.764,6.061,.105,0x3c3e3b,steel)
    if(!mobile){
      for(let i=0;i<12;i++){
        const x=11.917+i*.13
        box(x,7.961,6.437,.101,6.011,.072,i%2?0x643922:0x85512f,timber)
      }
      for(let j=0;j<6;j++){
        const x=21.95+.88*j
        for(const h of [5.037,7.068,10.862])box(x,h,F+.159,.039,.044,.027,0x3c3431,steel)
      }
      for(let j=0;j<4;j++){
        const x=17.104+j*1.426
        for(const t of [-1,1]){
          box(x+.124*t,5.314,8.254,.026,.742,1.30,0x35414a,steel)
          box(x+.149*t,5.32,8.242,.029,.68,1.191,0x68757d,steel)
          for(let k=0;k<4;k++)box(x+.167*t,5.133+k*.056,8.421,.012,.025,.362,0x374148,steel)
          box(x+.116*t,5.47,8.966,.031,1.052,.055,0x233040,steel)
        }
        box(x,5.382,8.988,.183,.693,.059,0x667782,steel)
        box(x,5.173,8.931,.261,.054,.053,0x263640,steel)
        box(x,5.866,8.979,.279,.189,.063,0x263640,steel)
        box(x,5.821,9.029,.077,.028,.014,0x6cf4b1,[.18,.11,.89])
        box(x,4.954,8.192,.337,.078,1.689,dark,steel)
      }
      // Clip-on baffles and conduit under the deck. No raw floating lamps.
      for(let i=0;i<8;i++){
        const x=12.931+1.76*i
        box(x,10.921,9.911,.164,.421,7.876,dark,steel)
        box(x,10.706,9.911,.174,.068,7.879,0x767d80,steel)
        box(x,10.662,9.711,.079,.033,6.871,0xffdfa5,[.42,.03,.749])
      }
      for(let j=0;j<9;j++){
        const x=12.6+j*1.61
        box(x,4.427,F+.597,.135,.261,.075,0x5e6263,steel)
        for(const h of [4.348,4.509])box(x,h,F+.647,.045,.046,.024,0xa2a19d,steel)
      }
    }
    // Returns under the shared eaves, behind the pass gate.
    box(26.218,7.971,6.313,.516,6.313,.52,iron,steel)
    box(24.052,9.87,6.517,4.349,.172,.437,dark,steel)
    for(let j=0;j<4;j++){
      const x=22.357+j*.989
      box(x,7.916,6.378,.947,5.916,.149,j%2?0x774e31:0x906444,timber)
      box(x,8.156,6.498,.781,1.962,.104,0x2b343c,steel)
      box(x,8.195,6.578,.666,1.676,.087,j%2?0xa66342:0x496573,[.46,.09,.184])
      box(x,9.751,6.524,.679,.037,.397,0xffd895,lamp)
      if(!mobile)for(let k=0;k<3;k++)box(x,7.581+k*.079,6.635,.521-.125*k,.034,.021,0xf4e7c8,[.55,0,.217])
    }
    for(const x of [21.783,26.081]){
       box(x,7.94,6.487,.164,6.151,.292,dark,steel)
       link([x,9.341,6.489],[x,10.832,7.97],.139,aluminum)
    }
    // Pass gates on the shared landing. The return wheels and actual moving
    // cars remain visible between the posts through the open back of the bay.
    for(let i=0;i<5;i++){
      const z=6.02+.252*i,h=4.09+.163*i
      box(19.18,h,z,5.235,.172,.261,aluminum,steel)
      box(19.18,h+.083,z-.119,5.216,.029,.029,0xe4bf78,[.47,.13,.189])
    }
    for(let i=0;i<4;i++){
      const x=17.104+i*1.426
      box(x,5.436,8.25,.237,1.114,1.439,0x46575f,steel)
      box(x,5.842,8.25,.257,.287,1.491,0xc8ccbe,steel)
      box(x,5.963,8.745,.206,.126,.424,0x1d2930)
      box(x,6.044,8.824,.165,.03,.134,0x7bd2ba,[.35,.24,.388])
      box(x,5.827,9.019,.142,.127,.037,0x8fc9a1,[.31,0,.679])
      if(i===3)continue
      for(const a of [-1,1]){
        const y=5.499+a*.253
        link([x+.189,y,8.022],[x+1.212,y,8.126],.044,0xe8a858,.057,false,steel)
      }
    }
    for(let j=0;j<2;j++){
      const z=9.523+j*2.23
      box(17.423,4.93,z,9.59,.046,.126,0xdeb674,[.68,.05,.154])
      if(!mobile)for(let i=0;i<30;i++)box(12.852+i*.315,4.92,z-.233,.12,.025,.103,0xe9bf74,[.55,.07,.176])
    }
    // Rear opening at the turntable with a hanging departure board.
    box(18.387,10.42,6.605,9.614,1.494,.306,0x342d26)
    for(let j=0;j<3;j++){
      const x=15.112+j*2.338
      box(x,9.558,8.115,.059,2.416,.072,iron,steel)
      box(x,10.236,8.115,.448,.328,.313,0x404750,steel)
    }
    box(17.434,8.256,8.115,5.396,.913,.217,dark,steel)
    box(17.434,8.266,8.232,5.165,.777,.035,0x194159,[.37,.13,.192])
    for(let j=0;j<4;j++){
      const x=15.45+j*1.329
      const cream=[.32,.07,.415]
      link([x,8.49,8.284],[x,8.034,8.284],.066,ivory,.055,false,cream)
      for(const t of [-1,1])link([x,8.489,8.284],[x+t*.171,8.311,8.284],.052,ivory,.052,false,cream)
      box(x+.316,8.433,8.284,.278,.048,.046,0xffcd7d,cream)
      box(x+.281,8.326,8.284,.207,.044,.046,0xffcf82,cream)
      box(x+.3,8.112,8.284,.231,.047,.046,0x99dbc6,cream)
    }
    // Back-to-back slatted seats, folded ski racks and a service column.
    for(let k=0;k<2;k++){
      const x=14.026+6.312*k
      for(let i=0;i<4;i++){
        box(x,5.397,11.136+i*.136,2.526,.104,.123,i%2?0x8f4e28:0x96542b,timber)
        box(x,5.537+i*.126,11.096,2.515,.112,.104,i%2?0x8f522c:0x9f552b,timber)
      }
      for(const t of [-1,1]){
        const u=x+t*.91
        box(u,5.116,11.322,.093,.428,.426,aluminum,steel)
        box(u,5.291,11.081,.084,1.29,.093,iron,steel)
        box(u,5.035,11.322,.244,.107,.601,0x49535a,steel)
      }
    }
    box(24.972,7.956,10.617,.617,6.253,.617,0xb3b4a8,concrete)
    for(let i=0;i<8;i++){
      const x=22.518+i*.362
      box(x,5.468,12.068,.037,1.156,.044,aluminum,steel)
      box(x,5.777,11.962,.036,.069,.348,dark,steel)
      if(!mobile&&i%3!==1){
        const h=1.561+.357*sin(i*.927)**2
        const paint=[0xb44a28,0x244d63,0xb98c3f][(i>>1)%3]
        for(const s of [-1,1]){
          const u=x+.071*s
          link([u,4.943,12.216],[u+.085,h+4.94,11.907],.117,paint,.049,false,coat)
          box(u+.047,5.62,12.128,.087,.238,.119,0x272931)
          box(u+.082,h+4.82,11.938,.117,.034,.049,ivory)
        }
      }
    }
    if(!mobile){
      // Individual roof panels hook under the rolled cap. Eaves, drip lip,
      // and short icicles catch highlights as the player passes below.
      for(let wall=0;wall<2;wall++){
        const n=wall?6:13,span=wall?6.29:13.21
        const panel=(g,y,w,h,d,t,c,k=steel)=>{
          if(wall)box(10.806-t,y,13.014-g,d,h,w,c,k)
          else box(12.605+g,y,14.798+t,w,h,d,c,k)
        }
        panel(span*.5,11.298,span,.04,.068,-.027,0xd54b31)
        panel(span*.5,12.155,span,.041,.051,-.023,0x5d231d)
        for(let j=0;j<=n;j++){
          const g=span*j/n
          panel(g,11.726,.021,.834,.02,.004,0x71221c)
          for(const h of [11.402,12.032])panel(g+.057,h,.024,.032,.022,.016,0x7e4233)
          if(j<n)for(let k=0;k<3;k++){
            const a=g+.072*k+.194+.151*cos(g*5.42)
            const h=.088+.203*sin(a*16.28)**10
            panel(a,12.189-h*.5,.019,h,.026,.011,0xd6e2e9,[.29,.14,.05])
          }
        }
      }
      // Powder fringe and roll under the sheet-metal cap.
      for(let wall=0;wall<2;wall++){
        const span=wall?6.263:13.223,N=wall?48:104,M=7
        const p=[],idx=[]
        for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
          const f=span*i/N,a=.48*PI-(j/M)*PI*.98
          const k=.171+.043*sin(f*3.17)+.026*sin(f*13.417)+.012*cos(f*11.72+j)
          const drift=.026*sin(f*6.923)+.012*cos(f*9.341+j*.424)
          const h=12.337+drift+k*sin(a)
          const r=k*cos(a)-.055-.174*(i/N*2-1)**16
          p.push(...(wall?[10.788-r,h,12.996-f]:[12.617+f,h,14.825+r]))
          if(i&&j){
            const n=i*(M+1)+j
            if(wall) idx.push(n-M-2,n,n-M-1,n-M-2,n-1,n);else idx.push(n-M-2,n-M-1,n,n-M-2,n,n-1)
          }
        }
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals()
        piece(g,0,0,0,1,1,1,snow,[.924,0,-5]);g.dispose()
      }
    }
  }
  function terminal(b,glazing){
    const {box,link,piece,shell}=b
    const stone=0x9b9e9e
    // Board-formed concrete over a buried footing. Shopfronts are recessed
    // below the cantilever. Their warm-lit transoms remain visible at night.
    box(21.5,-2.17,0,12.4,4.55,11.50,0x626a73,concrete)

    // Snow-facing entrance. The uphill end meets the piste verge, while a
    // rail and a deep masonry apron retain the drop at the downhill end.
    box(14.94,-1.245,.66,1.21,2.66,6.18,0x737378,concrete)
    box(14.94,.119,.66,1.28,.128,6.24,0x9c9b98,concrete)
    for(let j=0;j<4;j++)box(14.35,.691,-2.38+j*.824,.066,1.038,.065,iron,steel)
    for(const y of [.635,.966,1.218]){
      box(14.35,y,-1.138,.069,.048,2.548,zinc,steel)
      box(14.909,y,-2.38,1.19,.052,.061,zinc,steel)
    }
    for(const z of [2.6,-3.83]){
      box(15.237,2.208,z,.231,.674,.185,soot,steel)
      box(15.11,2.21,z,.067,.52,.11,0xffbe68,lamp)
      box(15.177,2.592,z,.369,.09,.297,zinc)
    }
    box(15.31,2.783,3.92,.158,.523,1.65,soot)
    for(const z of [4.17,3.706]){
      link([15.211,2.929,z+.093],[15.211,2.798,z-.061],.065,ivory,.069,false,lamp)
      link([15.211,2.798,z-.061],[15.211,2.661,z+.093],.065,ivory,.069,false,lamp)
    }
    // Interior plant room and two adjoining ticket windows. Keep the recess
    // deep enough for the mullions to show parallax from the running line.
    box(21.5,1.726,0,8.12,3.316,7.104,0x241f21)
    for(const s of [-1,1]){

      const column=21.5+s*4.252
      for(let j=0;j<5;j++){
        const z=-2.32+j*1.052
        box(column,1.754,z,.17,2.93,1.01,0x55331d,[.76,0,.196])
        box(column+.127*s,2.918,z,.216,.167,.927,0x85653b,timber)
        box(column+.137*s,2.823,z,.198,.048,.825,0xffcc8f,lamp)
      }
      for(let j=0;j<4;j++){
        const z=(j-2)*1.255,x=21.5+s*5.24,wx=s>0?17.38+j*1.37:25.62-j*1.37
        box(x, .629,z,.573,1.109,1.241,0x49301e,timber)
        box(x-.052*s,1.231,z,.758,.113,1.258,0xa39a82,steel)
        box(wx,.693,s*4.743,1.317,1.104,.613,0x60422d,timber)
        box(wx,1.25,s*4.743,1.328,.094,.711,0x95897a,steel)
        box(wx,1.73,s*3.797,1.326,3.13,.268,0x6b4228,[.72,.02,.102])
        box(wx,2.97,s*4.346,1.025,.08,.091,0xffc579,lamp)
        if(j%2){
          box(x-.14*s,1.485,z,.097,.452,.122,zinc,steel)
          box(x,1.779,z,.119,.452,.681,soot)
          box(x+.071*s,1.779,z,.031,.398,.615,0x83bec3,[.37,.15,.358])
          box(x+.092*s,1.773,z,.011,.058,.554,0x477f8d)
          box(x+.116*s,1.342,z,.241,.072,.362,rubber)
          box(wx,1.51,s*4.756,.139,.562,.099,zinc,steel)
          box(wx,1.736,s*4.903,.621,.481,.127,0x242626)
          box(wx,1.736,s*4.987,.526,.392,.021,0x7c9caa,[.31,.19,.265])
        }
        if(!mobile){
          // Timetable boards, map racks and folded ticket stock behind the staff.
          box(column+.098*s,2.176,z,.081,.641,.911,0x181f27)
          for(let m=0;m<3;m++){
            box(column+.146*s,2.352-m*.168,z-.206,.021,.072,.252,[0xffd594,0xd59c78,0xb58d68][m],[.5,.01,.246])
            box(column+.146*s,2.352-m*.168,z+.183,.028,.04,.339,0xe3e4d1,[.5,.01,.222])
          }
          box(column+.191*s,1.295,z,.381,.093,.955,0x826247,timber)
          for(let m=0;m<6;m++){
            const h=.132+.217*sin(m*13.31+j*6.65)**2
            box(column+.193*s,1.342+.5*h,z-.353+m*.117,.199,h,.093,[0x743928,0x596575,0x565954,0xc3986c][(m+j)%4],[.67,0,.109])
          }
          box(wx,1.817,s*3.99,.904,.63,.086,0x512b21,timber)
          for(let k=0;k<4;k++)box(wx,1.62+.13*k,s*4.054,.847,.034,.049,0xc59672,[.57,0,.153])
        }
      }
    }

    box(21.5,3.61,0,12.4,.64,11.48,stone,concrete)
    box(21.5,3.944,0,12.42,.052,11.51,0xb9b8b0)
    for(const s of [-1,1]){
      const palette=[0xa0a29f,0x999c9d,0x8f979c,0x9fa3a1]
      for(let i=0;i<9;i++){
        const side=s>0?i:8-i,x=16.01+i*1.37,z=(i-4)*1.255
        if(side>=1&&side<=4){
          glazing.box(x,1.703,s*5.411,1.35,3.16,.076,0x294056)
          box(x,3.04,s*5.311,1.146,.069,.048,0xffb663,lamp)
          box(x+.65,1.694,s*5.47,.074,3.26,.11,soot)
          box(x,1.4,s*5.48,1.36,.055,.071,iron)
        }else{
          box(x,1.662,s*5.101,1.355,3.255,1.146,palette[(i+2)%4],concrete)
        }
        if(i>=2&&i<=5){
          glazing.box(21.5+s*5.957,1.703,z,.085,3.17,1.25,0x293e54)
          box(21.5+s*5.834,3.06,z,.04,.068,1.07,0xffb667,lamp)
          box(21.5+s*6.027,1.694,z+.584,.09,3.26,.082,iron)
        }else box(21.5+s*5.631,1.662,z,1.14,3.255,1.238,palette[(i+1)%4],concrete)
      }
      // Upper boarding hall along both sides of the turning loop.
      const base=s>0?25.405:17.595
      box(base,6.48,s*5.17,4.12,5.13,.28,0x533424)
      // Expose the cabin and machinery behind the glass instead of closing
      // the whole room with a dark, reflective wall.
      const n=mobile?18:31,wide=4.09/n
      for(let j=0;j<n;j++){
        const x=(s>0?23.36:15.55)+(j+.5)*wide
        box(x,6.52,s*5.337,wide*.89,5.09,.242,[0x965431,0xb96935,0xb76f45,0xa05931,0xc17a43][(j*3+(j>>1))%5],timber)
      }
      const from=s>0?15.53:19.61,spacing=7.86/6
      for(let j=0;j<=6;j++)box(from+j*spacing,6.52,s*5.27,.105,5.1,.153,soot,steel)
      glazing.box(from+3.93,6.52,s*5.234,7.86,5.08,.041,0x344b61)
      box(21.5,4.04,s*5.29,11.95,.14,.14,soot,steel)
      box(21.5,8.94,s*5.29,11.95,.13,.14,soot,steel)
      if(!mobile){
        // Insulated transoms, gasket returns, individual pressure-plate caps.
        for(const h of [5.238,7.912]){
          box(from+3.93,h,s*5.281,7.86,.066,.112,soot,steel)
          box(from+3.93,h+.029,s*5.354,7.86,.019,.044,zinc,steel)
        }
        for(let j=0;j<=6;j++){
          const x=from+j*spacing
          box(x,6.546,s*5.354,.068,4.833,.053,0x33414b,steel)
          box(x-.031,6.546,s*5.389,.016,4.834,.025,0x77818a,steel)
          for(const h of [4.183,5.24,7.913,8.828]){
            box(x,h,s*5.384,.142,.16,.062,soot,steel)
            for(const t of [-1,1])box(x,h+t*.046,s*5.419,.037,.035,.022,zinc,steel)
          }
          if(j<6){
            // Low rail-level enamel safety band on the glass.
            for(let k=0;k<6;k++)box(x+.126+k*.211,5.536,s*5.261,.067,.045,.009,0xb5b8ad,steel)
          }
        }
        box(21.5,3.744,s*5.757,12.404,.091,.056,0x424646,steel)
        box(21.5,3.924,s*5.771,12.411,.042,.072,zinc,steel)
        for(let j=0;j<9;j++){
          const x=16+j*1.39
          box(x,3.869,s*5.782,.134,.194,.089,iron,steel)
          box(x,3.862,s*5.836,.072,.056,.021,zinc,steel)
          if(j<8)box(x+.693,4.045,s*5.563,1.304,.121,.302,0xdee6ef,[.843,0,-5])
        }
        for(let i=0;i<5;i++){
          let x=base-1.934+i*.935
          box(x,6.524,s*5.461,.029,5.025,.066,0x764127,timber)
          for(const h of [4.279,5.686,8.518])box(x,h,s*5.496,.043,.042,.032,iron,steel)
        }
      }
      // Floor edge rail with a break at the boarding portal.
      for(let j=0;j<9;j++)box(16+j*1.39,4.51,s*5.658,.055,1.09,.06,zinc,steel)
      for(const h of [4.31,4.74,5.06])box(21.5,h,s*5.66,11.62,.054,.056,zinc,steel)
      for(const x of [15.58,27.51]){
        box(x,6.44,s*4.497,.236,5.14,.257,soot,steel)
        box(x,4.50,s*4.988,.063,1.085,.067,iron,steel)
        for(const h of [4.31,4.74,5.06])box(x,h,s*5.021,.063,.056,1.26,zinc,steel)
      }
      // Fluorescent battens cast into the underside of the canopy.
      for(let j=0;j<4;j++){
        box(16.69+j*3.11,8.916,s*4.463,2.58,.124,.173,iron,steel)
        box(16.69+j*3.11,8.842,s*4.463,2.43,.034,.142,0xffca91,lamp)
      }
    }
    // Slanted ivory number, with an actual opening in the zero.
    function number(x,z,s){
      function p(a,h){return [x+s*(a+h*.162),6.05+h,z]}
      const stroke=(a,b,c,d)=>link(p(a,b),p(c,d),.241,ivory,.186,false,[.59,.03,.315])
      stroke(-1.12,.065,-1.12,1.745);stroke(-.33,.065,-.33,1.745)
      stroke(-1.26,.16,-.20,.16);stroke(-1.26,1.65,-.20,1.65)
      stroke(.177,1.65,1.17,1.65);stroke(1.045,1.67,.321,.042)
      box(x,8.341,z,.95,.124,.32,iron,steel);box(x,8.27,z,.82,.046,.27,0xffc78f,lamp)
    }
    number(17.61,-5.541,-1)
    box(27.49,6.44,0,.34,5.16,10.6,0x7b4630)
    for(let j=0;j<(mobile?42:74);j++){
      const step=10.57/(mobile?42:74)
      box(27.687,6.44,-5.285+(j+.5)*step,.092,5.16,step*.82,j%2?0xaf673f:0x945531,timber)
    }
    // Side landing and stairs on the return facade.
    box(27.784,5.331,2.16,.141,2.716,1.7,iron)
    box(28.21,3.896,2.27,1.337,.134,2.342,iron)
    for(let j=0;j<19;j++){
      const y=3.78-.203*j,z=1-j*.304
      box(28.272,y,z,1.144,.112,.333,zinc,steel)
      if(j%3===0)box(28.79,y+.54,z,.051,1.097,.054,iron,steel)
    }
    link([28.79,4.86,1],[28.79,1.2,-4.47],.062,iron)
    link([28.79,3.67,1],[28.79,.01,-4.47],.165,iron)
    // Boarded return wall, maintenance access, drive cabinet and deck.
    box(27.29,5.433,1.92,.076,2.78,1.73,iron,steel)
    box(27.236,5.893,1.92,.045,.84,1.33,0x1e3243,tint)
    box(27.202,5.122,2.51,.070,.095,.27,zinc,steel)
    box(27.209,7.65,1.92,.16,.105,1.98,0xffbd7c,lamp)
    box(27.073,4.84,-1.42,.44,1.71,2.32,iron,steel)
    for(let i=0;i<6;i++)box(26.83,4.64+i*.131,-1.42,.047,.04,1.96,soot)
    for(let i=0;i<21;i++)box(27.28,6.531,-4.9+i*.48,.051,4.94,.044,0x4b3324)
    for(const z of [-2.61,2.61]){
      box(18.7,3.984,z,6.75,.032,2.47,0x424955)
      for(const side of [-1,1])box(18.7,3.988,z+side*1.30,6.75,.037,.069,0xe3a24e)
    }
    for(const s of [-1,1]){
      for(let i=0;i<3;i++)box(21.5+s*6.011,1.304+i*.531,-.57,.097,.055,4.96,iron,steel)
      box(21.5+s*6.038,1.36,-.56,.114,.067,.58,zinc,steel)
      box(21.5+s*6.195,3.26,0,.046,.071,11.32,iron,steel)
      box(21.5+s*6.196,3.95,0,.042,.057,11.42,soot)
      box(21.5+s*6.206,3.38,0,.042,.041,11.42,zinc)
      if(s>0)for(let j=0;j<7;j++)box(14.485,9.64,-3.09+1.03*j,.023,.951,.017,edging)
      for(let i=0;i<4;i++){
        box(17.34+i*2.217,8.906,s*2.1,.312,.25,4.12,iron,steel)
        box(17.34+i*2.217,8.736,s*2.1,.22,.036,3.36,0xffd39b,lamp)
      }
    }
    // The passage reserves ±1.3 m around each centre line for the cabins.
    // Continuous carrier channels flank the moving grip and return atop the
    // concrete pier. The last tyre bed clears the turntable.
    const gun=0x313947,rim=0x939aa0,pale=0xded5bf,ochre=0xdd8930
    for(const s of [-1,1]){
      const z=s*lane
      for(const dz of [-.46,.74]){
        const side=z+s*dz
        box(17.45,8.511,side,5.49,.39,.112,gun,steel)
        for(const y of [8.33,8.71])box(17.45,y,side,5.57,.06,.212,rim,steel)
        box(17.45,8.061,side,5.63,.137,.137,zinc,steel)
        for(let i=0;i<5;i++)box(14.754+i*1.35,8.443,side,.089,.997,.091,gun,steel)
      }
      if(!mobile)for(let i=0;i<10;i++){
        const x=15.04+i*.534
        link([x,8.416,z-s*.14],[x,8.416,z-s*.353],.425,rubber,.425,true)
        link([x,8.416,z-s*.094],[x,8.416,z-s*.409],.234,ochre,.234,true)
      }
      // Roof ribbing under the canopy and continuous lintels on the glazing.
      for(let i=0;i<8;i++){
        let x=14.858+i*1.845
        box(x,8.949,s*2.53,.101,.157,5.174,gun,steel)
        if(!mobile)box(x,8.871,s*2.53,.154,.029,5.174,rim,steel)
      }
      box(21.48,8.68,s*5.149,12.02,.317,.225,gun,steel)
      box(21.48,8.529,s*5.149,12.04,.071,.257,rim,steel)
      if(s===1)box(15.62,8.674,0,.276,.201,10.56,gun,steel)
      for(const x of [15.74,20.42,26.97]){
        box(x,6.247,s*4.972,.262,4.601,.168,gun,steel)
        box(x,4.097,s*4.972,.42,.278,.345,zinc,steel)
        box(x,6.288,s*4.845,.103,4.416,.086,zinc,steel)
        link([x,7.46,s*4.95],[x-1.01*(x>17?1:-1),8.542,s*4.95],.129,zinc)
      }
      box(21.52,4.069,s*4.382,11.94,.184,.993,0x696059,concrete)
      box(21.52,4.171,s*3.976,11.94,.019,.128,0xf4be5b,[.57,.09,.19])
      if(!mobile)for(let i=0;i<31;i++)box(15.824+i*.374,4.171,s*4.537,.016,.012,.68,gun,steel)
      // A warm strip beneath the perimeter apron reads through the glass.
      box(21.58,8.399,s*4.352,11.201,.21,.242,gun,steel)
      box(21.58,8.293,s*4.319,11.053,.061,.178,0xffb566,lamp)
    }
    box(18.46,6.407,0,.436,4.904,.376,gun,steel)
    box(18.46,4.206,0,.668,.436,.629,stone,concrete)
    for(const s of [-1,1]){
      link([18.46,7.54,0],[18.46,8.82,1.581*s],.202,rim)
      box(18.46,8.666,1.21*s,.364,.207,2.496,gun,steel)
      box(18.46,8.666,2.42*s,.65,.28,.41,gun,steel)
      box(18.46,6.197,.205*s,.081,4.127,.044,zinc,steel)
      // Perforated cable trays fastened to the back wall.
      box(26.973,7.25,s*1.908,.293,.169,3.829,gun,steel)
      box(26.842,7.21,s*1.908,.073,.06,3.82,bronze,steel)
    }
    // Hub, ring girder, inspection walkway and maintenance rails.
    piece(tube,turn,6.111,0,1.095,4.29,1.095,0xc8beb1,concrete)
    piece(tube,turn,4.183,0,1.386,.436,1.386,stone,concrete)
    piece(tube,turn,8.36,0,1.671,1.065,1.671,iron,steel)
    for(const [y,w,h,c] of [[7.58,1.41,.161,gun],[7.764,1.714,.241,ochre],[7.954,1.886,.101,iron],[8.72,2.28,.097,pale]])piece(tube,turn,y,0,w,h,w,c,steel)
    const n=mobile?18:36
    for(let k=0;k<n;k++){
      const p=(i,r,h)=>[turn+r*cos(i*PI*2/n),h,r*sin(i*PI*2/n)]
      const band=(r,y,h,w,c,m=steel)=>{
        const a=(k+.5)*PI*2/n
        q.setFromAxisAngle(yUp,-a)
        piece(cube,turn+r*cos(a),y,r*sin(a),w,h,2*(r+w/2)*Math.tan(PI/n)+.004,c,m,true)
      }
      // Inward facing pulley cheeks leave the hook travelling outboard.
      band(2.365,8.109,.307,.191,gun)
      band(2.373,7.955,.113,.228,ochre)
      band(2.373,8.273,.112,.218,pale)
      band(2.887,8.514,.278,.218,iron)
      band(2.887,8.351,.116,.284,rim)
      if((k*12)%n===0){
        link(p(k,.59,8.09),p(k,2.42,8.09),.173,zinc,.164)
        link(p(k,2.931,8.484),p(k,2.931,8.964),.068,rim)
        if(!mobile)link(p(k,.65,7.823),p(k,2.294,8.026),.093,gun)
      }
      if(!mobile){
        band(2.935,8.766,.042,.042,pale)
        band(2.935,8.944,.05,.056,rim)
        link(p(k,2.957,8.456),p(k,3.046,8.456),.069,ochre)
        link(p(k,2.46,7.968),p(k,2.46,8.268),.065,rim)
      }
    }

    // Rounded aluminium cornice, narrow shadow gaps and wind-loaded cap.
    shell(21.5,0,[
      [9.02,6.85,6.12,soot],[9.11,6.95,6.21,iron],
      [9.17,6.98,6.24,edging,enamel],[9.26,7,6.26,red,enamel],
      [10.04,7,6.26,0xcd251c,enamel],[10.09,7,6.26,edging,enamel],[10.15,6.99,6.25,soot]
    ],2.5,mobile?4:9,soot)
    shell(21.5,0,[
      [10.13,7,6.26,0x9eafd1,[.93,0,-5]],[10.31,7.02,6.28,snow,[.93,0,-5]],[10.52,6.91,6.17,snow,[.93,0,-5]],[10.68,6.63,5.89,snow,[.93,0,-5]],[10.77,6.07,5.33,snow,[.93,0,-5]]
    ],2.45,mobile?5:12,snow,.143)
    if(!mobile){
      for(const s of [-1,1]){
        box(21.5,9.103,s*6.217,9.025,.057,.063,0x272328,steel)
        box(21.5,9.173,s*6.251,8.965,.031,.053,0xc96749,steel)
        for(let j=-4;j<=4;j++){
          const a=21.5+j*1.023
          box(a,9.617,s*6.266,.018,.929,.018,edging)
          for(const h of [9.295,9.966])box(a-.061,h,s*6.274,.036,.04,.025,bronze,steel)
        }
        // Recessed warm strips in paired black baffles. Their glow on
        // perforated metal and the upper pressure plates is analytic.
        for(let j=0;j<6;j++){
          const x=16.108+j*1.938
          box(x,9.001,s*5.746,1.514,.107,.196,soot,steel)
          box(x,8.939,s*5.757,1.315,.039,.129,0xffc48a,lamp)
        }
      }
      const ice=new T.ConeGeometry(1,1,5)
      for(let i=0;i<38;i++){
        const h=.13+.237*sin(2.47*i)**12
        q.setFromUnitVectors(yUp,temp.set(.057*sin(i),-1,.036).normalize())
        if(i<17)piece(ice,14.51,10.17-h*.33,-3.41+i*.409,.047,h,.051,snow,undefined,true)
        else piece(ice,17.34+(i-17)*.403,10.18-h*.33,6.252,.046,h,.052,snow,undefined,true)
      }
      ice.dispose()
    }
    // The bank sits on surveyed terrain. Its outside verts are buried, so
    // no elevated skirts are needed even at the steep downhill corner.
    const powder=[.934,0,-5]
    function sweep(columns,rows,sample){
      const points=[],indices=[]
      for(let i=0;i<=columns;i++)for(let j=0;j<=rows;j++){
        points.push(...sample(i/columns,j/rows))
        if(i<columns&&j<rows){
          const a=i*(rows+1)+j,b=a+rows+1
          indices.push(a,a+1,b,b,a+1,b+1)
        }
      }
      const shape=new T.BufferGeometry()
      shape.setAttribute('position',new T.Float32BufferAttribute(points,3))
      shape.setIndex(indices);shape.computeVertexNormals()
      piece(shape,0,0,0,1,1,1,snow,powder)
      shape.dispose()
    }
    for(let front=0;front<2;front++){
      sweep(mobile?36:82,mobile?5:11,(t,v)=>{
        const f=(front?11.98:13.7)*t
        const pile=.46+.203*cos(1.189*f)+.115*cos(2.744*f+.46)+.054*sin(5.14*f)
        const rough=.056*sin(3.42*f+v*5.)+.033*cos(6.642*f+v*9.1)+.023*sin(12.41*f+v*6.92)*cos(8.*v-.95*f)
        const r=v*(1.614+.89*pile+rough)-.456
        let x=front?15.26-r:14.81+f,z=front?-5.79+f:5.7+r
        const d=58+sx*x-cx*z,wx=centre(58)+cx*x+sx*z
        // Clip to the outer ski verge in world space.
        const margin=wx-centre(d)-12.076
        x+=max(0,-margin)*1.053
        const y=terrain(centre(58)+cx*x+sx*z,58+sx*x-cx*z)+20.5
        const cut=front&&z<3.54&&z>-2.661 ? .05 : 1
        const verge=min(1,max(0,margin*1.36))
        const drift=((.32+.61*pile)*(.97+.135*cos(v*8.1+f*.32))*(1.-v*v)+rough*.612)*cut
        let height=y+(drift+.159*(1.-v))*verge-.092-.25*v**5-.422*(1.-verge)-.639*(2*t-1)**14
        if(front&&x>14.36&&z>-2.66&&z<3.72)height=min(.102,height)
        return [x,height,z]
      })
    }
    // Wind-softened cornice with an uneven undercut and patches of ice.
    for(let front=0;front<2;front++){
      sweep(mobile?47:103,mobile?4:7,(t,v)=>{
        const f=t*(front?7.51:8.983),a=v*3.298-.47
        const r=.057*cos(13.56*f)+.041*sin(23.18*f+v)+.019*cos(57.93*f+v*4.)
        const k=.162+.037*cos(1.92*f)+r*.153
        const face=.019+k*sin(a)-.199*(t*2-1)**14
        const y=10.245+k*cos(a)+r*.491-.023*cos(8.464*f)
        return front?[14.62-face,y,-3.775+f]:[17.03+f,y,6.132+face]
      })
    }


  }
  // Smooth approach to the level station rail. The lift climbs towards the
  // left pylon. The long uphill span clears the stone outcrop behind it.
  function villageRope(x){
    if(x< -21.5)return bay+14.42-(x+21.5)*.45365+.00053*(x+21.5)**2
    if(x<10)return bay+.388*(13-x)+1.034*((10-x)/31.5)**2
    if(x<16)return bay+.388*(16-x)**2/12
    return bay
  }
  const main=new T.Group()
  main.name='07 · ridge gondola'
  scene.add(main)
  const spans=[],left=-230,right=230
  function span(d,floor,rope,towers,bayEnd=false){
    const group=new T.Group(),b=batch(),o=centre(d)
    group.position.set(o,floor,-d);group.rotation.y=yaw;group.name='Cable '+d+' m'
    main.add(group)
    for(const x of towers){
      const y=terrain(o+x*cx,d+x*sx)-floor
      pylon(b,x,y,rope,bayEnd)
    }
    const end=bayEnd?turn:right
    for(const side of [-1,1]){
      const at=x=>[x,rope(x),side*lane]
      for(let x=left;x<end;){
        const next=min(end,x+(abs(x)<32?1.5:13))
        b.link(at(x),at(next),.071,soot,.071,false,steel)
        x=next
      }
    }
    if(bayEnd){
      const glass=batch()
      terminal(b,glass);uphillHall(b,glass)
      const skin=new T.Mesh(glass.geometry(),windowGlass)
      skin.name='Boarding hall · curtain wall'
      group.add(skin)
      const p=i=>[turn+lane*sin(i*PI/28),bay,lane*cos(i*PI/28)]
      for(let i=0;i<28;i++)b.link(p(i),p(i+1),.08,soot)
    }
    const frame=new T.Mesh(b.geometry(),solid)
    frame.name=bayEnd?'07 · platform, turning loop, tower and rope':'Steel pylons and rope'
    frame.castShadow=!mobile||bayEnd;frame.receiveShadow=true;group.add(frame)
    // Integrate travel time once from arc length. Use the identical rope
    // function for the clamps, so the body stays vertical on changing grades.
    const times=[0],step=.25,count=Math.ceil((end-left)/step)
    for(let j=1;j<=count;j++){
      const x=end-step*j,a=max(0,min(1,(x-9)/9))
      const v=bayEnd?5.46-4.19*a*a*(3-2*a):5.46
      times.push(times[j-1]+hypot(step,rope(x)-rope(x+step))/v)
    }
    function position(t){
      let lo=0,hi=count
      while(hi>lo+1){const mid=(lo+hi)>>1;if(times[mid]>t)hi=mid;else lo=mid}
      return end-step*(lo+(t-times[lo])/(times[hi]-times[lo]))
    }
    group.updateMatrix()
    spans.push({d,group,rope,position,duration:times[count],bayEnd})
  }
  span(58,-20.5,villageRope,[-21.5],true)
  span(629,baseY(629),x=>21+.171*x+.00066*x*x,[-20,36])
  span(896,baseY(896),x=>25-.176*x+.00057*x*x,[-30,20])
  span(1568,baseY(1568),x=>27-.21*x+.00073*x*x,[-35,43])
  const cabins=[true,false,true].map((detail,i)=>{
    const mesh=new T.InstancedMesh(i===2?grip():car(detail),solid,detail?24:88)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name=i===2?'Grips':detail?'Panoramic cars · near':'Panoramic cars · distant'
    mesh.frustumCulled=false;mesh.castShadow=detail;mesh.receiveShadow=detail&&!mobile
    main.add(mesh)
    return mesh
  })
  const panoramas=new T.InstancedMesh(panes(),windowGlass,24)
  panoramas.name='Curved laminated windows'
  panoramas.instanceMatrix=cabins[0].instanceMatrix
  panoramas.frustumCulled=false;panoramas.renderOrder=-1
  main.add(panoramas)
  cube.dispose();tube.dispose()
  const unit=new T.Object3D(),arcTime=PI*lane/1.27
  return (d,t,blue=0)=>{
    dusk.value=blue
    for(const m of cabins)m.count=0
    for(const {d:q,group,rope,position,duration,bayEnd} of spans){
      group.visible=q>d-79&&q<d+(mobile?194:248)
      if(!group.visible)continue
      const period=bayEnd?4.6:6.5,turnTime=bayEnd?arcTime:0
      const cycle=((t+q*.071)%period+period)%period
      for(let at=cycle-Math.ceil(duration/period)*period;at<duration+turnTime;at+=period){
        if(at< -duration)continue
        let x,z,a,y
        if(bayEnd&&at>=0&&at<turnTime){
          a=at*PI/turnTime;x=turn+lane*sin(a);z=lane*cos(a);y=bay
        }else{
          const outbound=at>=turnTime
          a=outbound?PI:0;z=outbound?-lane:lane
          x=position(outbound?at-turnTime:-at);y=rope(x)
        }
        const near=abs(x)<(mobile?32:47)&&abs(q-d)<85
        unit.position.set(x,y,z)
        unit.rotation.set(sin(t*1.17+at*.44)*.012,a,0,'YXZ')
        unit.updateMatrix()
        const pool=cabins[near?0:1]
        pool.setMatrixAt(pool.count++,mat.multiplyMatrices(group.matrix,unit.matrix))
        if(near){
          const grade=(rope(x+.1)-rope(x-.1))*5
          unit.rotation.set(0,a,atan(grade)*cos(a),'YXZ')
          unit.updateMatrix()
          const grips=cabins[2]
          grips.setMatrixAt(grips.count++,mat.multiplyMatrices(group.matrix,unit.matrix))
        }
      }
    }
    panoramas.count=cabins[0].count;panoramas.visible=panoramas.count>0
    for(const mesh of cabins){
      mesh.visible=mesh.count>0
      if(mesh.visible)mesh.instanceMatrix.needsUpdate=true
    }
  }
}
