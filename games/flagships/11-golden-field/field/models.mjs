import {pose} from './halcyon.mjs'
import {cap,rng,TAU} from '../play/valley.mjs'
const {sin,cos,abs,hypot,max,min,PI}=Math
export const road=(x,route)=>-3.65-.34*x+.48*sin(x*.28)+route*6.4
export function orchard(route){
 const r=rng(842),out=[]
 const add=(kind,x,z,size=1,angle=0)=>out.push({kind,x,z,size,angle,seed:r()*999999|0,fall:0})
 for(let i=-9;i<=9;i++){
  const x=i*4.8-2.9
  add('pine',x,road(x,route)+(i%4===1?1.58:-1.52),.8+r()*.45)
  if(i%2===0)add('post',x+1.83,road(x+1.83,route)+1.1)
  if(i%3===0)add('bush',x+1.5,road(x+1.5,route)-1.46,1.3,-1.25)
 }
 for(const [x,z,a] of [[-7,3,.26],[7,-10,-.45],[14,3,1.13],[-13,-11,.12],[1,12,-.6],[-17,10,1.5],[21,-13,.9],[10,16,.9],[-22,-3,-.4]])add('wall',x,z,1,a)
 for(const [x,z] of [[-4,-9],[8,2],[2,7],[-13,5],[14,-9],[-2,15],[-17,-14]])add('snag',x,z,.93)
 for(let i=0;i<98;i++){
  let x=r()*62-31,z=r()*49-24
  if(hypot(x,z)<8||abs(z-road(x,route))<1.7)continue
  add(i%5?'bush':'pine',x,z,.5+r()*.66,r()*6)
 }
 return out
}
function frame(box,x,y,z,a,k=1,bleach=0){
 const c=cos(a)*k,s=sin(a)*k
 return (i,j,l,w,h,d,rgb,b=0,tilt=0,roll=0,lit=0)=>{
  box(x+i*c+l*s,y+j*k,z-i*s+l*c,w*k,h*k,d*k,bleach?0xfff8df:rgb,a+b,tilt,roll,bleach?.91:lit)
 }
}
export function scenery(box,item,t,p){
 const {kind,x,z,angle,size,seed}=item,r=rng(seed)
 const fall=item.fall?cap((t-item.fall)*2.35):0
 const a=fall?item.dir:angle,f=fall*fall*1.46
 let b=frame(box,x,0,z,a,size)
 if(kind==='wall'){
  for(let i=-3;i<=3;i++){
   const count=[6,4,2,2,1,3,5][i+3]
   for(let j=0;j<count;j++){
    let c=[0xab9f86,0xbeb59f,0x9b998b,0xd4cbb7,0x807d72][r()*5|0]
    b(i*.52+(j%2?.09:-.05),j*.289+.14,r()*.065,.51,.286,.44+r()*.12,c,r()*.06,j===count-1?r()*.16:0)
   }
   b(i*.52,.16,.46+r()*.27,.33,.24,.34,0xa99e86,r(),r()*.34)
  }
  return
 }
 const grow=(i,j,l,w,h,d,c,yaw=0,tilt=0,roll=0)=>b(i,j*cos(f)-l*sin(f)+fall*.13,l*cos(f)+j*sin(f),w,h,d,c,yaw,tilt+f,roll)
 if(kind==='post'){
  grow(0,.81,0,.082,1.62,.082,0x5e5547)
  grow(0,1.46,0,.11,.22,.11,0xeee3be)
  grow(0,1.66,0,.14,.19,.14,0xd45328)
 }else if(kind==='snag'){
  grow(0,1,0,.18,2,.23,0x6d4835,.03,.061,.11)
  grow(.22,1.36,0,.135,1.02,.17,0x825339,0,.15,-.68)
  grow(-.34,1.8,0,.14,.71,.17,0x785441,0,-.1,.68)
  grow(-.23,2.24,0,.115,.81,.13,0x96644c,.05,.26,.19)
 }else{
  const tree=kind==='pine'
  if(tree)grow(0,1.34,0,.163,2.68,.15,0x665340)
  const colors=tree?[0x133e30,0x12593e,0x246b39,0x548132,0x94ae36]:[0x314c1a,0x477020,0x719328,0x98b735,0xc1d34d]
  const lean=.055*sin(2.29*t-x*.77-z*.24)+.032*sin(t*3.72-z*.86)+.054
  for(let j=0;j<(tree?12:4);j++){
   const q=j/(tree?12:4),h=tree?1.02+q*2.53:.27+q*.68
   const w=tree?.142+.62*sin((q+.248)*2.58):.64-.29*q
   grow(lean*q*q,h,0,w*.85,.38,w*.79,colors[min(3,j>>2)],.15+q*.42)
   for(let i=0;i<7;i++){
    const u=i*2.4+j,rad=w*(.37+r()*.25),sz=.084+r()*.18
    const light=cap(.31+q*.48-sin(u)*.29+(r()-.5)*.37)
    const px=cos(u)*rad+lean*q*q,py=h+r()*.23,pz=sin(u)*rad+(tree?0:r()-.5)
    grow(px,py,pz,sz,sz*(tree?1.71:1.19),sz,colors[min(4,light*5|0)],u,.137*sin(u),-.168*cos(u))
    const sprout=.036+r()*.087
    const hue=tree?light+.153:light+.11
    grow(px+cos(u)*sz*.52,py+sz*.69,pz+sin(u)*sz*.57,sprout,sprout*1.53,sprout,
      colors[min(4,hue*5|0)],u+.81,.38*sin(u),-.42*cos(u))
   }
  }
 }
}
const ink=0x12152a,blue=0x242d52,gun=0x454d6b,orange=0xfa5020,ice=0x35eaff
export function walker(box,m,t,fx){
 if(m.kind==='pilot'){const rig=pose(m,t,box);fx.push(...rig.jets);return rig}
 const foe=m.kind==='knight',a=m.a
 const white=foe?0x8d8981:0xfffdf4, cool=foe?0x565657:0xb4c7dc,trim=foe?0xff2721:orange
 const core=foe?0xff2811:ice
 const speed=cap(hypot(m.vx,m.vz)/5),step=m.step,air=cap(m.y*2.2),dash=m.rush?1:cap(m.dash*13)
 const swing=cap(m.swing/.32),slash=sin(swing*PI)
 const reaction=m.flinch>0?(.36*Math.exp((m.flinch-.255)*26)+.92*sin(PI*(m.flinch/.255)**2))*(m.knock||0):0
 const guard=cap(m.guard*8),lean=dash*.52+speed*.12+slash*.29-reaction
 const scale=foe?1.08:1
 const bob=.065*abs(sin(step))*speed+.023*sin(t*3.8)-.21*guard-.18*dash-.28*reaction
 const hip=1.66+bob, base=m.y
 const b=frame(box,m.x,base,m.z,a,scale,m.flash>.101)
 const fwd=cap((m.vx*sin(a)+m.vz*cos(a))/5,-1,1),strafe=cap((m.vx*cos(a)-m.vz*sin(a))/5,-1,1)
 // Two articulated legs, opposing foot plants and forward knees.
 for(let side of [-1,1]){
  const ph=step+(side<0?PI:0)
  const stride=-cos(ph)*.52*(1-air)
  const lift=max(0,sin(ph))*.36*speed*(1-air)+air*(side===1?.18:.39)
  let fx=side*.439+stride*strafe,fz=stride*fwd+side*.165-air*(side===1?.36:.86)-.18*slash
  const ky=(hip+lift+.22)*.5,kz=fz*.48+.19+lift*.21,kx=(fx+side*.3)*.5
  function limb(x,y,z,X,Y,Z,w,d,rgb){
   const h=hypot(x-X,y-Y,z-Z)
   b((x+X)/2,(y+Y)/2,(z+Z)/2,w,h+.072,d,rgb,0,Math.atan2(z-Z,y-Y),-Math.asin((x-X)/h))
  }
  b(fx,.17+lift,fz+.08,.45,.27,.78,ink,0,air*.26)
  b(fx,.28+lift,fz+.19,.427,.17,.48,blue,0,.12+air*.3)
  b(fx,.235+lift,fz+.424,.36,.065,.047,trim)
  limb(side*.27,hip,0,kx,ky,kz,.32,.37,gun)
  limb(side*.27,hip-.09,.024,kx,ky+.115,kz,.385,.44,cool)
  limb(kx,ky,kz,fx,lift+.32,fz,.427,.48,blue)
  b(kx,ky,kz+.13,.38,.348,.337,white,0,-.17)
  b(fx+side*.23,.51+lift,fz,.08,.38,.34,cool,0,.17)
  b(fx,.49+lift,fz-.264,.24,.27,.152,ink)
  b(fx,.497+lift,fz-.35,.17,.12,.034,core,0,0,0,1)
 }
 b(0,hip,.02,.95,.38,.69,ink)
 b(0,hip+.18,.06,.62,.47,.57,gun)
 const twist=slash*(swing-.45)*3.86+(m.torque||0)*reaction*.89
 const force=m.impactYaw??(a+PI)
 const y=hip+.96,ox=m.x+(sin(a)*(lean+reaction)+sin(force)*reaction)*scale,
   oz=m.z+(cos(a)*(lean+reaction)+cos(force)*reaction)*scale
 const u=frame(box,ox,base+y*scale,oz,a+twist,scale,m.flash>.101)
 const recoil=m.recoil*2.1
 u(0,0,0,1.01,.89,.81,blue,0,lean*.51)
 u(0,.32,.07,1.2,.33,.94,cool,0,lean*.42)
 u(0,.193,.46,.97,.348,.19,white,0,-.19)
 u(0,.128,.59,.29,.203,.114,trim)
 u(0,-.146,.44,.495,.22,.146,ink)
 for(let j=-1;j<=1;j++)u(j*.121,-.14,.521,.059,.112,.025,core,0,0,0,.76)
 if(m.commander||m.enraged)for(const i of [-1,1]){
   u(i*.62,.847,-.68,.19,1.39,.29,ink,0,-.45,-i*.25)
   u(i*.766,1.316,-.93,.133,.456,.306,trim,0,-.45,-i*.25,1)
 }
 u(0,.716,.117,.58,.52,.6,ink)
 u(0,.918,.13,.578,.2,.592,white)
 u(0,.81,.456,.56,.128,.122,blue)
 u(0,.753,.521,.434,.078,.042,core,0,0,0,1)
 u(0,.586,.42,.287,.213,.173,cool)
 u(0,.999,.23,.104,.09,.423,trim)
 for(const s of [-1,1]){
  u(s*.29,.718,.14,.106,.32,.32,cool)
  u(s*.319,1.057,.04,.05,.4,.084,gun,0,-.13,-s*.22)
  u(s*.449,.063,-.61,.34,.94,.43,ink,0,-.22)
  u(s*.445,.25,-.751,.39,.84,.29,gun,0,-.31)
  u(s*.46,.696,-.84,.18,.56,.22,blue,0,-.34)
  u(s*.459,-.152,-.83,.243,.24,.17,core,0,0,0,1)
  u(s*.459,-.151,-.923,.137,.151,.024,0xe4faff,0,0,0,1)
  for(let j=0;j<3;j++)u(s*.44,.26+j*.12,-.931-j*.035,.25,.058,.038,ink,0,-.29)
  u(s*.454,.631,-.929,.24,.076,.149,trim,0,-.25)
  u(s*.483,-.858,-.04,.35,.48,.72,cool,0,.19,-s*.22)
  u(s*.49,-.78,.344,.28,.095,.055,trim)
  const z=s===1?-.08+guard*.448:.035-recoil
  const ax=s*(.86+slash*.16)
  u(ax,.04,z,.425,.472,.52,ink)
  u(ax,.299,z,.69,.395,.867,white,0,-.06,-s*.09)
  u(ax+s*.30,.31,z,.135,.427,.901,trim,0,-.06,-s*.09)
  u(ax,.402,z+.435,.46,.125,.038,cool)
  u(ax,.511,z-.23,.405,.039,.174,cool,0,-.06,-s*.09)
  u(ax-s*.025,.535,z-.231,.258,.032,.089,gun,0,-.06,-s*.09)
  u(ax+s*.375,.29,z-.111,.052,.154,.36,ink)
  u(ax+s*.402,.293,z-.112,.022,.068,.228,trim)
  u(ax,.177,z-.443,.382,.17,.07,blue)
  u(ax,.204,z-.488,.274,.062,.029,trim)
  u(ax,-.239,z+.063,.379,.623,.388,gun,0,-.18)
  if(s===1){
   u(ax,-.563,z+.406,.415,.46,.83,blue)
   u(ax+.196,-.52,z+.276,.217,.52,1.16,white,0,.05)
   u(ax+.317,-.47,z+.27,.04,.141,1.175,trim)
   u(ax,-.511,z+.972,.339,.323,.38,ink)
   const arc=(swing-.5)*slash*2.71
   u(ax+sin(arc)*.91,-.664+slash*.22,z+1.05+cos(arc)*.91,.155,.193,1.92,foe?0xff4831:0xffab39,arc,.18-slash*.22,0,1)
   u(ax+sin(arc)*.93,-.59+slash*.22,z+1.05+cos(arc)*.93,.088,.065,1.98,0xfff6c7,arc,.18-slash*.22,0,1)
  }else{
   u(ax,-.392,z+.394,.464,.52,.892,cool)
   u(ax,-.325,z+.847,.357,.407,1.037,blue)
   u(ax,-.34,z+1.417,.273,.28,.28,ink)
   u(ax,-.337,z+1.57,.151,.143,.031,core,0,0,0,1)
   u(ax,-.095,z+.915,.195,.089,.51,gun)
   u(ax-.22,-.363,z+.721,.078,.122,.61,trim)
  }
 }
 for(const s of [-1,1])fx.push({x:ox+s*cos(a)*.46-sin(a)*.91,z:oz-s*sin(a)*.46-cos(a)*.91,y:base+y-.18,a,hot:foe,power:dash+.49*air})
}
export function vehicle(box,m,t,dead=false){
 const b=frame(box,m.x,m.y,m.z,m.a,1,!dead&&m.flash>.109)
 const drone=m.kind==='drone',hull=dead?0x403735:0x686f48,light=dead?0x342e2c:0xe7a52c
 if(drone){
  b(0,0,0,.65,.487,.832,ink)
  b(0,.245,0,.642,.173,.63,hull)
  b(0,.338,.1,.417,.05,.165,0xe74c25)
  b(0,0,.426,.42,.132,.082,dead?ink:0xff3212,0,0,0,1)
  for(let s of [-1,1]){
   b(s*.5,.09,0,.57,.18,.48,gun,0,0,s*.2)
   b(s*.669,.092,-.04,.278,.37,.78,hull)
   b(s*.669,.277,-.08,.242,.1,.47,light)
   b(s*.666,.079,-.44,.24,.172,.056,0xff5324,0,0,0,1)
   b(s*.669,-.122,0,.212,.12,.263,dead?ink:0xff5a23)
  }
  return
 }
 for(let s of [-1,1]){
  for(let j=-1;j<=1;j++){
   b(s*.801,.395,j*.945,.41,.714,.78,ink)
   b(s*.978,.395,j*.945,.111,.402,.401,hull)
  }
  b(s*.822,.877,0,.456,.254,3.062,hull)
  for(let j=-1;j<2;j++)b(s*.803,1.027,j*.96,.335,.056,.81,j===1?light:0x4f573c)
  b(s*.88,1.08,-.652,.083,.106,1.65,0x313a33)
  b(s*.867,.906,1.541,.239,.174,.05,light)
 }
 b(0,.778,0,1.473,.862,3.22,hull)
 b(0,1.217,-.79,1.35,.151,1.066,dead?ink:0x505842)
 for(let i=0;i<5;i++)b(0,1.303,-.51-i*.169,1,.033,.077,ink)
 b(0,1.389,.362,1.319,.45,1.253,hull)
 b(.44,1.639,.354,.251,.056,1.276,light)
 b(-.352,1.626,.292,.418,.213,.484,dead?ink:0x454838)
 b(-.357,1.746,.354,.24,.054,.124,dead?ink:0xff3315)
 b(.588,1.741,-.918,.035,.911,.035,ink,0,-.19)
 b(0,1.401,1.49-m.recoil,.283,.265,1.383,ink)
 b(0,1.41,2.19-m.recoil,.354,.312,.357,gun)
 if(!dead)b(-.341,1.65,.554,.26,.158,.109,0xff3017,0,0,0,1)
}
