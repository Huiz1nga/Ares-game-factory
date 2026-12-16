// HF-09 · 白隼. Positive local Z faces forward. The render and simulation paths
// intentionally share this hierarchy, including recoil, torso lean and bank.
import {cap,mix} from '../play/valley.mjs'
const {sin,cos,atan2,hypot,abs,PI,min,max,sqrt}=Math
const carbon=0x101629,indigo=0x233058,graphite=0x333f5b,steel=0x778ca9,ceramic=0xf2f5ff,
 silver=0xb3c6d9,red=0xff4422,amber=0xff9021,ice=0x18dfff,glow=0xb9ffff
const smooth=f=>{let u=cap(f);return u*u*(3-2*u)}
const heading=(x,z)=>atan2(x,z)
const wrap=a=>atan2(sin(a),cos(a))
function pivot(origin,yaw=0,pitch=0,roll=0,parent=null){
 const a=cos(yaw),b=sin(yaw),c=cos(pitch),s=sin(pitch),u=cos(roll),v=sin(roll)
 const rotate=(x,y,z)=>parent?parent.vec(x,y,z):{x,y,z}
 const X=rotate(a*u+b*s*v,c*v,-b*u+a*s*v),Y=rotate(-a*v+b*s*u,c*u,b*v+a*s*u),Z=rotate(b*c,-s,a*c)
 const vec=(x,y,z)=>({x:X.x*x+Y.x*y+Z.x*z,y:X.y*x+Y.y*y+Z.y*z,z:X.z*x+Y.z*y+Z.z*z})
 const at=(x,y,z)=>({x:origin.x+X.x*x+Y.x*y+Z.x*z,y:origin.y+X.y*x+Y.y*y+Z.y*z,z:origin.z+X.z*x+Y.z*y+Z.z*z})
 const part={at,vec,X,Y,Z,origin,a:heading(Z.x,Z.z),p:atan2(-Z.y,hypot(Z.x,Z.z)),r:atan2(X.y,Y.y)}
 part.joint=(x,y,z,yaw,pitch,roll)=>pivot(at(x,y,z),yaw,pitch,roll,part)
 return part
}
function track(from,point,rest,strength=1){
 if(!point)return rest
 const x=point.x-from.x,y=point.y-from.y,z=point.z-from.z
 return pivot(from,rest.a+wrap(atan2(x,z)-rest.a)*strength,mix(rest.p,atan2(-y,hypot(x,z)),strength),rest.r*(1-strength))
}
function shell(draw,frame){
 return (x,y,z,w,h,d,color,bevel=.18,taper=0,taperZ=0,sweep=0,lit=0)=>{
  const o=frame.at(x,y,z)
  draw(o.x,o.y,o.z,w,h,d,color,frame.a,frame.p,frame.r,lit,bevel,taper,taperZ,sweep)
 }
}
function link(a,b,width,depth,color,draw,yaw,bevel=.17){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,L=hypot(x,y,z)
 const dx=cos(yaw)*x-sin(yaw)*z,dz=cos(yaw)*z+sin(yaw)*x
 const bone=pivot({x:a.x+x*.5,y:a.y+y*.5,z:a.z+z*.5},yaw,atan2(dz,y),atan2(-dx,hypot(y,dz)))
 shell(draw,bone)(0,0,0,width,L+.05,depth,color,bevel)
 return bone
}
export function pose(m,t,draw=null){
 const speed=cap(hypot(m.vx,m.vz)/5.9),phase=m.step
 const skate=m.slide||0,plant=m.plant||0,inside=m.inside||1,bank=m.bank||0
 const flight=cap(m.y*1.45)*(1-skate),spool=m.spool||0
 const drift=m.gliding?0:cap((m.coast||0)*3)*flight
 const dash=m.rush?.49*skate:cap(m.dash*12),hover=cap(flight+.42*dash)*(1-skate)
 const guard=cap(m.guard*13+(m.bracing||0)),brace=m.brace||0,back=cap((m.recoil||0)*9)
 const act=m.cut||(m.reverse&&!m.guard&&!m.dash?{index:2,age:m.reverse,life:1,hitAt:.39}:null)||(m.swing>0?{index:2,age:.617*(1-m.swing/.38),life:.617,hitAt:.37}:null),progress=act?cap(act.age/act.life):0,side=act?.index===1?-1:1
 const heavy=act?.index===2,hit=act?.hitAt||.39
 const attack=act?sin(PI*smooth(progress)):0
 const pull=act?smooth(progress/(hit*.53)):0
 const sweep=act?smooth((progress-hit+.175)/.35):0
 const finish=1-smooth((progress-.67)/.33)
 const arc=m.cut?sin(PI*cap((progress-hit+.27)/.63)):0
 const coil=m.cut?pull*(1-sweep)*finish:0
 const drive=m.cut?smooth(progress/hit)*finish:0
 const transfer=drive*(heavy?1.12:.83)
 const compress=(m.pressure||0)
 const turn=act?side*(.53*pull-(heavy?1.47:1.11)*sweep)*finish+side*arc*(.39-.78*sweep):0
 const wind=act?side*(1.11*pull-2.34*sweep)*finish-side*arc*(.37-.74*sweep):0
 const push=act?sin(PI*cap((progress-.16)/.78)):0
 const recoil=cap((m.kick||0)*5.3),crush=(m.landing||0)*4.7
 const load=(m.cut?.struck?.size?1:0)*cap(1-abs(progress-hit)*3.2)
 const recoilStep=heavy?.174*drive:.073*arc
 const stride=speed*(1-hover),bob=-recoilStep-.079*compress+-.43*skate-.246*plant-.103*load+.045*sin(t*2.6)+.085*stride*abs(sin(phase))-.19*guard-.225*attack-.25*dash-.18*crush
 const hips=1.77+bob,root=pivot(m,m.a),stomp=side*push
 const lateral=cap((m.vx*cos(m.a)-m.vz*sin(m.a))/6,-1,1)
 const forward=cap((m.vx*sin(m.a)+m.vz*cos(m.a))/6,-1,1)
 const rest=1-cap(hover+speed+attack+guard)
 const tilt=.163+.14*compress-.145*coil+.153*transfer+(m.bracing||0)*.125+speed*.12+.32*dash+.20*hover+.24*skate+.11*plant-.14*drift+.19*guard+.32*push-.21*recoil+.12*crush
 const chest=root.joint(inside*(skate*.122-plant*.084)-side*.146*arc,hips+.16,.09*load+.201*transfer-.156*coil-.086*compress,
  turn+.08*sin(phase)*stride-.14*rest-.31*inside*skate,tilt,-lateral*.18+.23*stomp-.33*skate*inside+.14*plant*inside-.38*bank+side*(.21*coil-.148*drive))
 const bootJets=[]
 const ports={jets:[],pods:[],feet:[],chest:chest.at(0,.69,0),eye:null}
 const head=chest.joint(0,1.34,.17,-turn*.58,-tilt*.81-.05,.04*stomp)
 ports.eye=head.at(0,.09,.387)
 if(draw){
  const trunk=shell(draw,chest),mask=shell(draw,head),pelvis=shell(draw,root)
  pelvis(0,hips,0,.79,.334,.58,carbon,.24,.22)
  pelvis(0,hips-.021,.284,.376,.38,.195,silver,.19,.53,.12,.26)
  pelvis(0,hips+.047,.381,.217,.16,.074,red,.15,.51)
  trunk(0,.214,0,.54,.48,.434,graphite,.23,.29)
  for(let j=0;j<3;j++)trunk(0,.105+.125*j,.188,.46+j*.054,.089,.154,j===2?indigo:carbon,.17)
  trunk(0,.707,0,1.13,.83,.81,indigo,.24,.50,.23)
  trunk(0,.839,.298,1.046,.375,.439,graphite,.20,.46,.26,.19)
  trunk(0,.75,.502,.372,.416,.257,carbon,.29,.72,0,.28)
  trunk(0,.848,.618,.271,.197,.071,ice,.14,.61,0,0,1)
  trunk(0,.856,.667,.153,.104,.06,glow,.14,.57,0,0,1)
  trunk(0,1.093,.023,.57,.239,.58,carbon,.28)
  trunk(0,.859,-.48,.73,.911,.444,carbon,.16,.25)
  trunk(0,.731,-.705,.526,.51,.134,indigo,.20,.24)
  for(let i=0;i<4;i++)trunk(0,.643+i*.082,-.786,.28,.033,.052,i===2?ice:steel,.15,0,0,0,i===2?1:0)
  mask(0,0,0,.512,.52,.52,carbon,.27,.04,.13)
  mask(0,.193,-.019,.536,.271,.612,ceramic,.21,-.23,-.31,-.19)
  mask(0,.16,.259,.484,.123,.253,ceramic,.18,-.19,-.68,-.57)
  mask(0,.297,.023,.137,.135,.65,red,.18,-.31,-.11,-.13)
  mask(0,.028,.29,.487,.162,.164,0x091124,.16,.35)
  mask(0,.048,.373,.409,.058,.055,ice,.09,0,0,0,1)
  mask(0,-.102,.283,.201,.21,.214,ceramic,.18,.63,-.32,.18)
  mask(0,-.211,.319,.133,.12,.16,red,.16,.44)
  mask(0,.065,-.293,.212,.074,.05,ice,.12,0,0,0,1)
  for(let s of [-1,1]){
   const collar=shell(draw,chest.joint(s*.355,.838,.30,-.19*s,-.08,.32*s))
   collar(0,0,.128,.479,.294,.365,ceramic,.19,.22,-.11)
   collar(0,-.183,.149,.437,.091,.29,red,.18)
   collar(.03*s,.031,.323,.155,.06,.033,indigo,.09)
   mask(s*.26,-.025,.003,.123,.352,.449,silver,.17,.15,-.29,-.21)
   mask(s*.317,.016,-.05,.044,.181,.192,indigo)
   const ear=shell(draw,head.joint(s*.3,.004,-.136,0,-.97,-s*.177))
   ear(0,.143,0,.091,.57,.182,indigo,.14,-.4,-.6,-.55)
   ear(s*.053,.149,0,.031,.437,.063,silver,.14,-.3,-.5,-.51)
   const vent=shell(draw,chest.joint(s*.414,.637,.337,.54*s,0,.41*s))
   vent(0,0,.128,.288,.226,.194,carbon)
   for(let k=0;k<3;k++)vent(0,-.071+.069*k,.233,.196,.038,.047,k?steel:amber)
   const fin=shell(draw,head.joint(s*.247,.164,.329,0,-.17,-s*.89))
   fin(0,.131,0,.081,.484,.103,amber,.15,-.75,-.45)
   fin(0,-.044,.048,.06,.101,.047,amber)
   const hip=shell(draw,root.joint(.423*s,hips-.101,-.018,.14*s,-.456,-s*.46))
   hip(0,0,0,.322,.622,.611,silver,.17,-.17,-.36,-.12)
   hip(s*.15,.03,0,.098,.543,.471,ceramic,.19,-.14,-.25)
   hip(s*.201,-.08,0,.045,.087,.453,red)
  }
 }
 // Feet translate backwards linearly while planted; the second half is a lifted return.
 for(let s of [-1,1]){
  const u=((phase/(2*PI)+(s===1?.5:0))%1+1)%1
  const pass=u<.5?1-4*u:-cos(PI*(u-.5)*2)
  const lift=(u<.5?0:sin((u-.5)*2*PI))*.408*stride
  const travel=pass*.59*(1-hover)
  const lead=stomp*s
  const toe=s===inside
  const stepUp=m.cut&&s===side?.217*sin(PI*cap(progress/max(.1,hit-.055))):0
  // The inside sole edges across the ground while the other ankle swings wide to brake.
  const foot=root.at(s*(.428+.081*rest+.15*attack+.068*guard+.384*skate+.284*plant)+travel*lateral,
    .204+lift+stepUp+hover*(s===1?.087:.302)+(toe?-.043:.122)*skate,
    s*(.145+.207*rest)+travel*forward+lead*.595-hover*(s===1?.53:.91)+drift*(s===1?.72:.09)
      +(toe?.35:-.67)*skate+(toe?.34:-.27)*plant+side*s*(.103*load+.249*drive)+.123*transfer)
  const hip=root.at(s*.249,hips,0),span=hypot(foot.x-hip.x,foot.y-hip.y,foot.z-hip.z)
  const bend=.16+sqrt(max(0,.83**2-(span*.49)**2))*.74
  const knee={x:(foot.x+hip.x)*.5+sin(m.a)*bend+cos(m.a)*s*.105,y:(foot.y+hip.y)*.5+.056+lift*.4,
   z:(foot.z+hip.z)*.5+cos(m.a)*bend-sin(m.a)*s*.105}
  const ankle=pivot(foot,m.a+s*.115-.36*inside*skate,hover*.54+.24*lift-.79*stepUp+(toe?0:.24)*skate)
  ports.feet.push(foot)
  if(flight>.09||spool>.10||skate>.22){
   const exhaust=ankle.at(0,.045,-.372)
   bootJets.push({...exhaust,hot:false,ankle:true,power:.69*spool+.25*skate+.078*flight,dir:skate>.22?{x:-m.skateX,y:-.045,z:-m.skateZ}:root.vec(.052*s,-.22,-.98)})
   if(draw){
   const light=shell(draw,ankle)
   light(0,.037,-.325,.245,.124,.087,ice,.21,0,0,0,1)
   light(0,.045,-.371,.165,.093,.056,glow,.21,0,0,0,1)
   }
  }
  if(draw){
   const upper=link(knee,hip,.327,.365,carbon,draw,m.a)
   const thigh=shell(draw,upper)
   thigh(0,.019,0,.39,.47,.407,silver,.22,.19,.08)
   thigh(s*.195,.047,0,.099,.456,.32,indigo,.23,.13,-.2)
   const lower=link(foot,knee,.294,.344,graphite,draw,m.a)
   const shin=shell(draw,lower)
   shin(0,-.053,-.046,.47,.639,.57,indigo,.22,-.29,-.27,.18)
   shin(0,.098,.159,.358,.593,.223,ceramic,.25,.35,.59,.43)
   shin(s*.193,.034,-.075,.176,.59,.491,ceramic,.19,-.4,-.28,.19)
   shin(s*.291,.049,-.078,.073,.34,.241,indigo,.23,.41)
   shin(s*.303,-.147,-.045,.08,.079,.291,red,.16,-.21)
   shin(0,.11,-.296,.284,.252,.241,carbon,.24)
   shin(0,.079,-.425,.181,.121,.045,ice,.17,0,0,0,1)
   const pad=shell(draw,pivot(knee,m.a,-.28))
   pad(0,0,.159,.39,.39,.418,ceramic,.21,.35,.47,.32)
   pad(0,.068,.364,.233,.071,.032,indigo)
   const boot=shell(draw,ankle)
   boot(0,-.091,.077,.458,.178,.86,carbon,.22,-.133)
   boot(0,.015,.187,.452,.215,.681,indigo,.23,-.27,-.41,-.19)
   boot(0,-.03,.47,.339,.117,.195,red,.22,-.32,-.36,-.17)
   boot(0,.116,.16,.361,.206,.327,steel,.21,-.22,-.32,-.45)
  }
 }


 // Segmented shoulder mantles, swept flight vanes and twin vector lights.
 for(let s of [-1,1]){
  const plume=chest.joint(.473*s,.74,-.49,.09*s,-.34+hover*.39,-s*(.24+dash*.24))
  const jet=plume.at(0,-.34,-.57)
  ports.jets.push({...jet,a:m.a+.155*s,hot:false,power:.53*dash+.54*spool+.14*flight+.34*push+.10*speed+.51*skate,dir:skate>.15?{x:-m.skateX,y:-.10,z:-m.skateZ}:plume.vec(0,-.33,-1)})
  if(draw){
   const j=shell(draw,plume)
   j(0,.014,-.218,.38,.767,.482,indigo,.24,-.11,-.24)
   j(0,-.291,-.369,.354,.339,.33,carbon,.24)
   j(0,-.329,-.521,.245,.219,.058,ice,.26,0,0,0,1)
   j(0,-.34,-.56,.165,.123,.046,glow,.19,0,0,0,1)
   j(s*.16,.037,-.234,.174,.639,.434,silver,.21,-.26,-.23,.32)
   const wing=shell(draw,plume.joint(.187*s,.11,-.202,0,-.82,-s*(.84+hover*.34)))
   wing(0,.156,0,.347,1.451,.366,indigo,.2,-.65,-.68,-.5)
   wing(s*.082,.155,-.163,.214,1.455,.123,ceramic,.18,-.81,-.68,-.24)
   wing(s*.061,-.176,-.238,.149,.43,.048,red,.2,-.38,-.2)
   wing(-s*.141,.418,.107,.073,.736,.09,ice,.2,-.47,-.31,0,.93)
   const skirt=shell(draw,plume.joint(.21*s,-.193,-.214,0,.92,s*.33))
   skirt(0,-.443,0,.262,1.015,.267,graphite,.18,.56,.59,.55)
   skirt(s*.116,-.41,0,.133,.955,.242,silver,.21,.66,.59,.51)
  }
  const joint=chest.at(.79*s,.869,0)
  const bladeSide=s===1
  const angle=m.a+(bladeSide?turn+wind+.182*rest:turn*.34+.115*rest)
  const elbow=chest.at(s*(.866+.35*attack+.145*coil),.309+(bladeSide?.35*guard+.28*attack+(heavy?.474:side===1?.147:.256)*coil+.148*arc:.172-.16*arc),
    bladeSide?.057-.531*dash-.25*pull*(1-sweep):.08-back*.24-.78*attack)
  const arm=pivot(elbow,angle+(bladeSide?-.19*guard:0),bladeSide?.51+.246*rest-.86*guard-.41*attack+.36*hover-.19*arc-(heavy?.35:.053)*coil: .131+.112*rest+.88*attack+.35*dash-.143*back-.27*drift,-s*.1)
  if(draw){
   link(elbow,joint,.332,.345,graphite,draw,m.a)
   const capFrame=chest.joint(s*.856,.925,0,s*.115,-.17,-s*(.21+.276*attack+.235*hover))
   const b=shell(draw,capFrame)
   b(0,-.022,0,.597,.49,.681,indigo,.26)
   b(s*.106,.133,.012,.737,.413,.84,ceramic,.2,-.285,-.43,-.27)
   b(s*.227,.317,-.065,.362,.15,.674,silver,.2,-.28,-.17,-.33)
   const crest=shell(draw,capFrame.joint(.326*s,.108,-.117,.236*s,-.77,-s*.69))
   crest(0,.158,0,.175,.966,.412,ceramic,.17,-.59,-.7,-.47)
   crest(s*.081,.125,0,.073,.814,.206,indigo,.14,-.39,-.72,-.43)
   crest(s*.115,.06,0,.041,.198,.141,amber,.14)
   b(s*.423,.183,-.028,.116,.437,.76,red,.19,-.23,-.26,-.15)
   b(s*.488,.167,-.006,.042,.175,.361,indigo,.17)
   b(s*.497,.151,.006,.051,.055,.264,ice,.12,0,0,0,1)
   b(s*.129,.099,.391,.396,.105,.082,carbon,.13)
   b(s*.181,.097,.439,.18,.052,.044,amber,.12)
   b(s*.314,-.141,-.14,.185,.378,.702,indigo,.17,-.15,-.55,-.34)
   b(s*.384,-.198,-.17,.11,.19,.612,silver,.18,-.34,-.24,-.41)
   const fist=shell(draw,arm)
   fist(0,0,0,.39,.399,.411,carbon,.24)
   fist(0,0,.366,.391,.396,.603,indigo,.19,.12)
   fist(0,.186,.359,.353,.142,.534,silver)
   fist(0,0,.819,.347,.344,.369,carbon,.21)
   for(let i=0;i<3;i++)fist(s*.165,-.083,.713+i*.088,.067,.129,.061,steel,.16)
  }
  if(bladeSide){
   const plate=arm.joint(.219,.041,.29,.042,-.08,.066-guard*.73)
   ports.shield=plate.at(.231,.094,-.185)
   if(draw){
    const sh=shell(draw,plate)
    sh(0,0,.079,.219,.606,1.319,graphite,.2,.22)
    sh(.093,.038,.164,.182,.574,1.465,ceramic,.23,.16,-.18,.11)
    sh(.196,.046,.134,.055,.134,1.347,red,.14)
    sh(.199,.086,-.179,.071,.213,.402,indigo)
    sh(.231,.094,-.185,.039,.05,.26,ice,.12,0,0,0,1)
   }
   const edge=arm.joint(0,0,.939,wind*.303+.16*(1-pull), .018-.19*guard+(heavy?.59:-.46)*sin(PI*sweep*2)+(m.cut?(heavy?-.425*coil+.21*sweep*finish:.28*side*arc*(1-2*sweep)):0),-.091)
   const length=1.48+.958*pull*finish+.33*push
   ports.blade=edge.at(0,0,.227);ports.tip=edge.at(0,0,length+.22)
   if(draw){
    const sword=shell(draw,edge)
    sword(0,0,0,.203,.23,.539,graphite,.24)
    sword(0,.012,.183,.258,.547,.107,carbon,.25)
    sword(0,.017,.249,.15,.317,.095,amber,.2)
    sword(0,0,.225+length*.5,.086,.171,length,amber,.28,0,-.09,-.034,1)
    sword(0,-.043,.237+length*.51,.068,.099,length,0xfff5ae,.18,0,0,0,1)
   }
  }else{
   const base=arm.joint(-.036,.072,.874-back*.12)
   const rifle=track(base.origin,m.gunEnd,base,cap(back*3)*(1-attack))
   ports.gun=rifle.at(0,.059,1.239)
   ports.gunAxis=rifle.Z
   if(draw){
    const gun=shell(draw,rifle)
    gun(0,.083,.227,.379,.42,1.336,carbon,.18)
    gun(0,.229,.061,.346,.161,1.201,steel,.23,-.23)
    gun(0,.317,.038,.125,.079,.73,indigo,.2)
    gun(-.153,.044,.116,.164,.297,.91,ceramic,.2)
    gun(-.231,.033,.281,.043,.112,.43,red)
    gun(0,.067,.924,.227,.244,.557,graphite)
    gun(0,.059,1.087,.301,.304,.286,indigo,.24)
    gun(0,.059,1.23,.23,.232,.036,carbon,.22)
    gun(0,.059,1.24,.147,.124,.04,ice,.19,0,0,0,1)
    gun(0,.178,.89,.092,.041,.564,ice,.14,0,0,0,1)
   }
  }
 }
 const deploy=cap(brace?smooth((.345-(m.focus||0))/.225):recoil*4.9)
 const mount=chest.at(-.637,1.255,-.37)
 const turret=track(mount,m.look,pivot(mount,m.a,-2.47*(1-deploy)+.218*deploy-recoil*.087),deploy)
 const tube=turret.joint(0,0,-.27*recoil-.276*(1-deploy))
 ports.cannon=tube.at(0,0,1.845);ports.cannonAxis=tube.Z
 const rack=chest.joint(.653,1.283,-.27,.146,-.71-.39*cap((m.salvo||0)*4),-.12)
 if(draw){
  const b=shell(draw,tube),base=shell(draw,turret)
  base(0,-.161,-.131,.454,.514,.604,graphite,.24)
  b(0,0,.251,.379,.396,1.319,carbon,.23)
  b(0,.149,.353,.293,.147,1.322,silver,.24)
  b(0,.021,1.192,.216,.218,1.083,graphite,.15)
  for(let s of [-1,1]){
   b(s*.133,.008,1.322,.071,.191,1.001,indigo,.13)
   b(s*.171,.008,1.315,.031,.055,.843,ice,.14,0,0,0,1)
   b(s*.188,.021,.352,.072,.263,.69,ceramic,.18)
  }
  b(0,0,1.646,.377,.303,.361,carbon,.2)
  b(0,.102,1.664,.374,.127,.343,silver,.15)
  b(0,0,1.834,.234,.145,.041,ice,.24,0,0,0,1)
  const cover=shell(draw,rack)
  cover(0,0,-.106,.597,.562,.915,indigo,.153)
  cover(0,.234,-.099,.618,.163,.911,ceramic,.18)
  cover(0,-.014,.329,.617,.529,.156,red,.19)
  cover(0,-.014,.391,.579,.496,.084,carbon,.17)
 }
 for(let i=0;i<6;i++){
  const x=(i%3-1)*.171,y=(i<3?.103:-.103)-.018
  ports.pods.push(rack.at(x,y,.485))
  if(draw){
   const pod=shell(draw,rack)
   pod(x,y,.44,.142,.149,.045,steel,.29)
   pod(x,y,.472,.106,.107,.063,(m.spent||0)>i?carbon:amber,.31)
  }
 }
 ports.jets.push(...bootJets)
 ports.podAxis=rack.Z
 return ports
}
