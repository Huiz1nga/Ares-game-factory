import * as T from 'three'
import {Kit,mat} from './geo.js'
import {road} from './road.js'
import {rng} from './config.js'
import {basin} from './course.js'
import {freightYard} from './yard.js'
import {elevation as heightAt,jumps as oldJumps,dockJumps,raceJumps,nx,nz,scale,unit,bias,x0,z0} from './soil.js'

export function mudscape(scene,m,tex,clock,low,sun,course=basin){
  const {at,length,walls,dock,halfWidth}=course
  const jumps=dock===2?raceJumps:dock?dockJumps:oldJumps
  const elevation=(x,z)=>heightAt(x,z,dock)
// Non-uniform grid. The core uses a 16.7 cm mesh (33 cm on touch);
// the outer skirt reaches the distant river and valley walls.
function relief(low){
  const density=low?3:6,X=84*density,Z=126*density
  const geo=new T.PlaneGeometry(1,1,X+4,Z+4).rotateX(-Math.PI/2)
  const pos=geo.attributes.position
  let k=0
  for(let j=-2;j<=Z+2;j++){
    const z=j===-2?-265:j===-1?-36:j===Z+1?101:j===Z+2?265:j/density-32
    for(let i=-2;i<=X+2;i++){
      const x=i===-2?-300:i===-1?-46:i===X+1?46:i===X+2?300:i/density-42
      pos.setXYZ(k++,x,elevation(x,z),z)
    }
  }
  geo.computeVertexNormals()
  return geo
}

// The compacted surface is painted once in world metres. Red is the course mask,
// green the rut depth, blue the sidewall and tread disturbance. Both lines
// survive at the crossing. The live skid and splash layers render independently.
function ruts(low) {
  const canvas=document.createElement('canvas'),scale=low?9:18
  canvas.width=96*scale;canvas.height=128*scale
  const c=canvas.getContext('2d'),rand=rng(911)
  c.fillStyle='#000';c.fillRect(0,0,canvas.width,canvas.height)
  c.scale(scale,scale);c.translate(48,32)
  c.lineCap=c.lineJoin='round'
  const path=(lane,wave,freq,phase)=>{
    c.beginPath()
    for(let i=0;i<840;i++){
      const t=i/840*2*Math.PI
      const p=at(i/840*length,lane+wave*(Math.cos(freq*t+phase)+.24*Math.sin(t*13+phase*.8)+.034*Math.sin(t*39)))
      c.lineTo(p.x,p.z)
    }
    c.closePath()
  }
  function stroke(w,tone,dashes=[]){
    c.lineWidth=w;c.strokeStyle=tone;c.setLineDash(dashes);c.stroke()
  }
  path(0,0,0,0)
  for(let i=0;i<=7;i++)stroke(2*halfWidth+1.4-.4*i,'rgb('+(18+i*33)+',0,0)')
  c.globalCompositeOperation='lighter'
  for(let i=0;i<14;i++){
    const lane=(i-6.5)*.82,phase=rand()*6.28,w=.29+rand()*.74,f=2+Math.floor(rand()*4)
    for(const side of [-.824,.824]){
      path(lane+side,w,f,phase)
      stroke(.69,'#000b0c')
      stroke(.33,'#001b0b')
      stroke(.206,'#002413')
      stroke(.156,'#00063a',[.059,.116])
      stroke(.059,'#00150f',[.33,.22,.65,.245])
    }
  }
  const t=new T.CanvasTexture(canvas)
  t.flipY=false;t.anisotropy=low?2:8
  return t
}

function mud(scene,tex,sun,low,clock){
  // Reuse the same reflected camera, clipping rules and HDR target as the valley.
  const base=road(scene,tex,sun,low),m=base.obj.material
  base.obj.geometry.dispose()
  base.obj.geometry=relief(low)
  const grooves=ruts(low)
  const imprint=new T.DataTexture(new Uint8Array(nx*nz).fill(bias),nx,nz,T.RedFormat,T.UnsignedByteType)
  imprint.magFilter=imprint.minFilter=T.LinearFilter;imprint.needsUpdate=true
  m.addEventListener('dispose',()=>imprint.dispose())
  let lastSoil,lastT,lastRev
  base.update=(soil,t)=>{
    if(!soil||lastSoil===soil&&lastT===t&&lastRev===soil.seq)return
    lastSoil=soil;lastT=t;lastRev=soil.seq
    const raster=soil.raster(t)
    if(lastRev===0&&imprint.image.data===raster)return
    imprint.image.data=raster
    imprint.needsUpdate=true
  }
  const rutSampler=`
    uniform sampler2D imprint;
    float depression(vec2 p){
      vec2 q=(p-vec2(${x0}.,${z0}.))*${scale}.+.5;
      return (texture2D(imprint,q/vec2(${nx}.,${nz}.)).r*255.-${bias}.)*${unit};
    }`
  m.addEventListener('dispose',()=>grooves.dispose())
  const lips=(dock===true?[...jumps,...jumps]:jumps).map(p=>new T.Vector4(p.x,p.z,p.sn,p.cs))
  m.customProgramCacheKey=()=> 'alluvium-05'
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{lips:{value:lips},imprint:{value:imprint},furrows:{value:grooves},stones:{value:tex},skyLight:{value:sun},mirror:{value:base.rt.texture},time:clock})
    s.vertexShader=rutSampler+'varying vec3 worldP;varying vec4 projected;\n'+s.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.y-=depression(position.xz);`)
      .replace('#include <project_vertex>',`
      #include <project_vertex>
      worldP=transformed;projected=gl_Position;`)
    s.fragmentShader=rutSampler+`
      varying vec3 worldP;varying vec4 projected;
      uniform sampler2D stones,furrows,mirror;
      uniform vec3 skyLight;
      uniform float time;
      uniform vec4 lips[2];
      vec2 localRamp(vec2 p,vec4 lip){
        vec2 d=p-lip.xy;
        return vec2(dot(d,lip.wz),dot(d,vec2(lip.z,-lip.w)));
      }
      float square1(float f){return f*f;}
      float wetZone(float d){return 1.-smoothstep(.91,1.09,d);}
    `+s.fragmentShader.replace('#include <color_fragment>',`
      vec2 p=worldP.xz;
      float x=p.x,z=p.y;
      vec3 bed=texture2D(stones,p*.00065).rgb-.5;
      vec3 dirt=texture2D(stones,p*.0042).rgb-.5;
      vec3 clod=texture2D(stones,p*.0213).rgb-.5;
      vec3 grit=texture2D(stones,p*.087).rgb-.5;
      vec3 fines=texture2D(stones,p*.254).rgb-.5;
      float mixDirt=.39*bed.r+.29*dirt.b+.24*clod.r+.12*grit.g;
      vec3 r=texture2D(furrows,(p+vec2(48.,32.)+.028*clod.rg+.013*grit.gb)/vec2(96.,128.)).rgb;
      float pathDepth=depression(p);
      float trail=smoothstep(.00045,.019,pathDepth);
      float heap=smoothstep(.0003,.011,-pathDepth);
      float trench=clamp(.58*r.g+.14*r.b,0.,1.);
      float shoulder=1.-smoothstep(.14,.89,r.r+mixDirt*.56);
      float groove=trench*(.85+.69*dirt.r+.43*grit.r);
      // The transitions follow course.surface(). Small-scale edge breakup is cosmetic.
      float crossing=square1((x+1.45*sin(z*.39))*.1)+square1((z-32.)/9.);
      float pool=square1((x-7.)*.1)+square1((z-80.)/4.8);
      float deep=wetZone(min(crossing,pool)+mixDirt*.68);
      float gravel=1.-smoothstep(3.52,4.48,z-1.8*sin(x*.48)+mixDirt*2.6);
      float damp=max(1.-smoothstep(2.5,3.1,crossing),smoothstep(70.3,71.7,z-1.7*sin(x*.39)));
      damp=max(damp,1.-smoothstep(.0,1.,max(x+21.,z-26.)+.42))*(1.-gravel);
      float river=1.-smoothstep(-33.,-30.6,z+bed.r*1.9+dirt.b*.52);
      float wetness=.316+.23*damp+.192*groove+.88*mixDirt+.29*bed.g+.073*grit.b-.107*gravel;
      float flood=smoothstep(.53,.632,wetness);
      flood=max(river,max(deep,flood*(1.-shoulder*.87)));
      flood*=1.-.87*smoothstep(.08,.62,worldP.y);
      flood=mix(flood,.38+.42*damp,trail*(1.-deep)*.77);
      wetness=max(flood,clamp(wetness,0.,1.));
      float stone=smoothstep(.23,.42,grit.g+.34*fines.b+.17*clod.r);
      vec3 clay=mix(vec3(.184,.091,.044),vec3(.107,.048,.026),damp);
      clay=mix(clay,vec3(.217,.165,.123),gravel);
      clay*=1.+.92*bed.g+.59*dirt.g+.65*clod.r+.83*grit.r+.69*fines.r;
      clay=mix(clay,mix(vec3(.062,.074,.027),vec3(.133,.097,.044),smoothstep(.06,.37,bed.r+dirt.g*.38))*(.86+clod.g+dirt.g+.72*grit.r),shoulder);
      clay+=vec3(.105,.09,.075)*stone*(.43+gravel);
      clay*=clamp(1.-.63*groove-.46*r.b,.19,1.);
      clay*=1.-.54*wetness;
      clay=mix(clay,vec3(.06,.025,.013)*(.91+.44*clod.g),flood);
      clay=mix(clay,vec3(.014,.049,.054),river);
      clay*=1.-trail*(.53+.11*damp);
      clay+=heap*vec3(.055,.034,.017)*(.83+clod.r+.47*dirt.b);
      clay+=vec3(.018,.012,.006)*trail*stone;
      // Worn lime and oxide markings are aligned with the surveyed jump axes.
      vec2 ramp=localRamp(p,${dock===2?'p.x<0.':'z>32.'}?lips[0]:lips[1]);
      float sxr=abs(ramp.x),along=ramp.y;
      if(sxr<7.8 && along> -7.8 && along<.4){
        float cut=clamp(.53+grit.r*1.02+.78*fines.g+clod.b*.53-.31*groove,.0,1.);
        cut*=1.-.94*trail;
        float end=1.-smoothstep(.107,.179,abs(along+.34+grit.g*.056));
        float side=1.-smoothstep(.084,.146,abs(sxr-7.32+grit.g*.047));
        float hatch=1.-smoothstep(.32,.41,abs(fract((along+.67*sxr)*.78)-.5));
        float taper=smoothstep(-7.7,-6.3,along)*(1.-smoothstep(-1.1,-.09,along));
        // The first outside kicker alone is red. An unpainted lane remains
        // between the outer marks to keep the landing and other cars readable.
        float kicker=${dock===2?'(p.x<0.?1.-smoothstep(-3.8,-3.5,ramp.x):smoothstep(3.2,3.55,ramp.x))':dock?'0.':'step(32.,z)*(1.-smoothstep(-5.56,-5.36,ramp.x))'};
        float edge=smoothstep(6.34,6.55,sxr);
        edge=max(edge,kicker);
        clay*=1.-.28*taper*(edge+.28);
        clay=mix(clay,mix(vec3(.68,.34,.061),vec3(.73,.096,.014),kicker),taper*edge*hatch*cut);
        clay=mix(clay,vec3(.73,.62,.39),max(end,taper*side)*cut*.79);
      }
      // Faded lime checkers at the physical lap seam.
      float stripe=1.-smoothstep(.51,.59,abs(z-68.062)+mixDirt*.34);
      float squares=mod(floor((x+28.)*1.89)+floor((z-68.062)*1.89),2.);
      stripe*=1.-smoothstep(7.38,7.58,abs(x+28.));
      clay=mix(clay,vec3(.74,.67,.53),stripe*(.29+.57*squares)*smoothstep(.05,.62,grit.g+.43-.53*groove));
      diffuseColor.rgb=max(clay,vec3(.003));`)
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=mix(.91-.36*wetness,.268,flood);
        roughnessFactor=clamp(roughnessFactor-.08*trail+.18*heap,.17,.89);`)
      .replace('#include <normal_fragment_maps>',`
        // Derive the tangent perturbation from the same packed height that
        // darkens the rut troughs. The gradient fades out under standing water.
        float ht=clod.r*.006+grit.r*.001+fines.g*.0003-groove*.022+stone*.0013;
        vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition);
        vec3 rx=cross(vy,normal),ry=cross(normal,vx);
        float area=dot(vx,rx);
        vec3 slope=(dFdx(ht)*rx+dFdy(ht)*ry)*sign(area)/max(.0000001,abs(area));
        normal=normalize(normal-(.63-.626*flood)*clamp(slope,-.32,.32)+(grit*.119+fines*.095)*(1.-flood));
        float sx=depression(p+vec2(.063,0.))-depression(p-vec2(.063,0.));
        float sz=depression(p+vec2(0.,.063))-depression(p-vec2(0.,.063));
        vec3 berm=viewMatrix[0].xyz*sx+viewMatrix[2].xyz*sz;
        normal=normalize(normal+berm*(7.9-6.2*flood));`)
      .replace('#include <opaque_fragment>',`
        vec2 uv=projected.xy/projected.w*vec2(.5,-.5)+.5;
        vec3 ray=normalize(cameraPosition-worldP);
        float fresnel=pow(1.-clamp(ray.y,0.,1.),3.);
        vec2 wave=texture2D(stones,p*vec2(.005,.022)+time*vec2(.0008,.0012)).rg-.5;
        vec2 ripple=(grit.gb*.42+clod.gb+wave*.62)*vec2(.022,.093)*(1.-.924*flood);
        ripple+=wave*vec2(.012,.042)*max(river,deep);
        vec3 water=texture2D(mirror,uv+ripple).rgb*.69+texture2D(mirror,uv-ripple*.73).rgb*.31;
        vec3 h=normalize(ray+skyLight);
        float glint=exp(-square1(h.x*19.)-square1(h.z*6.));
        water+=vec3(1.,.45,.16)*glint*(.88+grit.g+clod.b);
        float amount=mix(.015+.068*wetness,.144+.212*fresnel,flood)*(1.-.86*shoulder*(1.-river));
        amount*=1.-.78*smoothstep(.22,1.21,worldP.y);
        outgoingLight=mix(outgoingLight,water,amount);
        outgoingLight*=1.-.28*trail*smoothstep(.002,.048,pathDepth);
        // Choppy reservoir water beyond the gravel bank has a much darker bed.
        if(river>.001){
          vec2 chop=texture2D(stones,p*vec2(.008,.037)+vec2(.029,.062)*wave-time*.002).rb-.5;
          vec2 shift=vec2(.017,.084)*(chop+wave*.87+grit.xy*.16);
          vec3 shore=texture2D(mirror,uv+shift).rgb;
          vec3 waterline=vec3(.014,.043,.052)*(.92+.46*chop.x+.4*wave.y);
          vec3 sheen=min(shore,vec3(1.45))*(.09+.16*fresnel)*(.84+.63*chop.y+.45*wave.x);
          float foam=smoothstep(.22,.52,.64*wave.x+chop.y*.83+clod.g*.29);
          outgoingLight=mix(outgoingLight,waterline+sheen+vec3(.126,.148,.151)*foam,river);
        }
        #include <opaque_fragment>`)
  }
  return base
}

const ivory=mat(0xe3d8b8,.63,.07),verm=mat(0xe04216,.51,.08), black=mat(0x23232a,.76,.04)
const orange=mat(0xf97816,.51,.06,.095),blue=mat(0x087eaa,.52,.05,.09),ash=mat(0x48453d,.79,.08)
const steel=mat(0x988b7f,.41,.46),graphite=mat(0x333941,.44,.61),reflector=mat(0xffbe33,.39,.16,1.06)
const light=mat(0xffe6bc,.28,.09,3.7)

function worn(tex){
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true})
  m.customProgramCacheKey=()=> 'clay-flecks'
  m.onBeforeCompile=s=>{
    s.uniforms.grain={value:tex}
    s.vertexShader='attribute vec3 surface;varying vec3 coat,positionW;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      coat=surface;positionW=position;`)
    s.fragmentShader='uniform sampler2D grain;varying vec3 coat,positionW;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Keep overhead structures from covering the lens in a spin or narrow viewport.
      float cameraGap=distance(cameraPosition,positionW);
      if(positionW.y>.75&&cameraGap<2.45)discard;
      if(positionW.y>4.9&&abs(positionW.z-68.06)<.85&&abs(cameraPosition.z-68.06)<10.4&&cameraPosition.y<4.8)discard;
      vec2 uvG=vec2(positionW.x+.82*positionW.z,positionW.y+.076*positionW.z);
      vec3 abrasion=texture2D(grain,uvG*.061).rgb-.5;
      vec3 wash=texture2D(grain,uvG*.006).rgb-.5;
      float splat=texture2D(grain,positionW.xz*.0018).g;
      float grime=smoothstep(.23,.35, .45*splat+.35*wash.r+abrasion.r*.29+.11-positionW.y*.63);
      diffuseColor.rgb*=1.+.39*abrasion.g+.36*wash.g;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.053,.024)*(.81+.8*wash.r+.53*abrasion.b),.91*grime);
      totalEmissiveRadiance=coat.b*diffuseColor.rgb;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(coat.r+.21*abrasion.g,.125,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=coat.g;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+abrasion*.079);')
  }
  return m
}

// Local right, height and rear axes in metres.
function station(k,{x,z,a}){
  const c=Math.cos(a),s=Math.sin(a)
  const y0=elevation(x,z)
  const pos=(u,y,v)=>[x+c*u-s*v,y0+y,z+s*u+c*v]
  const box=(u,y,v,w,h,d,col,rz=0)=>k.box(...pos(u,y,v),w,h,d,col,[0,-a,rz])
  const panel=(p,q,r,t,color)=>k.quad(pos(...p),pos(...q),pos(...r),pos(...t),color)
  const rod=(p,q,width,col,tube=false)=>k.beam(pos(...p),pos(...q),width,width,col,tube)
  return {pos,box,panel,rod}
}

function wallsAndSigns(k,low){
  const random=rng(331)
  const tire=new T.TorusGeometry(.308,.111,low?4:6,low?10:16)
  for(const [i,[x,z,X,Z]] of walls.entries()){
    const d=Math.hypot(x-X,z-Z),a=Math.atan2(Z-z,X-x),cx=(x+X)*.5,cz=(z+Z)*.5
    if(d<.045)continue
    const start=k.p.length
    const centerY=elevation(cx,cz)
    const {box}=station(k,{x:cx,z:cz,a})
    const cap=(i+1)%7===0,scuff=cap?ash:i%4<2?ivory:verm
    const h=.66+.06*random()
    // Stacks are centred over the matching collision plane.
    if(i%13<3&&d>.86){
      const piles=Math.max(1,Math.round(d/.92))
      for(let p=0;p<piles;p++){
        const t=(p+.5)/piles,u=d/piles*.52
        for(let j=0;j<3;j++){
          const color=j===1&&i%2===0?ivory:black
          k.solid(tire,[x+(X-x)*t,centerY+.115+j*.219,z+(Z-z)*t],[Math.min(1.29,u/.43),1,.98],color,new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,a,.12*random(),'YXZ')))
        }
      }
      box(0,.21,0,d,.42,.452,black)
    }else{
      box(0,.103,0,d+.022,.206,.581,ash)
      box(0,h*.5+.078,0,d+.016,h-.142,.462,scuff)
      box(0,h-.011,0,d+.01,.092,.369,scuff)
      if(d>.75){
        box(d*.36,.527,0,.043,.16,.476,black)
        box(-d*.36,.527,0,.043,.16,.476,black)
        if(i%5===0)box(0,.416,0,.212,.097,.48,reflector)
      }
    }
    // A second metal rail and mesh catch fence above the jump landings.
    if(dock===2&&Math.abs(cz-(cx<0?25:37))<13){
      box(-d*.48,1.35,0,.084,1.58,.096,steel)
      box(0,2.075,0,d+.04,.095,.117,steel)
      box(0,1.09,0,d+.04,.14,.14,scuff)
      if(!low)for(let j=0;j<7;j++)box(0,.758+j*.195,0,d+.011,.015,.021,steel)
    }
    // Keep adjacent wall segments in contact along the ramps.
    if(centerY>.001||elevation(x,z)>.001||elevation(X,Z)>.001){
      for(let j=start;j<k.p.length;j+=3)k.p[j+1]+=elevation(k.p[j],k.p[j+2])-centerY
    }
  }
  // Warning diamonds on approach to the water crossing.
  for(const s of dock?[]:[21,183]){
    for(const sign of [-1,1]){
      const {box}=station(k,at(s,sign*9.08))
      box(0,.944,0,.081,1.9,.081,steel)
      box(0,1.827,0,1,1,.085,black,Math.PI/4)
      box(0,1.827,.049,.906,.906,.033,reflector,Math.PI/4)
      for(const d of [-1,1])box(0,1.827,.078,.687,.129,.036,black,d*Math.PI/4)
    }
  }
  // Slim timber-backed markers on both lips. The red left marker signals
  // the higher bank, with alternating reflective chevrons visible in shadow.
  for(const jump of jumps)for(const sign of [-1,1]){
    const {box,panel,rod}=station(k,at(jump.s-1.38,sign*9.04))
    const color=jump===jumps[0]&&sign<0?verm:orange
    for(const side of [-1,1]){
      rod([.297*side,-.15,0],[.297*side,2.99,0],.095,ash)
      rod([.297*side,1.33,-.06],[.297*side,-.71,-.97],.061,steel)
      box(.306*side,2.38,.115,.056,1.51,.051,ivory)
    }
    box(0,2.37,0,.897,1.73,.128,black)
    box(0,2.37,.071,.789,1.646,.031,color)
    box(0,2.37,.094,.65,1.541,.026,black)
    for(let j=0;j<3;j++)for(const d of [-1,1]){
      const y=1.751+j*.465
      panel([0,y+.254,.13],[.313*d,y,.13],[.313*d,y+.179,.13],[0,y+.433,.13],j===2?ivory:color)
    }
    box(0,3.31,.008,.897,.146,.228,graphite)
    box(0,3.316,.142,.746,.107,.064,reflector)
    for(let i=-1;i<=1;i++)box(.26*i,3.316,.182,.018,.121,.032,graphite)
  }
  // Each board faces vehicles entering its turn. The middle of the X stays clear.
  for(const [begin,side] of dock===2?[[38,1],[75,1],[108,1],[173,1],[210,1],[246,1]]:dock?[[69,1],[122,1],[145,1],[172,-1],[213,1],[284,1]]:[[87,-1],[149,-1],[250,1],[310,1]]){
    for(let j=0;j<4;j++){
      const s=begin+j*3.77
      const {x,z,a}=at(s,-side*9.43)
      const {box,panel}=station(k,{x,z,a:a+side*.59})
      box(0,.873,0,.104,1.739,.095,steel)
      box(0,1.565,0,1.84,.96,.107,black)
      box(0,1.565,.064,1.786,.918,.016,ivory)
      box(0,1.565,.075,1.724,.863,.014,black)
      for(const q of [-.515,0,.515]){
        for(const h of [-1,1]){
          panel([q-.235*side,1.565+h*.364,.09],[q+.023*side,1.565+h*.364,.09],[q+.32*side,1.565,.09],[q+.064*side,1.565,.09],reflector)
        }
      }
    }
  }
}

function windSocks(k,clock,scene){
  const r=rng(105),flags=new Kit()
  // Marshals' flags at the perimeter. Blue and orange teams occupy different bends.
  for(const [s,side] of [[7,-1],[10,-1],[13,-1],[17,-1],[23,1],[27,1],[68,1],[72,1],[76,1],[81,1],[119,1],[121,1],[124,1],[132,-1],[140,1],[164,1],[172,1],[175,1],[178,1],[184,-1],[228,-1],[232,-1],[236,-1],[240,-1],[247,1],[262,-1],[276,-1],[282,-1],[285,-1],[288,-1],[300,1],[303,1],[321,-1],[324,-1]]){
    const p=at(s,side*(halfWidth+1.14+.43*r())),h=4.1+r()*1.4
    const {rod,box}=station(k,p)
    rod([0,0,0],[0,h,0],.051,steel)
    box(0,.38,0,.244,.76,.244,graphite)
    box(0,h,0,.085,.117,.092,ivory)
    const color=(s>110&&s<224||s>275)?blue:orange
    const screen=(u,v)=>[p.x-.88*u,elevation(p.x,p.z)+h-.13-2.49*v-.23*u*v,p.z+.22*u+.22*Math.sin(v*5.5+u*2.3)*u]
    for(let j=0;j<14;j++){
      const a=j/14,b=(j+1)/14
      for(let i=0;i<4;i++){
        const l=i*.25,t=(i+1)*.25
        flags.quad(screen(l,a),screen(t,a),screen(t,b),screen(l,b),(j===2+i||j===5+i||j===11)?ivory:color)
      }
    }
  }
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,side:T.DoubleSide})
  cloth.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n if(length(vViewPosition)<3.)discard;')
    s.uniforms.clock=clock
    s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.z+=.097*sin(position.y*4.+clock*3.+position.x*4.);
      transformed.y+=.047*cos(position.x*5.+clock*3.8);`)
  }
  flags.mesh(scene,cloth,false)
}

function gantry(k){
  const base=at(0),{box,rod}=station(k,base)
  for(const side of [-1,1]){
    const x=9.26*side
    box(x,.425,0,1.34,.85,1.43,ash)
    for(const i of [-1,1])for(const j of [-1,1])box(x+i*.361,3.51,j*.52,.125,6.74,.133,graphite)
    for(let i=0;i<6;i++){
      const y=i*.92+.79
      for(const j of [-1,1]){
        rod([x-.34,y,.52*j],[x+.34,y+.92,.52*j],.069,steel)
        rod([x+.34*j,y,-.52],[x+.34*j,y+.92,.52],.069,steel)
      }
    }
    for(const level of [.99,1.38,1.77,2.16])box(x,level,.534,.78,.36,.083,level===.99||level===1.77?ivory:orange)
    box(x,4.438,.531,1.01,2.51,.093,black)
    for(let i=0;i<3;i++)box(x,3.83+i*.622,.594,.634,.312,.084,light)
  }
  box(0,5.98,0,19.52,1.67,1.044,black)
  box(0,6.88,0,19.68,.18,1.21,steel)
  box(0,5.14,0,19.68,.116,1.23,orange)
  for(const side of [-1,1]){
    for(let j=0;j<4;j++)for(let i=0;i<10;i++){
      if((i+j+1)%2)box(side*(5.766+i*.4),5.39+j*.398,0,.403,.398,1.059,ivory)
    }
    for(const off of [2.9,3.6,4.3])box(side*off,5.039,0,.533,.144,.331,light)
  }
  // Painted stencil letters, readable on approach even without a texture atlas.
  const glyph={
    E:['1111','1000','1110','1000','1111'],C:['1111','1000','1000','1000','1111'],
    H:['1001','1001','1111','1001','1001'],O:['1111','1001','1001','1001','1111'],
    ' ':[],D:['1110','1001','1001','1001','1110'],K:['1001','1010','1100','1010','1001'],R:['1110','1001','1110','1010','1001'],U:['1001','1001','1001','1001','1111'],N:['1001','1101','1101','1011','1001']
  }
  for(const [h,ch] of [...(dock?'DOCK RUN':'ECHO RUN')].entries())glyph[ch].forEach((row,j)=>{
    for(let i=0;i<4;i++)if(row[i]==='1')box((h-3.5)*1.187+(i-1.5)*.202,6.02+(2-j)*.231,.55,.208,.235,.048,h<4?ivory:orange)
  })
}


function paddock(k){
  for(const [x,z,a,col] of [[-5,62,.24,blue],[1.7,63,.24,ivory],[8.4,64.1,.24,orange],[-6,1,-.18,orange],[1,0,-.18,blue],[8,-1,-.18,blue],[-42,42,-.63,blue],[-38,36,-.63,ivory],[42,25,.47,orange],[42,18,.47,blue]]){
    const {box,panel,rod,pos}=station(k,{x,z,a})
    const foot=(u,v)=>{
      const [wx,wy,wz]=pos(u,0,v)
      return elevation(wx,wz)-wy
    }
    for(let s of [-1,1]){
      for(let t of [-1,1]){
        const y=foot(s*2.77,t*2.3)
        rod([s*2.77,y,t*2.3],[s*2.77,2.77,t*2.3],.064,steel)
        rod([s*2.77,2,t*2.3],[s*1.7,2.72,t*2.3],.045,steel)
        rod([s*2.77,2,t*2.3],[s*2.77,2.72,t*1.73],.045,steel)
        box(s*2.77,y+.087,t*2.3,.339,.364,.34,ash)
      }
      box(0,2.695,2.44*s,5.83,.31,.041,col)
      box(0,2.682,2.472*s,1.88,.087,.023,ivory)
      box(2.88*s,2.685,0,.041,.31,4.91,col)
      panel([-2.9,2.85,2.47*s],[2.9,2.85,2.47*s],[1.025,4.05,0],[-1.024,4.05,0],col)
      panel([2.89*s,2.85,2.47],[2.89*s,2.85,-2.47],[1.027*s,4.05,0],[1.023*s,4.05,0],col)
      box(1.1*s,2.578,0,1.2,.078,.086,light)
      const table=foot(s*.52,.38)-.067
      box(s*.52,(table+.75)*.5,.38,.105,.75-table,.34,ash)
      const tool=foot(1.879*s,-.91)-.149
      box(1.879*s,(tool+.751)*.5,-.91,.906,.751-tool,1.102,graphite)
      box(1.879*s,.781,-.91,.985,.098,1.134,steel)
      box(1.89*s,.541,-.91,.232,.052,1.12,black)
    }
    box(0,.79,.4,2.23,.125,.82,ash)
    box(0,.97,.4,.482,.268,.311,black)
  }
  for(const [x,z] of [[-41,63],[42,35],[-42,13],[12,-29],[41,73],[-5,94]]){
    const {box,rod}=station(k,{x,z,a:Math.atan2(x,32-z)})
    box(0,.363,0,.91,.743,.91,ash)
    rod([0,0,0],[0,9.63,0],.172,steel,true)
    box(0,9.13,0,2.91,1.131,.35,graphite)
    for(let i=-2;i<=2;i++)for(let j of [-1,1])box(i*.57,9.13+j*.25,.196,.42,.363,.088,light)
  }
}

function verge(k,low){
  const r=rng(771),lim=low?650:1750
  const stone=new T.IcosahedronGeometry(.54,0)
  for(let i=0;i<lim;i++){
    const s=r()*length,l=(r()>.5?1:-1)*(r()<.42?6.68+r()*1.61:8.68+r()*4.5)
    const p=at(s,l),size=.043+r()**3*(Math.abs(l)>8.58?.647:.13)
    if(Math.hypot(p.x,p.z-32)<15.82)continue
    k.solid(stone,[p.x,elevation(p.x,p.z),p.z],[size*1.25,size*.73,size],r()<.53?0x563f31:0x897568,[r()*2,r(),r()*2])
    if(Math.abs(l)<8.58)continue
    for(let j=0;j<8;j++){
      const a=r()*6.28,x=p.x+(r()-.5)*.68,z=p.z+(r()-.5)*.68
      const w=.013+.021*r(),h=.083+.252*r()
      const u=Math.cos(a)*w,v=Math.sin(a)*w
      const y=elevation(x,z)
      const tip=[x+v*2.8,y+h,z+u*3.7],color=r()<.41?mat(0x5b542d,.67,.02,.38):r()<.56?mat(0x898343,.75,.05,.29):mat(0x46552d,.66,.02,.24)
      k.point([x-u,y-.02,z-v],[0,1,0],0x21190c)
      k.point([x+u,y-.02,z+v],[0,1,0],0x372b18)
      k.point(tip,[.19,.88,.07],color)
    }
  }
}

// Low berms of spoil left after grading, with tufts of late-season grass.
// Everything stays past the collision boundary, including the central paddocks.
function banks(k,low){
  const r=rng(913)
  for(const [x,z,a,len] of [[48,-4,0,41],[-48,29,0,99],[48,67,0,71],[0,99,Math.PI/2,82],[0,-32.8,Math.PI/2,68]]){
    const {pos}=station(k,{x,z,a})
    let last
    for(let i=0;i<=len;i++){
      const h=.31+.42*r()+.31*Math.sin(i*.26)+.53*Math.cos(i*.11)**2
      const offset=Math.sin(i*.113)*1.32+.68*Math.cos(i*.41)
      const row=[]
      for(let j=-3;j<=3;j++){
        const v=(3-Math.abs(j))/3
        const y=-.22+v*(h+.34*r())
        const x1=offset+j*(1.18+.35*Math.cos(i*.34))+(r()-.5)*.58,z1=i-len*.5+(r()-.5)*.42
        row.push(pos(x1,y,z1))
        if(last&&j>-3){
          const q=j+3
          k.quad(row[q-1],row[q],last[q],last[q-1],r()<.27?0x51442c:r()<.32?0x47462c:0x453629)
        }
        if(v<.23||low&&r()<.73)continue
        for(let n=0;n<12;n++){
          const u=x1+(r()-.5)*.66,w=z1+(r()-.5)*.52,d=.011+r()*.021
          k.point(pos(u-d,y-.125,w-d),[0,1,0],0x3a3720)
          k.point(pos(u+d,y-.125,w+d),[0,1,0],0x51462c)
          k.point(pos(u+r()*.21,y+.103+r()*.302,w+.17*r()),[0,1,0],r()<.5?0x71622c:0x989354)
        }
      }
      last=row
    }
  }
}

  const objects=new Kit(),edge=new Kit()
  wallsAndSigns(objects,low)
  windSocks(objects,clock,scene)
  gantry(objects)
  if(dock)freightYard(objects,station,elevation,low,course)
  else paddock(objects)
  verge(edge,low)
  banks(edge,low)
  objects.mesh(scene,worn(tex))
  edge.mesh(scene,m,false)
  return mud(scene,tex,sun,low,clock)
}
