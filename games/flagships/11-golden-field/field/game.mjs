import {cap,mix,rng,TAU} from '../play/valley.mjs'
import {space,clearance,reversal,vault} from './spacing.mjs'
import {pose} from './halcyon.mjs'
import {orchard,road} from './models.mjs'
const {sin,cos,atan2,abs,hypot,min,max,PI}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const dir=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const angle=a=>atan2(sin(a),cos(a))
const clamp=m=>{m.x=cap(m.x,-22,22);m.z=cap(m.z,-17,17)}
const unit=(kind,x,z,hp,a=0)=>({kind,x,z,hp,max:hp,a,y:kind==='drone'?1.58:0,step:0,vx:0,vz:0,cd:0,
 flash:0,guard:0,dash:0,swing:0,flinch:0,recoil:0,inv:0,stun:0,alarm:0,dashCD:0,shieldCD:0,charge:0,energy:1,focus:0,kick:0,podCD:0,railCD:0,landing:0,salvo:0,spent:0,coast:0,bank:0,slide:0,plant:0,spool:0})
const timers=(a,d)=>{for(const k of ['flash','guard','dash','swing','recoil','inv','flinch','stun','cd','dashCD','shieldCD','kick','focus','landing','salvo','railCD','podCD'])a[k]=max(0,a[k]-d)}
export const levels=['谷风公路','北线伏击']
export function mission(route=0,hull=100){
 const s={p:unit('pilot',0,0,hull,2.26),route,t:0,elapsed:0,trees:orchard(route),mobs:[],bolts:[],wrecks:[],tracks:[],imprints:[],scars:[],fx:[],bits:[],
 sounds:[],missiles:[],rails:0,volleys:0,swings:0,links:0,streak:0,stop:0,wave:0,kills:0,blocks:0,counters:0,hits:0,damage:0,dashes:0,shake:0,rnd:rng(726),lastTrack:-1,combo:null,phase:'play',next:0}
 spawn(s);return s
}
export function upgrade(s,choice){
 if(s.phase!=='upgrade'||![0,1].includes(choice))return
 s.perk=choice===0?'rush':'mirror'
 s.phase='play'
 s.p.energy=1;s.p.shieldCD=0;s.p.dashCD=0
 s.p.hp=min(s.p.max,s.p.hp+14)
 spawn(s)
}
function spawn(s){
 s.wave++;s.next=0;s.waveTime=0
 const {p,route,wave}=s
 const pack=(!route?[
  [['tank',6,-5.25],['drone',-6,-2],['drone',9,3]],
  [['knight',-8,-5],['tank',9,3],['drone',-2,-10],['drone',10,-8]],
  [['knight',8,2],['tank',-10,5],['tank',-7,-8],['drone',9,-8],['drone',2,10]],
  [['knight',-6,4],['tank',7,-7],['knight',8,6],['drone',-9,-4]]
 ]:[
  [['knight',-6,-3],['drone',7,-6],['tank',8,1]],
  [['tank',-9,-6],['tank',10,2],['drone',3,-10],['knight',-8,6]],
  [['knight',-7,3],['knight',9,-5],['drone',1,-9],['tank',7,9]],
  [['knight',-6,-6],['tank',-9,4],['tank',9,4],['knight',6,-7],['drone',0,9]]
 ])[wave-1]
 for(const [kind,dx,dz] of pack){
  let x=p.x+dx,z=p.z+dz
  if(abs(x)>22)x=p.x-dx
  if(abs(z)>17)z=p.z-dz
  const m=unit(kind,x,z,kind==='knight'?196:kind==='tank'?98:36)
  m.a=dir(m,p);m.id=s.kills+s.mobs.length;m.cd=.83+s.mobs.length*.44;m.side=m.id%2?1:-1
  m.commander=wave===4&&kind==='knight';s.mobs.push(m)
 }
 s.sounds.push({type:'wave'})
}
function effect(s,type,m,y=1.4,life=.3,a=m.a,k=1){
 s.fx.push({type,x:m.x,z:m.z,y,a,k,life,age:0,seed:s.rnd()*99999|0})
}
function knockTrees(s,b,r){
 for(const q of s.trees)if(!q.fall&&q.kind!=='wall'&&dist(q,b)<r){
  q.fall=s.t;q.dir=dir(b,q);effect(s,'leaves',q,1,.72,q.dir)
 }
}
function explode(s,m){
 const k=m.kind==='drone'?.70:m.kind==='knight'?1.28:1.09
 s.kills++;s.shake=.21*k
 s.sounds.push({type:'break',kind:m.kind,range:dist(m,s.p)})
 s.scars.push({x:m.x,z:m.z,r:k*2.11,t:s.t})
 s.wrecks.push({...m,y:m.kind==='tank'?-.14:.17,born:s.t})
 knockTrees(s,m,k*3.1)
 effect(s,'blast',m,.80,4.4,m.a,k)
 effect(s,'detonate',m,height(m),.61,m.a,k*1.34)
 effect(s,'chaff',m,.33,.77,m.a,k*1.3)
 const r=s.rnd
 for(let i=0;i<k*34;i++){
  const a=r()*TAU,v=(1+r()*5)*k
  s.bits.push({x:m.x,y:m.y+.49+r()*1.6,z:m.z,vx:sin(a)*v,vz:cos(a)*v,vy:r()*7+1,a,r:.076+r()**2*.27,
   rgb:[0x33303a,0x211d24,0xcc4a1a,0x564438,0x696549][r()*5|0],bounces:0})
 }
}
function hit(s,m,dmg,force=false){
 if(m.hp<=0)return
 if(!force&&m.kind==='knight'&&m.alarm>0)dmg*=.38
 m.hp-=dmg;m.flash=force?.31:dmg>18?.151:.092
 effect(s,'spark',m,m.y+(m.kind==='knight'?2.1:.8),.22,dir(m,s.p),force?1.6:.75)
 if(m.hp<=0){
  // Resolve a killing cut visually before the fireball replaces the armour.
  if(s.strike?.target===m&&s.stop>0)s.strike.breaking=true
  else explode(s,m)
 }
 else if(force){m.stun=.65;m.alarm=0;m.cd=.97}
}
function touch(s,m,dmg,source=m){
 const p=s.p
 if(p.inv>0||s.combo&&s.combo.age<.61||p.dash>.012)return
 if(p.guard>0){
  s.blocks++;p.inv=.39;p.a=dir(p,m)
  effect(s,'shield',p,p.y+1.89,.48,p.a)
  const perfect=p.guard>(s.perk==='mirror'?.10:.19)
  s.sounds.push({type:'return',perfect})
  if(perfect&&m.hp>0&&dist(p,m)<5.35){
   s.counters++;p.cut=null;p.kick=0;p.dash=0;p.guard=0;p.swing=0;p.shieldCD=.54;p.energy=min(1,p.energy+.36)
   p.coast=p.bank=p.spool=0;p.gliding=false;p.wash=[]
   s.combo={...reversal(p,m),held:0,pinned:false,clock:0,echoes:[]}
   m.dash=0;m.alarm=0;m.stun=.94
  }else if(perfect&&m.hp>0){
   fire(s,p,m,36,22);p.shieldCD=.46
  }
  return
 }
 p.hp=max(0,p.hp-dmg);p.inv=.54;p.flash=.15;s.shake=.21;s.damage+=dmg
 s.sounds.push({type:'damage'});effect(s,'spark',p,1.8,.26,dir(p,m))
 if(p.hp===0){s.phase='lost';s.sounds.push({type:'lost'});effect(s,'blast',p,1,3)}
}
const height=m=>m.kind==='tank'?1.22:m.kind==='knight'?1.89:m.y+.11
function fire(s,owner,target,dmg,speed,aim=null,offset=0){
 const good=owner===s.p
 owner.recoil=.107
 if(good)owner.gunEnd=target?{x:target.x,y:height(target),z:target.z}:{x:owner.x+sin(aim)*25,y:owner.y+1.9,z:owner.z+cos(aim)*25}
 const source=good?pose(owner,s.t).gun:{x:owner.x+sin(owner.a)*(owner.kind==='tank'?2.24:.45),z:owner.z+cos(owner.a)*(owner.kind==='tank'?2.24:.45),y:owner.kind==='tank'?1.4:owner.y}
 const a=(good?dir(source,owner.gunEnd):aim??dir(source,target))+offset
 const vy=good?(owner.gunEnd.y-source.y)*speed/max(.19,dist(source,owner.gunEnd)):0
 const b={...source,origin:source,a,owner,dmg,speed,vy,good,life:good?.8:2.5,age:0}
 s.bolts.push(b)
 effect(s,good?'pulse':'muzzle',source,b.y,.091,a,good?.64:1)
 s.sounds.push({type:good?'flow':'salvo',side:s.hits%2})
}
function sorted(s){
 return s.mobs.filter(m=>m.hp>0).sort((a,b)=>dist(a,s.p)-dist(b,s.p))
}
function special(s,input,d){
 const p=s.p,list=sorted(s)
 if(input.rockets&&p.podCD<=0&&list.length){
  p.salvo=.69;p.podCD=7.5;p.spent=0;s.volleys++
  s.sounds.push({type:'lock'})
 }
 if(input.rail&&p.railCD<=0&&list.length){
  p.railCD=4.6;p.focus=.345;p.brace=1;s.sounds.push({type:'prime'})
 }
 if(p.brace){
  const m=targetFor(s,input.aim)||list[0]
  if(m)p.look={x:m.x,z:m.z,y:height(m)}
 }
 if(p.podCD<.37)p.spent=0
 if(p.salvo>0&&p.spent<6&&p.salvo<=.57-p.spent*.079&&list.length){
  const rig=pose(p,s.t),idx=p.spent++,tip=rig.pods[idx],m=list[idx%min(3,list.length)]
  s.missiles.push({idx,...tip,origin:tip,axis:rig.podAxis,age:0,target:m,trail:[tip],duration:.64+dist(tip,m)*.022})
  s.shake=max(.035,s.shake);s.sounds.push({type:'rocket',side:idx%2})
  effect(s,'ignition',tip,tip.y,.139,p.a)
 }
 if(p.brace&&p.focus<=0&&!p.cut&&!p.dash&&!p.guard){
  let m=targetFor(s,input.aim)||list[0]
  if(m){
   p.a=dir(p,m);p.kick=.236;p.look={x:m.x,z:m.z,y:height(m)}
   const src=pose(p,s.t).cannon,aim=dir(src,m)
   let end={x:m.x,z:m.z,y:height(m)},length=dist(src,m)
   s.rails++;s.sounds.push({type:'rail'});s.shake=.194
   for(const enemy of s.mobs){
    const off=angle(dir(src,enemy)-aim)
    const range=dist(src,enemy),projected=cos(off)*range
    if(enemy===m||(enemy.hp>0&&projected>0&&projected<16&&abs(sin(off))*range<.91)){
     if(projected>length){
      length=projected
      end={x:src.x+sin(aim)*length,z:src.z+cos(aim)*length,y:height(enemy)}
     }
     hit(s,enemy,48);s.hits++
     effect(s,'detonate',enemy,height(enemy),.4,aim,.83)
    }
   }
   p.look=end
   s.fx.push({type:'lance',...pose(p,s.t).cannon,end,life:.203,age:0,a:aim,k:1,seed:13})
   p.railEnd=end;p.cd=max(.239,p.cd)
  }else p.railCD=0
  p.brace=0
 }
}
function rockets(s,d){
 const next=[]
 for(const b of s.missiles){
  b.age+=d
  const u=cap(b.age/b.duration)
  if(b.target.hp<=0&&u<.52)b.target=sorted(s)[0]||b.target
  const target=b.target,axis=b.axis,src=b.origin
  const r=1-u,fan=(b.idx-2.5)*.85
  const yaw=dir(src,target)
  const profile=(key,x2,x3)=>r*r*r*src[key]+3*u*r*r*(src[key]+axis[key]*3.3)+3*u*u*r*x2+u*u*u*x3
  b.x=profile('x',target.x+cos(yaw)*fan*2,target.x)
  b.z=profile('z',target.z-sin(yaw)*fan*2,target.z)
  b.y=profile('y',5.33+abs(fan)*.78,height(target))
  if(!b.last||b.age-b.last>=.015){
   b.trail.push({x:b.x,y:b.y,z:b.z});b.last=b.age
   if(b.trail.length>19)b.trail.shift()
  }
  if(u<1){next.push(b);continue}
  effect(s,'detonate',b,b.y,.42,yaw,.69)
  s.sounds.push({type:'boomlet'});s.shake=max(s.shake,.116)
  for(const m of s.mobs)if(m.hp>0&&dist(m,b)<1.62){hit(s,m,m===target?16:7);s.hits++}
  knockTrees(s,b,1.77)
  s.tracks.push({x:b.x,z:b.z,power:1.5,r:2.49})
 }
 s.missiles=next
}
function targetFor(s,aim){
 let target,near=1e6
 const facing=aim?atan2(aim.x,aim.z):null,p=s.p
 for(const m of s.mobs){
  if(m.hp<=0)continue
  const len=dist(m,p),da=aim?abs(angle(dir(p,m)-facing)):0
  if(aim&&da>(len<3.3?1.06:.23+.39/len))continue
  const score=len+da*11
  if(score<near){near=score;target=m}
 }
 return target
}
function slash(s,target){
 const p=s.p,i=s.t-p.lastSlash<.93?(p.chain+1)%3:0
 p.lastSlash=s.t;p.chain=i
 const rapid=p.riposteUntil>s.t
 if(rapid)p.riposteUntil=i===2?0:s.t+.84
 p.cut={index:i,age:0,rapid,life:rapid?[.258,.244,.488][i]:[.39,.415,.617][i],hitAt:i===2?(rapid?.274:.46):.4,
  target,facing:dir(p,target),struck:new Set(),trail:[]}
 p.cd=p.cut.life;p.a=p.cut.facing
 s.sounds.push({type:'sweep',stage:i})
}
function melee(s,d){
 const p=s.p,c=p.cut
 if(!c)return
 c.age+=d
 let q=c.age/c.life
 if(q>=1){if(!c.struck.size)s.link=0;p.cut=null;return}
 if(q<c.hitAt&&c.target.hp>0){
  c.facing+=angle(dir(p,c.target)-c.facing)*min(1,d*22)
  const reach=c.target.kind==='knight'?clearance(c.target,cos(c.facing))+.05:2.29
  if(dist(p,c.target)>reach&&q>.1){
   let step=min(dist(p,c.target)-reach,d*(c.rapid?9.2:c.index===2?7.2:5.8))
   p.x+=sin(c.facing)*step;p.z+=cos(c.facing)*step;clamp(p)
  }
 }
 space(s,false)
 p.a=c.facing
 const rig=pose(p,s.t),start=rig.blade,end=rig.tip
 // Project the moving blade down onto the crop. Thin imprints and the
 // illuminated wake use the same path, even as the pilot turns.
 const reach=hypot(end.x-p.x,end.z-p.z)
 const at=cap((c.index===2?2.37:2.21)/max(.001,reach))
 const furrow={x:mix(p.x,end.x,at),z:mix(p.z,end.z,at),y:.39+.094*end.y}
 if(p.y<.25&&q>c.hitAt-.163&&q<c.hitAt+.206&&(!c.furthest||dist(c.furthest,furrow)>.82)){
  s.imprints.push({...furrow,power:c.index===2?.81:.61,r:.894})
  c.furthest=furrow
 }
 c.trail.push({start,end,q,furrow})
 if(c.trail.length>23)c.trail.shift()
 if(abs(q-c.hitAt)>.19)return
 const dx=end.x-start.x,dz=end.z-start.z
 for(const m of s.mobs){
  if(c.struck.has(m)||m.hp<=0)continue
  const v=cap(((m.x-start.x)*dx+(m.z-start.z)*dz)/(dx*dx+dz*dz+.0001))
  const contact={x:start.x+v*dx,z:start.z+v*dz,y:mix(start.y,end.y,v)}
  const edge=dist(contact,m)
  if(edge>(m.kind==='tank'?1.24:.89))continue
  const heavy=c.index===2
  if(!c.struck.size){
   s.stop=heavy?.109:.043;s.shake=heavy?.202:.105;
   // This clock continues during hit-stop. Camera pressure and armour flex start on contact.
   s.strike={age:0,life:heavy?.34:.198,spot:contact,a:dir(p,m),heavy,side:c.index===1?-1:1,target:m}
   const foot=rig.feet[c.index===1?0:1]
   if(p.y<.22){
    s.imprints.push({...foot,power:heavy?1.42:1.12,r:heavy?1.43:.91})
    if(abs(foot.z-road(foot.x,s.route))>1.12)effect(s,'straw',foot,.14,.43,p.a,heavy?.84:.58)
   }
   s.sounds.push({type:'clang',stage:c.index})
   s.swings++;s.streak=c.index+1;s.chainAt=s.t
   s.link=c.index===0?1:s.link===c.index?s.link+1:0
   if(heavy&&s.link===3){
    s.links++;s.link=0;s.bonus=s.t
    p.railCD=max(0,p.railCD-1);p.podCD=max(0,p.podCD-1)
    s.sounds.push({type:'link'})
   }
  }
  const a=dir(p,m)
  c.struck.add(m);s.hits++;hit(s,m,[26,33,62][c.index])
  const push=heavy?1.62:.292
  m.impulse=push;m.impactYaw=a
  m.flinch=.255;m.torque=c.index===1?-1:1;m.knock=heavy?.89:c.index===1?.536:.472
  if(heavy){effect(s,'chaff',m,.33,.61,a,1.17);effect(s,'shock',m,1.87,.42,a,1.08)}
  if(heavy){m.stun=.44;m.alarm=0;m.dash=0;s.tracks.push({x:m.x,z:m.z,power:1.52,r:.83,wave:3.69})}
  effect(s,'contact',contact,contact.y,heavy?.36:.25,a,heavy?1.5:1)
  knockTrees(s,m,heavy?2.36:1.1)
 }
}
function walk(m,d){
 m.x+=m.vx*d;m.z+=m.vz*d;clamp(m)
 m.step+=hypot(m.vx,m.vz)*d*2.65
}
function pilot(s,input,d){
 const p=s.p
 let {x=0,z=0,aim=null}=input
 const speed=max(1,hypot(x,z));x/=speed;z/=speed
 const target=targetFor(s,aim),facing=aim?atan2(aim.x,aim.z):null
 let a=target&&(input.fire||aim||!x&&!z)?dir(p,target):facing??(x||z?atan2(x,z):p.a)
 if(input.guard&&p.shieldCD<=0&&p.dash<=0){
  p.cut=null;p.kick=0;p.guard=.46;p.shieldCD=s.perk==='mirror'?.71:1.08;s.sounds.push({type:'guard'})
  if(target)p.a=dir(p,target)
 }
 if(input.dash&&p.dashCD<=0&&p.energy>=(s.perk==='rush'?.18:.26)){
  p.cut=null;p.kick=0;p.dash=.173;p.dashCD=s.perk==='rush'?.38:.52;p.guard=0;p.energy-=s.perk==='rush'?.18:.26;s.dashes++
  p.drive=x||z?atan2(x,z):a;p.inv=.2
  effect(s,'dash',p,1.7,.25,p.drive);s.sounds.push({type:'dash'})
 }
 const wasHigh=p.y>.12,boost=p.dash>0
 const brake=!!(p.guard||p.cut||(input.fire&&target&&dist(p,target)<4.1))
 const air=!!(input.dashHeld&&!brake&&p.energy>0&&(boost||p.gliding)&&!p.empty)
 // Lower flight envelope. The pilot lifts off progressively and coasts after thrust cuts out.
 p.gliding=air
 p.coast=brake?0:air?.367:boost?0:max(0,p.coast-d)
 const skim=!boost&&!air&&p.coast>0
 p.spool=mix(p.spool,boost?1:air?.79:0,1-Math.exp(-d*(boost?28:air?13:brake?35:8.1)))
 p.y=mix(p.y,air?.763:boost?.171:0,1-Math.exp(-d*(boost?14:air?9.7:brake?28:skim?8.6:16)))
 if(wasHigh&&p.y<=.12&&!boost){p.landing=.21;s.sounds.push({type:'land'});s.tracks.push({x:p.x,z:p.z,power:1.17,r:2.1});effect(s,'chaff',p,.31,.48,p.a)}
 if(air&&!boost){p.energy=max(0,p.energy-d*.39);if(!p.energy)p.empty=true}
 if(!input.dashHeld)p.empty=false
 if(!air&&!boost)p.energy=min(1,p.energy+d*.21)
 if(boost){
  const thrust=air?18.9+2.7*p.dash/.173:22
  p.vx=sin(p.drive)*thrust;p.vz=cos(p.drive)*thrust;p.bank*=.82
  knockTrees(s,p,1.18)
  if(s.perk==='rush')for(let m of s.mobs){
   if(m.ram===s.dashes||dist(p,m)>max(1.74,clearance(m,cos(dir(p,m)))+.045))continue
   m.ram=s.dashes;hit(s,m,37);s.shake=.12;effect(s,'arc',p,p.y+1.1,.24,p.drive)
  }
 }else{
  const run=air?8.14:p.guard?2.27:p.cut?2.94:5.76
  const v=hypot(p.vx,p.vz),norm=max(.01,v)
  const dot=(p.vx*x+p.vz*z)/norm,turn=(p.vz*x-p.vx*z)/norm
  const steer=cap(-dot)*7+abs(turn)*3.6
  const follow=brake?29:air?(x||z?6.47+steer:2.65):skim?3.74+steer+7.2*(1-p.coast/.367)**3:19
  const grip=1-Math.exp(-d*follow)
  p.vx=mix(p.vx,x*run,grip);p.vz=mix(p.vz,z*run,grip)
  p.bank=mix(p.bank,air||skim?turn:0,1-Math.exp(-d*10))
 }
 if((air||skim)&&!input.fire&&!aim&&!brake&&hypot(p.vx,p.vz)>.65)a=atan2(p.vx,p.vz)
 if(!p.kick||boost||p.guard)p.a+=angle((boost?p.drive:a)-p.a)*(1-Math.exp(-d*((air||skim)&&!aim&&!input.fire?12:21)))
 const prev=p.step
 walk(p,d)
 space(s,false)
 if(p.cut&&p.guard>0)p.cut=null
 if((air||skim)&&p.spool>.18&&(!p.wash?.length||s.t-p.wash.at(-1).born>=.02)){
  const ports=pose(p,s.t).jets
  if(ports.length===4)(p.wash??=[]).push({born:s.t,ports:ports.slice(2),power:p.spool})
 }
 if(p.wash?.length)p.wash=p.wash.filter(sample=>s.t-sample.born<.207)
 if(!boost&&p.y<.12&&Math.floor(p.step/PI)!==Math.floor(prev/PI)){
  s.sounds.push({type:'step'})
  const foot=pose(p,s.t).feet[Math.floor(p.step/PI)%2]
  s.imprints.push({...foot,power:1.07,r:.82})
  if(abs(foot.z-road(foot.x,s.route))>1.15)effect(s,'straw',foot,.23,.49,p.a,.39)
 }
 if(s.t-s.lastTrack>(boost?.025:air?.054:skim?.075:.097)&&hypot(p.vx,p.vz)>.4){
  const slip=air||boost||skim
  const speed=hypot(p.vx,p.vz),dx=p.vx/speed,dz=p.vz/speed
  s.tracks.push({x:p.x-dx*(slip?.51:.06),z:p.z-dz*(slip?.51:.06),
   r:boost?2.31:air?1.94:skim?1.28+p.coast:1.03,power:boost?1.34:air?1.10:skim?.89:.84,dx:slip?dx:0,dz:slip?dz:0})
  s.lastTrack=s.t
  if(slip&&abs(p.z-road(p.x,s.route))>1.18)effect(s,'straw',{x:p.x-.82*dx,z:p.z-.82*dz},.44,.66,atan2(dx,dz),boost?.97:.62)
 }
 if(input.fire&&p.cd<=0&&!boost&&p.guard<=0&&!p.cut&&!p.brace){
  p.a=a
  if(target&&dist(target,p)<(target.kind==='knight'?(p.riposteUntil>s.t?4.31:3.88):3.41))slash(s,target)
  else{p.cd=.137;fire(s,p,target,5,25,a)}
 }
 melee(s,d)
}
function enemy(s,m,d){
 const p=s.p,r=dist(m,p),a=dir(m,p),elite=m.kind==='knight',tank=m.kind==='tank'
 if(m.stun>0){m.vx=m.vz=0;return}
 if(!elite&&!tank)m.y=1.49+.26*sin(s.t*3.71+m.id)
 if(elite&&m.hp<m.max*.53&&!m.enraged){
  m.enraged=true;m.side*=-1;m.cd=.36;s.sounds.push({type:'shift'})
  effect(s,'spark',m,2,.32,m.a,1.7)
 }
 if(m.dash>0){
  m.vx=sin(m.a)*13;m.vz=cos(m.a)*13;walk(m,d)
  if(m.enraged||m.commander){
   knockTrees(s,m,1.41)
   if(!m.lastFire||s.t-m.lastFire>.038){
    m.lastFire=s.t;effect(s,'ember',m,.18,2.75,m.a)
   }
  }
  if(dist(p,m)<=clearance(m,cos(a))+.054&&!m.struck&&cos(a-m.a)>0&&abs(sin(a-m.a))*r<1.04){
   m.dash=0;m.vx=m.vz=0;m.struck=true;m.swing=.32;effect(s,'arc',m,1.73,.26,m.a,-1);touch(s,m,18)}
  return
 }
 if(m.alarm>0){
  m.alarm=max(0,m.alarm-d)
  if(m.alarm>.24)m.a+=angle(a-m.a)*min(1,d*8)
  if(!m.alarm){
   if(elite){
    m.dash=.23;m.struck=false;m.cd=m.enraged?1.02:1.57;s.sounds.push({type:'rivalDash'})
   }else{
    fire(s,m,p,tank?12:7,tank?7.7:6.32,m.a)
    if(tank&&s.wave>=2)for(const sign of [-1,1])fire(s,m,p,9,7.3,m.a,sign*.24)
    m.cd=tank?2.38:2.89
   }
  }
  return
 }
 m.a+=angle(a-m.a)*min(1,d*6)
 if(!m.cd&&r<(elite?4.54:12.3)){
  m.alarm=m.warn=elite?(m.enraged?.585:.79):tank?.73:.48;m.vx=m.vz=0
  if(elite||tank)s.sounds.push({type:'windup'})
  return
 }
 let move=elite?(r>3.16?3.45:r<2.89?-2:0):tank?(r>6.4?1.62:r<4?-1:0):r>5.7?2.7:r<4.3?-1.45:0
 const drift=m.side*(elite?(r>5?.4:m.enraged?2.67:1.15):tank?.4:1.54)
 // Angle out of depth-aligned duels, and plant the feet during a close exchange.
 const sidestep=elite&&r<4.85?((abs(sin(a))<.68?-2.18*Math.sign(sin(2*a)||m.side):0)+drift*(p.cut?.19:.64)):drift
 m.vx=sin(a)*move+cos(a)*sidestep;m.vz=cos(a)*move-sin(a)*sidestep
 walk(m,d)
}
function counter(s,c){
 const {p}=s,m=c.m,u=c.age
 if(u<.51){
  const q=cap((u-.094)/.140),f=q*q*(3-2*q)
  vault(p,c,f)
  p.plant=cap((u-.186)*19)*cap((.607-u)*6)
  if(q===1&&!c.planted){
   c.planted=true
   const anchor=pose(p,s.t).feet[c.sign>0?1:0]
   s.imprints.push({...anchor,power:1.3,r:1.14})
   effect(s,'straw',anchor,.19,.58,p.a,.88)
   effect(s,'chaff',anchor,.1,.52,p.a,.76)
   s.sounds.push({type:'plant'})
  }
  if(q>.01&&q<1){
   p.rush=true
   if(!c.echoes.length||u-c.echoes.at(-1).born>.020){
    const q=pose(p,s.t)
    // Freeze the rig inputs, not a screen image. Subsequent movement cannot drag the ghosts.
    const body={...p,wash:null,cut:null}
    c.echoes.push({born:u,time:s.t,body,from:q.chest,eye:q.eye,feet:q.feet,jets:q.jets,tip:q.tip,shield:q.shield})
   }
   if(!c.last||dist(p,c.last)>.69){
    c.last={x:p.x,z:p.z}
    s.tracks.push({...c.last,power:1.20,r:1.84,dx:p.skateX,dz:p.skateZ})
   }
   knockTrees(s,p,1.78)
  }
 }
 if(u>=.317&&!c.quiet){s.sounds.push({type:'silence'});c.quiet=true}
 if(u>=.234)p.rush=false
 if(u>=.51)p.plant=cap((.609-u)*10)
 if(u>=.094&&!c.stepOff){
  c.stepOff=true
  s.sounds.push({type:'breakaway'})
 }
 if(u>=.248&&u<.931)p.reverse=cap((u-.248)/.282)*.395+.605*cap((u-.611)/.32)
 else p.reverse=0
 if(u>=.53&&!c.cut){
  p.lastSlash=-2;p.riposteUntil=s.t+1.17
  c.cut=true;p.swing=0;c.impact=dir(p,m)
  c.tx=p.x;c.tz=p.z
  c.tilt=(p.x-m.x)*(p.z-m.z)>0?1:-1
  const edge=pose(p,s.t)
  const tip=edge.tip,base=edge.blade
  const v=cap(((m.x-base.x)*(tip.x-base.x)+(m.z-base.z)*(tip.z-base.z))/(dist(tip,base)**2+.0001))
  const spot={x:mix(base.x,tip.x,v),z:mix(base.z,tip.z,v)}
  effect(s,'contact',spot,mix(base.y,tip.y,v),.22,c.impact,1.49)
  s.shake=.216;s.sounds.push({type:'cut'})
  hit(s,m,117,true)
  for(const q of s.mobs)if(q!==m&&dist(q,m)<3.2)hit(s,q,55,true)
 }
 if(u>=.614&&!c.recoil){
  c.recoil=true;m.impulse=.99;m.impactYaw=c.impact;m.flinch=.255;m.knock=.79;m.torque=c.sign
  s.shake=.219
  effect(s,'shock',m,1.94,.42,c.impact,1.32)
  effect(s,'chaff',m,.31,.623,c.impact,1.28)
  s.tracks.push({x:m.x,z:m.z,power:1.26,r:.85,wave:3.65})
 }
 if(u>=.7&&!c.torn){
  // Choose a diagonal whose normal best separates the two silhouettes.
  const dx=p.x-m.x,dz=(p.z-m.z)*.6
  const tilt=c.tilt|| (dx*dz>0?1:dx*dz<0?-1:c.sign)
  c.torn=true;effect(s,'rift',m,m.kind==='tank'?1.11:1.78,.393,tilt)
  s.sounds.push({type:'shatter'})
 }
 if(u>1.26){p.bracing=0;s.combo=null}
}
export function tick(s,input,dt){
 if(s.phase!=='play')return
 const p=s.p
 s.elapsed+=dt
 if(input.rail)s.railQueue=.7
 if(input.rockets)s.rocketQueue=.7
 if(s.strike&&(s.strike.age+=dt)>s.strike.life)s.strike=null
 if(s.stop>0){
  s.stop-=dt
  if(input.dash)s.pendingDash=true
  if(input.guard)s.pendingGuard=true
  if(s.strike){
   const b=s.strike,m=b.target
   // Armour recoils through the hit stop. The world and the contact point remain still.
   m.flinch=max(0,m.flinch-dt*(b.heavy?.49:.84))
   if(s.stop<=0&&b.breaking){b.breaking=false;explode(s,m)}
  }
  return
 }
 if(s.combo){
  const c=s.combo
  c.clock+=dt
  // The shield can be held under load. Releasing or issuing a new action
  // commits the counter immediately and cannot restart this optional interval.
  if(!input.guardHeld||input.dash||input.fire||input.rail||input.rockets)c.released=true
  c.pinned=!c.released&&c.age>=.075&&c.age<.092&&c.held<.5666
  if(c.pinned){
   if(!c.held)s.sounds.push({type:'resist'})
   c.held+=dt
  }
  else c.age+=dt
  if(c.age>=.092)c.released=true
  p.bracing=cap(c.age*16)*cap((.14-c.age)*22)
  p.pressure=p.bracing*(.2+cap(c.held*1.8)*.61+.178*sin(1.3+c.clock*11.8))
  counter(s,c)
 }
 const hold=s.combo&&s.combo.age<.61
 const d=dt*(hold?.13:s.combo&&s.combo.age<1.03?.57:1)
 s.t+=d;s.waveTime+=d;s.shake*=Math.exp(-dt*13)
 for(const b of s.bits)if(b.bounces<3){
  b.y+=b.vy*d;b.vy-=16*d;b.x+=b.vx*d;b.z+=b.vz*d;b.a+=d*6
  if(b.y<b.r*.5){b.y=b.r*.5;b.vy*=-.38;b.vx*=.64;b.vz*=.64;b.bounces++}
 }
 s.imprints=s.imprints.slice(-15).filter(q=>(q.power-=d*.625)>0)
 for(const track of s.tracks){
  track.age=(track.age||0)+d
  if(track.wave)track.r=mix(.83,track.wave,1-Math.exp(-track.age*13))
  track.power-=d*(track.wave?.64:track.power>1?.50:.392)
 }
 s.tracks=s.tracks.filter(q=>q.power>0).slice(-28)
 s.fx=s.fx.filter(q=>(q.age+=q.type==='rift'||q.type==='shield'?dt:d)<q.life)
 timers(p,d)
 if(p.y<.28&&!hold&&s.fx.some(a=>a.type==='ember'&&a.age>.44&&a.age<2.3&&dist(p,a)<.77)&&p.inv<=0&&!p.guard){
  touch(s,{x:p.x,z:p.z,hp:0},5)
 }
 if(hold){
  if(s.combo.age>.35||input.dash){
   s.pendingDash ||= input.dash
   s.pendingGuard ||= input.guard
  }
 }else{
  if(s.pendingDash||s.pendingGuard){
   input={...input,dash:input.dash||s.pendingDash,guard:input.guard||s.pendingGuard}
   s.pendingDash=s.pendingGuard=false
  }
  pilot(s,input,d)
  special(s,{aim:input.aim,rail:s.railQueue>0,rockets:s.rocketQueue>0},d)
  s.railQueue=s.rocketQueue=0
 }
 for(const m of s.mobs)if(m.hp>0){
  if(m.impulse>.003){
   const shove=m.impulse*min(1,14*d);m.x+=shove*sin(m.impactYaw);m.z+=shove*cos(m.impactYaw);clamp(m);m.impulse-=shove
  }
  timers(m,d);enemy(s,m,d)
  if(m.kind!=='drone'&&hypot(m.vx,m.vz)>.26&&(!m.printAt||s.t-m.printAt>(m.dash?.065:.24))){
   m.printAt=s.t;s.imprints.push({x:m.x,z:m.z,power:m.dash?1.19:.76,r:m.dash?1.92:1.56})
  }
  for(const q of s.mobs)if(q!==m&&q.hp>0&&dist(m,q)<1.76){
   const a=dir(q,m),f=(1.76-dist(m,q))*min(1,d*3)
   m.x+=sin(a)*f;m.z+=cos(a)*f
  }
 }
 space(s,true)
 rockets(s,d)
 const bolts=s.bolts;s.bolts=[]
 for(const b of bolts){
  b.age+=d
  if(b.good)b.y=cap(b.y+b.vy*d,.39,5)
  b.x+=sin(b.a)*d*b.speed;b.z+=cos(b.a)*d*b.speed;b.life-=d
  if(b.life<=0)continue
  if(b.good){
   const m=s.mobs.find(m=>m.hp>0&&dist(m,b)<(m.kind==='tank'?1.16:.88))
   if(m){hit(s,m,b.dmg);s.hits++;continue}
  }else if(dist(p,b)<.87&&p.y<.57){touch(s,b.owner,b.dmg,b);continue}
  s.bolts.push(b)
 }
 s.mobs=s.mobs.filter(m=>m.hp>0)
 if(!s.mobs.length&&s.phase==='play'){
  s.next+=d
  if(s.next>1.45){
   if(s.wave===2){s.phase='upgrade';s.bolts=[]}
   else if(s.wave===4){s.phase='won';s.sounds.push({type:'won'})}
   else{p.hp=min(p.max,p.hp+14);spawn(s)}
  }
 }
}
