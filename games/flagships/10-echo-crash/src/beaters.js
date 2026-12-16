import * as T from 'three'
import {Kit,mat} from './geo.js'

// Shop-built race shells: colour, accent, replacement panel, roofline.
const yard=[
 [0xf67b0e,0xffe4b2,0xbb3723,0],
 [0x11666d,0xf8ce5a,0x5f9090,1],
 [0xcb3a22,0xeed6af,0x4a382f,2],
 [0xe3ce89,0x372e28,0xa83d1e,0],
 [0x386784,0xe9e4cc,0x973f29,1],
 [0x624953,0xe7bd65,0x845c34,2],
 [0x88a341,0x332420,0x4f5527,0],
 [0xe6d7be,0xa42119,0xa53513,1]
]
const numbers=['07','32','18','46','85','11','24','63']
const satin=mat(0x45484b,.41,.7),coal=mat(0x18181a,.53,.18),black=mat(0x0d0f10,.82,.02)
const steel=mat(0x99968a,.31,.72),tin=mat(0xdad9ca,.21,.81),belt=mat(0x1f5962,.28,.43)
const primer=mat(0x764328,.66,.29),glass=mat(0x253338,.089,.54),tire=mat(0x212123,.78,.05)
const interior=mat(0x18171a,.72,.05),hot=mat(0xff1504,.212,.11,1.75),red=mat(0x9b0906,.229,.12,.32)
const orange=mat(0xff8d0d,.27,.21,.46),lamp=mat(0xfff4d7,.208,.08,2.34)
const up=[Math.PI/2,0,0],side=[0,0,Math.PI/2],axle=1.39
const arc=(r,f)=>[r*Math.cos(f),r*Math.sin(f)]
function join(k,a,b,m){
 for(let i=1;i<a.length;i++)k.quad(a[i-1],b[i-1],b[i],a[i],m[i-1]||m[0])
}
export function shell(id=0,race=false){
 const [base,accent,patch,shape]=yard[id%yard.length]
 const paint=mat(race?base:0xf2e4c5,race?.392:.271,.32),stripe=mat(accent,.397,.29),repair=mat(patch,.476,.23)
 const k=new Kit(),L=race?2.21:2.30,H=race?.93:1.014
 const pickup=race&&shape===2,wagon=!race||shape===1
 const slices=[-L,-L+.11,-1.92,-1.831,-.948,-.846,-.525,-.31,-.078,.18,.375,.63,.906,.948,1.831,1.9,L-.12,L]
 const lip= .434, steps=race?18:10
 for(let i=0;i<=steps;i++)for(const s of [-1,1])slices.push(s*axle+lip*Math.cos(Math.PI*i/steps))
 slices.sort((a,b)=>a-b)
 const shapeAt=z=>{
   const f=Math.max(0,1-Math.abs(Math.abs(z)-axle)/.76)
   const arcF=Math.max(0,Math.abs(z)-1.91)/(L-1.91)
   return [.921+.034*f-.087*arcF*arcF,H+.032*f-.104*Math.max(0,-z-1.15)**2-.039*Math.max(0,z-1.44)]
 }
 const roof=wagon?(race?1.50:1.585):pickup?1.48:1.436
 const front=wagon?-.5:-.408,back=wagon?1.76:pickup?.48:.782,end=wagon?L-.117:pickup?.602:1.486
 for(const s of [-1,1]){
   const pt=(x,y,z)=>[s*x,y,z]
   function beam(a,b,w,m,d=w){k.beam(pt(...a),pt(...b),w,d,m)}
   function plate(x,y,z,w,h,d,m){k.box(s*x,y,z,w,h,d,m)}
   // Rolled haunches, beltline and wheel arch profiles.
   let prev
   for(const z of slices){
     const [w,y]=shapeAt(z),q=Math.abs(Math.abs(z)-axle),h=q<=lip+.0001?.357+Math.sqrt(Math.max(0,lip*lip-q*q)):.178
     const v=Math.max(y-.187,h+.016),lower=w-.039+.044*Math.min(1,h/.55)
     const row=[pt(.639,h-.03,z),pt(lower,h,z),pt(w-.004,v,z),pt(w,y-.111,z),pt(w-.025,y-.039,z),
        pt(w-.067,y+.008,z),pt(.74,y+.018,z),pt(.58,y+.021,z),pt(.456,y+.026,z),pt(.28,y+.057,z),pt(0,y+.064,z)]
     const panel=race&&z>-.845&&z<.555&&s===(id%2?1:-1)?repair:paint
     const sidecoat=race?panel:belt
     if(prev)join(k,prev,row,[black,sidecoat,sidecoat,race?panel:paint,paint,paint,paint,paint,paint,paint])
     prev=row
   }
   for(const a of [-axle,axle]){
     let last
     for(let j=0;j<=steps;j++){
       const t=j/steps*Math.PI,z=a+lip*Math.cos(t),x=shapeAt(z)[0]
       const p=(r,w)=>pt(w,.357+r*Math.sin(t),a+r*Math.cos(t))
       const row=[p(.405,.636),p(.405,x+.02),p(.434,x+.027),p(.458,x-.006)]
       if(last)join(k,last,row,[black,coal,race?paint:satin])
       last=row
     }
   }
   plate(.88,.19,0,.114,.082,1.949,coal)
   beam([.917,.254,-.937],[.917,.254,.936],.029,race?primer:tin)
   for(const z of [-.765,.527,...(wagon?[1.413]:[])]){
     const [w,y]=shapeAt(z)
     beam([w+.004,y-.129,z],[w-.012,Math.abs(z)>1?.792:.247,z-.035],.009,black)
   }
   for(const z of [ .34,...(wagon?[1.179]:[]) ]){
     const w=shapeAt(z)[0]
     plate(w,.78+(race?0:.106),z,.024,.051,.195,coal)
     plate(w+.016,.79+(race?0:.106),z,.022,.019,.169,steel)
   }
   beam([.815,H,-.752],[.985,H+.134,-.78],.033,coal)
   plate(.99,H+.138,-.774,.151,.085,.122,race?coal:paint)
   plate(.995,H+.14,-.709,.128,.061,.014,satin)
   // Bordered windshield, two crown rolls, C-pillars and the sloped rear opening.
   const cabin=[[-1.081,H+.045,.813],[front,roof-.046,.712],[front+.19,roof,.689],[back-.151,roof,.691],[back,roof-.047,.71],[end,H+.049,.798]]
   let old
   for(let i=0;i<cabin.length;i++){
     const [z,y,w]=cabin[i],row=[pt(.83,H+.018,z),pt(w,y-.041,z),pt(w-.081,y,z),pt(.4,y+.028,z),pt(0,y+.034,z)]
     const pane=i===1||i===5
     if(old){
       if(!race)join(k,old.slice(0,2),row.slice(0,2),[glass])
       join(k,old.slice(1,3),row.slice(1,3),[paint])
       if(!race||i!==5)join(k,old.slice(2),row.slice(2),[pane?glass:paint])
     }
     old=row
   }
   beam([.827,H+.025,-1.091],[.705,roof-.045,front+.028],.066,paint,.081)
   beam([.841,H+.03,.324],[.7,roof-.044,.332],.069,coal,.09)
   beam([.804,H+.032,end],[.679,roof-.066,back+.012],.095,paint,.101)
   // Gussets and boxed-in window rails close the corner of the roof.
   k.quad(pt(.798,H+.024,end+.067),pt(.84,H+.024,end-.192),pt(.701,roof-.054,back-.089),pt(.68,roof-.065,back+.012),paint)
   k.quad(pt(.798,H+.024,end+.067),pt(.689,H+.032,end),pt(.62,roof-.041,back),pt(.68,roof-.065,back+.012),paint)
   beam([.685,roof-.077,back],[.706,roof-.03,back-.17],.057,paint)
   beam([.685,roof-.077,front],[.7,roof-.034,front+.19],.061,paint)
   beam([.685,roof-.077,front-.034],[.685,roof-.077,back+.042],.052,coal)
   k.quad(pt(.698,roof-.009,back-.174),pt(.73,roof-.042,back+.047),pt(.74,roof-.088,back+.087),pt(.71,roof-.077,back-.173),paint)
   beam([.684,roof-.067,back-.075],[.714,roof-.093,back+.094],.081,paint)
   if(!race){
     beam([.836,H+.018,-1.061],[.836,H+.018,end],.019,tin)
     beam([.833,H+.034,-.616],[.718,roof-.074,front+.016],.027,coal)
     beam([.837,H+.03,.291],[.711,roof-.061,.299],.027,coal)
     beam([.841,H+.022,.41],[.712,roof-.047,.424],.021,steel)
     beam([.832,H+.03,1.459],[.704,roof-.052,1.441],.022,satin)
     for(let j=0;j<3;j++){
       plate(.935,.537,-.73+.093*j,.018,.051,.059,j===2?orange:steel)
     }
     plate(.92,.402,-.016,.049,.068,1.843,coal)
     plate(.945,.43,-.016,.009,.013,1.839,steel)
     plate(.931,.263,-.026,.045,.053,1.891,satin)
   }
   beam([.843,H+.03,-1.085],[.843,H+.03,end],.037,coal)
   beam([.719,roof-.056,front],[.716,roof-.052,back],.027,race?steel:tin)
   if(wagon){
     beam([.835,H+.023,1.37],[.711,roof-.071,1.342],.061,coal,.083)
     plate(.575,roof+.077,.61,.04,.047,2.047,coal)
     for(const z of [-.3,.2,1.53])plate(.578,roof+.049,z,.066,.065,.133,coal)
   }
   if(race){
     // Enclosed shadowed floor pan and a dark parcel shelf under the roll hoop.
     const ext=pickup?.57: wagon?1.87:1.142
     k.box(s*.37,H+.05,(ext-.946)/2,.742,.118,ext+.946,interior)
     k.box(s*.343,H+.062,(back+ext)/2,.684,.12,ext-back+.02,black)
     k.box(s*.293,H+.127,back-.08,.583,.013,.14,coal)
     beam([.636,H+.052,back+.025],[.64,roof-.067,back-.088],.068,stripe)
     beam([.689,H+.055,front],[.644,roof-.072,front+.076],.041,coal)
     for(let z=-.543;z<.311;z+=.124)beam([.747,H+.057,z],[.693,roof-.111,Math.max(front+.014,z)],.012,coal)
     for(let j=0;j<3;j++)beam([.716,H+.138+j*.086,-.696+.104*j],[.715,H+.138+j*.086,.308],.013,coal)
     // Crossed tubes are inside the gutted cabin. The rear pane is removed.
     k.beam(pt(.636,H+.056,back+.025),pt(-.621,roof-.075,back-.1),.052,.052,stripe,true)
     beam([.691,roof-.079,front+.083],[.697,roof-.084,back-.058],.056,stripe)
     beam([.695,roof-.09,.348],[.705,H+.046,.375],.059,repair)
     beam([.744,H+.097,-.702],[.683,H+.24,.311],.036,satin)
     beam([.655,roof-.061,back],[.702,H+.066,end+.032],.044,stripe)
     plate(.366,1.081,.21,.387,.314,.207,interior)
     plate(.368,1.216,.181,.245,.167,.142,coal)
     for(let i=0;i<4;i++){
       const z=1.14+i*.219
       if(z>end)plate(.653,shapeAt(z)[1]+.041,z,.094,.02,.031,coal)
     }
     for(const z of [-1.931,-1.067,.858,1.928]){
       if(z>.8&&z<.91)continue
       plate(.801,shapeAt(z)[1]+.041,z,.065,.016,.068,satin)
     }
   }
 }
 // Closing caps follow the belt width. Lower skins are independent of bumpers.
 k.box(0,.321,0,1.49,.328,4.28,black)
 for(const z of [-axle,axle])k.box(0,.528,z,1.63,.373,.74,black)
 for(const s of [-1,1]){
   const [w,y]=shapeAt(s*L)
   k.box(0,y/2+.128,s*(L-.08),2*w-.034,y-.231,.161,paint)
   k.box(0,y+.004,s*(L-.042),2*w-.182,.081,.087,paint)
   k.box(0,.388,s*(L+.012),1.722,.183,.096,race?coal:paint)
   k.box(0,.285,s*(L+.041),1.637,.081,.084,coal)
   if(race){
     k.box(0,.396,s*(L+.095),1.657,.054,.025,steel)
     k.box(0,.312,s*(L+.089),1.603,.026,.021,satin)
   }
   k.box(0,.453,s*(L+.066),1.779,.057,.043,race?satin:steel)
 }
 const deck=shapeAt(L)[1],nose=shapeAt(-L)[1]
 k.box(0,deck-.115,L+.01,1.572,.215,.058,coal)
 k.box(0,nose-.126,-L-.016,1.562,.223,.047,black)
 for(let i=0;i<5;i++)k.box(0,nose-.215+i*.041,-L-.043,.823,.012,.021,i===4?tin:satin)
 for(const s of [-1,1]){
   if(race){
     for(const h of [0,1]){
       const x=s*(.484+h*.214)
       k.solid(new T.CylinderGeometry(.103,.103,.043,20),[x,deck-.113,L+.046],[1,1,1],satin,up)
       k.solid(new T.CylinderGeometry(.085,.085,.046,20),[x,deck-.113,L+.052],[1,1,1],red,up)
       k.solid(new T.TorusGeometry(.059,.014,5,18),[x,deck-.113,L+.078],[1,1,1],hot)
       k.solid(new T.CylinderGeometry(.09,.09,.052,16),[x,nose-.116,-L-.048],[1,1,1],h===0&&id%2?steel:lamp,up)
       if(!h||id%2)for(const r of [.81,-.81])k.box(x,nose-.113,-L-.081,.026,.21,.012,coal,[0,0,r])
     }
     for(const dz of [-1,1]){
       k.box(.563*s,.396,dz*(L+.071),.061,.209,.071,primer,[.19*dz,0,.09*s])
       k.box(.573*s,.428,dz*(L+.116),.041,.037,.016,tin)
     }
     k.solid(new T.CylinderGeometry(.076,.075,.324,18),[s*.643,.202,L-.083],[1,1,1],steel,up)
     k.solid(new T.CylinderGeometry(.061,.061,.012,18),[s*.643,.202,L+.077],[1,1,1],black,up)
     k.box(s*.765,deck+.052,L-.094,.057,.071,.129,satin)
   }else{
     k.box(.589*s,deck-.12,L+.044,.398,.165,.021,red)
     k.box(.589*s,deck-.109,L+.061,.385,.037,.012,hot)
     k.box(.589*s,deck-.17,L+.06,.381,.024,.017,orange)
     k.box(.606*s,nose-.11,-L-.042,.362,.17,.053,steel)
     k.box(.598*s,nose-.086,-L-.074,.327,.048,.017,lamp)
     k.box(.731*s,nose-.16,-L-.074,.064,.058,.018,orange)
     k.box(.594*s,.403,-L-.081,.147,.049,.014,lamp)
     k.box(.538*s,.284,L+.048,.238,.035,.044,red)
   }
 }
 if(race){
   k.box(0,deck+.104,L-.035,1.711,.051,.152,coal,[-.139,0,0])
   k.box(0,deck+.031,L-.059,1.537,.075,.046,black)
   k.box(0,deck-.26,L+.025,1.409,.018,.016,satin)
   k.box(0,deck+.118,L+.045,1.706,.022,.012,stripe)
   k.box(0,deck-.105,L+.061,.484,.224,.025,steel)
   k.box(0,deck-.105,L+.076,.469,.212,.015,black)
   k.solid(new T.TorusGeometry(.065,.019,6,16),[-.362,.291,L+.084],[1,1,1],repair)
   k.box(0,roof-.111,front+.06,1.314,.068,.046,coal)
   k.box(0,roof-.081,back-.096,1.306,.052,.051,stripe)
   k.box(0,H+.088,back+.031,1.31,.067,.061,coal)
 }else{
   k.box(0,deck-.135,L+.052,.42,.104,.031,pearl)
   k.box(0,deck-.135,L+.072,.293,.041,.019,coal)
   k.box(0,roof+.063,.11,.421,.061,.394,coal)
   k.box(0,roof+.109,.11,.364,.036,.335,pearl)
   k.box(0,roof-.029,back+.06,1.426,.049,.142,paint)
   k.box(0,roof-.022,back+.134,.681,.026,.011,hot)
 }
 const g=k.geometry()
 // Keep original coordinates for mud, vinyl and weathering as panels fold.
 g.setAttribute('rest',g.getAttribute('position'))
 return g
}
const pearl=mat(0xf2e4c5,.32,.31)
export function rallyWheel(race){
 const k=new Kit(),n=race?28:14
 k.solid(new T.CylinderGeometry(.35,.35,.222,n),[0,0,0],[1,1,1],tire,side)
 k.solid(new T.CylinderGeometry(.221,.221,.242,n),[0,0,0],[1,1,1],satin,side)
 for(const s of [-1,1]){
   k.solid(new T.TorusGeometry(.208,.015,4,n),[s*.119,0,0],[1,1,1],race?steel:tin,[0,Math.PI/2,0])
   k.solid(new T.CylinderGeometry(.069,.069,.042,8),[s*.118,0,0],[1,1,1],steel,side)
   for(let i=0;i<8;i++){
     const a=i*Math.PI*.25
     const pt=(r,b)=>[s*.129,.0+Math.cos(a+b)*r,Math.sin(a+b)*r]
     if(race){
       k.solid(new T.CylinderGeometry(.036,.036,.014,8),[s*.123,...arc(.15,a)],[1,1,1],black,side)
       k.box(s*.139,...arc(.052,a),.023,.019,.019,coal)
     }else k.quad(pt(.054,-.35),pt(.054,.35),pt(.205,.21),pt(.205,.012),tin)
   }
   if(race)for(let i=0;i<n;i++){
     const a=i*Math.PI*2/n
     k.box(.066*s,...arc(.349,a),.134,.022,.066,coal,[a,0,s*.12])
   }
 }
 return k.geometry()
}
export function stencil(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512
 const c=canvas.getContext('2d')
 for(const [i,n] of numbers.entries()){
   c.save()
   c.translate((i%4+.5)*256,(1.5-Math.floor(i/4))*256)
   c.transform(1,0,-.18,1,0,0)
   c.fillStyle='white';c.textAlign='center';c.textBaseline='middle'
   c.font='900 157px Arial Black, Arial, sans-serif'
   c.fillText(n,0,10,201)
   c.clearRect(-111,-3,222,5);c.restore()
 }
 const t=new T.CanvasTexture(canvas)
 t.anisotropy=4
 return t
}

// Number stencils and damage stay in the original panel coordinates. Different
// frequency bands describe scraped clear coat, pinhole rust and streaked mud.
export function bodyFinish(parent,id,stamps,probe){
 const m=parent.clone(),race=!!stamps
 const soil={value:0}
 m.userData.soil=soil
 if(race&&id===0)m.addEventListener('dispose',()=>stamps.dispose())
 m.customProgramCacheKey=()=>race?'yard-metal':'wagon-enamel'
 m.onBeforeCompile=s=>{
   parent.onBeforeCompile(s)
   s.uniforms.soil=soil
   s.uniforms.unit={value:id}
   if(race)s.uniforms.stamps={value:stamps}
   else s.uniforms.probe={value:probe}
   s.vertexShader='attribute vec3 rest;varying vec3 original;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\noriginal=rest;')
   s.fragmentShader=(race?'uniform sampler2D stamps;':'uniform samplerCube probe;')+
     'varying vec3 original;uniform float unit,soil;\n'+s.fragmentShader
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 P=original;
     float dent=clamp(length(P-loc)*4.9,0.,1.);
     vec3 dp=abs(normalize(cross(dFdx(P),dFdy(P))));
     vec2 uvBody=dp.y>.68?P.xz:dp.z>.68?P.xy:P.zy;
     float glazing=1.-step(.105,fs.r);
     vec2 surfP=uvBody+vec2(unit*3.72,unit*.47);
     vec3 d0=texture2D(grit,surfP*.024).rgb;
     vec3 d1=texture2D(grit,surfP*.077).rgb;
     vec3 d2=texture2D(grit,surfP*.354).rgb;
     float spray=.43*d0.r+.32*d1.g+.25*d2.g;
     float behind=exp(-pow(4.*abs(abs(P.z-.43)-1.39),2.));
     float gritLine=.22+.19*behind+soil*(.47+.28*behind);
     float gunk=smoothstep(.317,.765,spray+.54*(gritLine-P.y));
     float mud=clamp(gunk*(.47+soil)+.25*smoothstep(.67,.84,spray),0.,1.);
     float chip=0.;
     ${race?`
       float coat=smoothstep(.38,.391,fs.r)*(1.-step(.48,fs.r));
       float stripe=abs(P.x-.309);
       float band=(1.-smoothstep(.114,.12,stripe)+1.-smoothstep(.013,.017,abs(stripe-.159)))*step(.8,P.y);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.796,.517),band*coat);
       bool rear=P.z>2.287&&abs(P.x)<.238&&P.y>.658&&P.y<.908;
       bool door=abs(P.x)>.88&&abs(P.z+.129)<.46&&abs(P.y-.555)<.282;
       if(rear||door){
         vec2 xy=rear?vec2(P.x*2.31,(P.y-.791)*3.88):vec2(-sign(P.x)*(P.z+.129)*1.46,(P.y-.555)*1.628);
         float ink=texture2D(stamps,(clamp(xy+.5,.02,.98)+vec2(mod(unit,4.),floor(unit*.25)))/vec2(4.,2.)).a;
         float fieldMask=1.-smoothstep(.43,.455,length(xy*vec2(.982,1.053)));
         vec3 accent=mix(vec3(.936,.817,.62),vec3(.009,.009,.011),ink);
         diffuseColor.rgb=rear?mix(diffuseColor.rgb,vec3(1.,.891,.57),ink):mix(diffuseColor.rgb,accent,fieldMask);
       }
       vec2 slash=vec2(surfP.x,surfP.y-.049*surfP.x);
       float scuff=texture2D(grit,slash*vec2(.012,.384)).r;
       float wear=.29*d0.g+.26*d1.r+.24*d2.b+.21*scuff;
       float edge=1.-smoothstep(.0,.064,abs(P.y-.4));
       chip=smoothstep(.65,.76,wear+.061*edge+.022*behind)*(1.-glazing)*(1.-step(.13,fs.b));
       vec3 metal=mix(vec3(.12,.037,.012),vec3(.34,.149,.061),d2.r);
       diffuseColor.rgb=mix(diffuseColor.rgb,metal,chip);
       diffuseColor.rgb*=.936+d0.g*.103+d2.b*.081;
       float scrape=smoothstep(.78,.891,scuff+.17*(d0.b-.5)+.21*(d1.b-.5))*step(.77,d0.b)*coat;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.41,.328,.235),.59*scrape);
     `:`
       mud*=.35;
       diffuseColor.rgb*=1.-.34*glazing*(1.-smoothstep(.94,1.54,P.y));
     `}
     mud*=1.-.91*step(.13,fs.b);
     float tear=dent*smoothstep(.45,.69,spray+.063*d1.r);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.048,.041,.033),tear);
     if(P.z>2.287&&abs(P.x)<.238&&P.y>.658&&P.y<.908)mud*=.1;
     vec3 dirtTint=mix(vec3(.05,.024,.01),vec3(.273,.143,.071),d2.r*.54+d1.b*.46);
     diffuseColor.rgb=mix(diffuseColor.rgb,dirtTint,mud);
   `)
    .replace('fleck*(.008+.081*fs.r)','(d2-.5)*(.008+.081*fs.r)*(1.-.84*glazing)')
   .replace('clamp(fs.r+pores*.34,.07,1.)','clamp(fs.r+pores*.23+chip*.23+mud*.22+tear*.24,.07,1.)')
    .replace('totalEmissiveRadiance=fs.b*diffuseColor.rgb;','totalEmissiveRadiance=fs.b*diffuseColor.rgb*(1.-smoothstep(.52,.83,dent));')
   .replace('float metalnessFactor=fs.g;','float metalnessFactor=fs.g*(1.-mud*.916);')
   .replace('#include <opaque_fragment>',`
     vec3 eyeDir=normalize(vViewPosition);
     vec3 reflectDir=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
     float fresnel=pow(1.-clamp(dot(eyeDir,normal),0.,1.),3.);
     ${race?`
       float bright=smoothstep(.022,.312,reflectDir.y);
       vec3 reflected=mix(vec3(.034,.04,.05),vec3(.524,.563,.672),bright);
       outgoingLight+=reflected*glazing*(.121+.146*fresnel);
       outgoingLight*=1.+.068*(d2.r-.5);
     `:`
       vec3 reflected=textureLod(probe,reflectDir,roughnessFactor*6.+1.2*glazing).rgb;
       reflected=mix(vec3(.049,.042,.034),reflected,smoothstep(-.35,.0,reflectDir.y));
       float lac=(.019+.083*fresnel+glazing*(.141+.213*fresnel))*(1.-step(.5,fs.r));
       outgoingLight=mix(outgoingLight,reflected,lac*(1.-mud));
     `}
     #include <opaque_fragment>`)
 }
 return m
}

