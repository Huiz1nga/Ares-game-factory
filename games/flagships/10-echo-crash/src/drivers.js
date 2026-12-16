import {direction} from './dynamics.js'
import {surface} from './course.js'
import {clip,ground,smooth} from './tyres.js'
import {blockedBehind,rescue,escapeControl} from './escape.js'
export {blockedBehind,rescue}
import {step} from './config.js'

const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
const cache=new WeakMap()
export function guidePath(road){
 if(cache.has(road))return cache.get(road)
 const n=640,ds=road.length/n
 const index=s=>Math.round(road.wrap(s)/ds)%n
 const samples=Array.from({length:n},(_,i)=>road.at(i*ds))
 const get=i=>samples[(i+n)%n]
 for(let i=0;i<n;i++){
   const p=get(i)
   p.bend=angle(get(i+7).a-get(i-7).a)/(14*ds)
   p.pace=clip(Math.sqrt(ground[surface(p.x,p.z)][0]*8.65/(.0016+Math.abs(p.bend))),7.7,31.5)
 }
 for(let i=n*2-1;i>=0;i--){
   const p=get(i)
   p.pace=Math.min(p.pace,Math.sqrt(get(i+1).pace**2+10.3*ds))
 }
 const path={ds,get,index,near:s=>get(index(s))}
 cache.set(road,path);return path
}
// Project onto the current branch, even while side by side at the crossing.
export function project(m,r){
 const {index,get,ds}=r.path,p=m.b.position,mid=index(m.s)
 let best=Infinity,next=m.s,offset=m.offset
 for(let i=mid-22;i<=mid+22;i++){
   const a=get(i),b=get(i+1),u=b.x-a.x,v=b.z-a.z
   const q=clip(((p.x-a.x)*u+(p.z-a.z)*v)/(u*u+v*v),0,1)
   const x=p.x-a.x-q*u,z=p.z-a.z-q*v,d=x*x+z*z
   if(d<best){best=d;next=(i+q)*ds;offset=(z*u-x*v)/ds}
 }
 const limit=step*(3.1*m.b.velocity.length()+.6)
 if(best<99)m.s+=clip(r.road.signed(next-m.s),-limit,limit)
 m.offset=offset
 m.wrong=best>101||Math.abs(angle(get(index(m.s)).a-direction(m.b)))>1.82
}
// Commitment, preferred entry offset, pace and passing side. Re-evaluate
// every 100 ms on staggered ticks. The wheel controller still runs at 120 Hz.
const styles=[
 [.53, .25,1.05,1],[.72,-.94,1.035,-1],[.25,1.38,1.004,1],[.93,-.65,1.072,-1],
 [.8,1.26,1.041,1],[.37,-1.7,1.019,1],[.63,.6,1.05,-1],[.49,-.91,1.035,1]]
const sq=x=>x*x
function decide(m,r,f){
 const {path,road,soil}=r,{spec,b,id,s,offset}=m
 const [bold,base,pace,side]=styles[id],p=b.position,v=b.velocity
 const near=path.near
 const bend=near(s+8).bend,entry=near(s+21).bend
 const opening=r.time<2.1&&!r.rush
 const ends=road.halfWidth-1.56-spec.w*.5
 const inTurn=clip(bend*19),setup=clip(entry*16)
 const apex=inTurn*2.47-setup*1.38
 let preferred=opening?m.line:apex+base*.64+Math.sin(s*.046+id*4.8)*.33
 // On an assisted heavy vehicle keep the line closer to the player's
 // approach. A rival truck uses more of the road to open the turn.
 if(spec.kg>3500&&!r.dock&&!r.rush)preferred=id?preferred*.68-setup*.94:preferred*.88-setup*.33
 const current=near(s)
 const style=spec.pace*pace*(1-.074*m.engine)
 const braking=spec.kg>4000?4.2:spec.h>1.6?2.4:.8
 let cruise=Math.min(current.pace,near(s+braking).pace+.15)*style
 // Commit to a line before the lip. Wheel steering cannot redirect a
 // ballistic flight. Heavy rigs need more space to pitch back onto the road.
 const phase=road.wrap(s)
 const approach=phase%(road.length*.5)
 const jump=!r.rush&&!road.dock&&approach>10&&approach<51
 if(jump){
    const launch=spec.kg>4000?(phase<road.length*.5?11.8:10.8):spec.h>2?14.5:16.3
    cruise=Math.min(cruise,Math.sqrt(launch*launch+Math.max(0,28-approach)*8.5))
    // Lock in a take-off corridor. A pass can start on approach, but
    // avoid requesting another lane in the air or before the axles settle.
    if(approach<15||m.launchHalf!==Math.floor(s/(road.length*.5))){
      m.launchHalf=Math.floor(s/(road.length*.5))
      m.launchLine=clip(offset,-3.05,3.05)
    }
    preferred=m.launchLine
 }
 const attack=!r.rush||r.time>3.2
 // The uncoupled tractor carries more speed through the freight loop.
 // Keep the smaller margin on the basin crests.
 if(attack&&spec.kg>4000)cruise*=r.dock?1.114:1.064
 // Three-wide freight starts require more room for light, fast cars
 // on turn-in. These pace targets stay fixed irrespective of race position.
 if(r.rolling)cruise*=[.952,.978,1,1.079][m.type]
 const tight=attack?clip(Math.abs(bend)*14,0,1):0
 if(tight)cruise*=1-tight*(spec.kg>3500?.079:.036)
 const rivals=[]
 let cross=false
 for(const other of r.cars){
   if(other===m)continue
   const q=other.b.position,w=other.b.velocity
   const u=q.x-p.x,z=q.z-p.z
   if(u*u+z*z>1100)continue
   let ds=road.signed(other.s-s)
   const gap=(spec.l+other.spec.l)*.5,room=(spec.w+other.spec.w)*.5
   // A spun or stopped vehicle can straddle both roads. Reproject the
   // actual footprint onto our approach instead of trusting its lap index.
   if((other.flipped||other.wrong||other.stuck>.35||other.back>.1)&&w.length()<4.5){
     let best=Infinity,obs
     for(let step=0;step<=26;step++){
        const sample=near(s+step),dx=q.x-sample.x,dz=q.z-sample.z,d=dx*dx+dz*dz
        if(d>=best)continue
        best=d
        const angle=sample.a
        const transverse=Math.abs(Math.sin(direction(other.b)-angle))
        const size=other.flipped?other.spec.h:other.spec.w
        obs={ds:step,offset:dx*Math.cos(angle)+dz*Math.sin(angle),radius:(spec.w+size+transverse*(other.spec.l-size))*.5}
     }
     if(best<90&&obs.ds>.5){
       rivals.push({other:obs,ds:obs.ds,gap,room:obs.radius,forward:0,across:0,obstacle:true})
       continue
     }
   }
   if(Math.abs(ds)>45){
     // Time of closest approach on the other branch. Do not brake on
     // account of an opponent that will already have cleared the junction.
     const dx=w.x-v.x,dz=w.z-v.z,t=-(u*dx+z*dz)/(.01+dx*dx+dz*dz)
     if(t>.21&&t<1.76&&sq(u+dx*t)+sq(z+dz*t)<sq(gap+.6)&&!r.rush&&bold<.67){
       cross=true;cruise=Math.min(cruise,Math.max(6,f*(.56+.36*bold)))
     }
     continue
   }
   if(ds< -gap-4.2||ds>29||Math.abs(other.offset)>10)continue
   // The inside of a curve is shorter than its surveyed centreline.
   // A truck's nose and a yawed tail both sweep through the adjacent lane.
   if(attack)ds*=clip(1-near(s+ds*.5).bend*(offset+other.offset)*.5,.61,1.43)
   const qAngle=near(other.s).a
   const forward=w.x*Math.sin(qAngle)-w.z*Math.cos(qAngle)
   // A long vehicle cannot move sideways within one car length. Its brake
   // reserve depends on closing speed and whether the path still overlaps.
   if(!r.rush&&!r.dock&&ds>1&&spec.kg>3500&&Math.abs(other.offset-offset)<room+.36){
     const roomToStop=Math.max(0,ds-gap-(id?1.64:1.1))
     cruise=Math.min(cruise,Math.max(2.8,forward+Math.sqrt((id?6.8:7.8)*roomToStop)))
   }
   // A blunt van or a long bonnet can pick up the car ahead as the
   // latter lands nose down. Set the gap before leaving the ground.
   if(jump&&spec.h>2&&other.spec.h<1.55&&ds>1&&Math.abs(other.offset-offset)<room+.42){
     const margin=Math.max(0,ds-gap-2.4)
     cruise=Math.min(cruise,Math.max(2.4,forward+Math.min(.57*margin,Math.sqrt(5.4*margin))))
   }
   const across=clip(w.x*Math.cos(qAngle)+w.z*Math.sin(qAngle),-3,3)
   const sweep=attack?Math.abs(Math.sin(direction(other.b)-qAngle))*other.spec.l*.38:0
   const bias=attack?clip((other.want-other.offset)*.24,-.56,.56):0
   rivals.push({other,ds,gap,room:room+sweep,forward,across,bias})
 }
 // Commit to a side once alongside. Score the swept space of the car,
 // projected closing speed, braking reserve and the depth of the ruts.
 const limit=road.wrap(s)
 const kicker=!road.dock&&limit>10&&limit<37
 const chosen=m.route??m.line
 const options=[preferred,chosen,-4.2,-3.16,-2.28,-1.22,0,1.22,2.28,3.16,4.2]
 let cost=Infinity,lane=chosen,aim=cruise,action=cross?'yield':'line'
 for(const value of options){
   const bound=Math.min(ends,jump?3.05:spec.kg>4000?3.38:4.33)
   const x=clip(value,kicker?-3.6:-bound,bound)
   const hold=r.time<(m.until||0)
   let score=.16*sq(x-preferred)+.113*sq(x-offset)+(hold?.34:.094)*sq(x-chosen)+.037*sq(x-1.4*side)
   let speed=cruise,move=cross?'yield':'line'
   const q=road.at(s+Math.max(4,f*.57),x)
   const rut=soil.depth(q.x,q.z)
   score+=rut*(14-10*bold)
   if(opening)score+=.59*sq(x-m.line)
   if(jump)score+=.93*sq(x-preferred)+.21*sq(x-chosen)
   if(tight){
     const inside=x*Math.sign(bend)
     score+=tight*(.32*sq(Math.max(0,inside-1.85))+.47*sq(Math.max(0,-inside-2.15)))
     // Avoid a last-second dive from one side of a pack to the other.
     score+=tight*.18*sq(x-offset)
     speed*=1-tight*.031*Math.max(0,inside-1.3)
   }
   for(const {other,ds,gap,room,forward,across,obstacle,bias=0} of rivals){
     const delta=other.offset-offset
     const rel=f-forward
     const ahead=Math.max(0,ds-gap)
     const t=clip(ahead/Math.max(3,rel),0,1.22)
     const l=other.offset+across*t*.53+bias*t
     const clearance=Math.abs(x-l)-room
     if(obstacle&&ds>0){
       const blocks=clip((27-ds)/13,0,1)
       score+=blocks*clip(.88-clearance,0,2.5)*38
       if(clearance>.25)move='pass'
       if(attack&&Math.abs(delta)<room+.35&&ds<gap+3.8){
         const exit=Math.max(0,ds-gap-.38)
         speed=Math.min(speed,.84+exit*.82)
       }
       if(Math.abs(delta)<room+.34&&ds<15)speed=Math.min(speed,Math.max(2.1,ds*.59))
       continue
     }
     // Check the path into the chosen slot, not just its endpoint.
     // Side overlap holds priority; avoid squeezing a rival into a barrier.
     if(attack&&ds<gap+3.2&&ds> -gap-1.9&&Math.abs(delta)>room-.27){
       const margin=Math.sign(delta)*(l-x)-room
       const squeeze=Math.max(0,.46+.23*tight-.23*bold-margin)
       score+=clip(1-(Math.abs(ds)-gap)/3.2,0,1)*Math.min(20,squeeze*10)
     }
     if(attack&&ds>1.32&&Math.abs(delta)<room+.15&&ahead<13){
       const slide=Math.abs(x-offset)>.85&&clearance>.13
       const safe=slide?.15:.97+.69*tight
       const braking=Math.max(0,forward)+Math.sqrt(8.7*Math.max(0,ahead-safe))
       const bumper=slide?1.96+.77*bold:.16+.43*bold
       speed=Math.min(speed,Math.max(.94,braking+bumper))
     }
     if(ds<gap*.97&&ds> -gap){
       const cuts=delta*(x-other.offset)>0
       if(cuts||clearance<.27)score+=cuts?56:5+9*Math.max(0,-clearance)
       if(Math.abs(delta)<room+.45&&ds>1.1&&Math.abs(x-offset)<.65)score+=2
       continue
     }
     if(ds<0)continue
     const closing=clip((rel+1.7)*.19,0,1)
     const soon=clip(1-ahead/(7+f*.69),0,1)
     if(soon<.001)continue
     const conflict=clip(.93-clearance,0,1)
     score+=conflict*soon*(6+13*closing)*(1-.31*bold)
     if(attack&&Math.abs(delta)>room-.12&&delta*(x-other.offset)>0){
       const available=clip(ahead/Math.max(2.1,rel),0,1.4)
       score+=soon*14*clip(1.2-available,0,1)
     }
     if(clearance<.38&&soon>.18){
       const safe=Math.max(0,forward)+Math.sqrt(2*3.1*Math.max(0,ahead-.7))+.86*bold
       speed=Math.min(speed,Math.max(3.3,safe))
       if(speed<cruise)move='follow'
     }
     if(clearance>=.08&&closing>.17&&soon>.17)move='pass'
     // A slower car blocks our current path. Leave time to pull out.
     if(Math.abs(delta)<room+.18&&ahead<4.6&&rel>2.3&&clearance>.12){
       speed=Math.min(speed,Math.max(4,forward+2.4+ahead*.7+1.4*bold))
     }
   }
   if(score<cost){cost=score;lane=x;aim=speed;action=move}
 }
 if(attack){
   // Let a car pushed sideways settle before trying to rejoin the pack.
   const shock=m.shock||0
   if(jump&&approach>22&&f>5&&!m.wrong){
     const room=spec.kg>4000?.34:.69
     lane=clip(lane,preferred-room,preferred+room)
   }
   if(shock>.24)lane+=clip(offset-lane,-3,3)*shock*.64
   if(action==='pass'&&m.action!=='pass')m.until=r.time+.85+.39*bold
 }else if(action==='pass'&&Math.abs(lane-chosen)>1.21)m.until=r.time+.8
 // A long bonnet sweeps out on a tightening bend. At the basin’s exposed outer
 // edge, check nose clearance before the tractor runs out of steering room.
 // Use the signed tangent in body space; distance on the bends is not the
 // same as lateral separation between the wall and the axle.
 // Leave enough room to steer out when two close followers deny reverse.
 if(!road.dock&&attack&&spec.l>6&&Math.abs(offset)>2.1&&Math.abs(bend)>.072&&bend*offset<0&&f>8.5&&rivals.filter(o=>o.ds<0&&o.ds>-15).length>=2){
   const reach=spec.l*.5+Math.min(6.5,.55*f)
   const outside=Math.sign(offset)
   const nose=offset+Math.sin(direction(b)-current.a)*reach-.5*bend*reach*reach
   const gap=road.halfWidth-outside*nose-spec.w/2
   if(gap<2.42){
     lane=0
     aim=Math.min(aim,clip(6.9+gap*.9,5.05,8.66))
   }
 }
 if(action!==m.action)m.decisions[action]=(m.decisions[action]||0)+1
 m.route=lane;m.aim=aim;m.action=action
}
export function steerCar(m,r){
 const escape=escapeControl(m,r)
 if(escape)return escape
 const b=m.b,p=b.position,v=b.velocity,a=direction(b),spec=m.spec
 const f=v.x*Math.sin(a)-v.z*Math.cos(a)
 if(m.route==null||(r.tick+5*m.id)%12===0)(r.brawl?attackLine:decide)(m,r,Math.max(f,0))
 m.want=smooth(m.want,m.route,r.brawl?(m.strike?6.2:4.3):2.71)
 const lead=r.brawl?clip(4.7+.32*f+(spec.wb-2.85)*.74,5.35,15):clip(4.85+Math.max(0,f)*.35+(spec.wb-2.86)*.77,5.5,14.1)
 const q=r.road.at(m.s+lead,m.want)
 const dx=q.x-p.x,dz=q.z-p.z,err=angle(Math.atan2(dx,-dz)-a)
 const angleReq=Math.atan2(2*spec.wb*Math.sin(err),Math.max(1.7,Math.hypot(dx,dz)))
 const sideSpeed=v.x*Math.cos(a)+v.z*Math.sin(a)
 const command=angleReq*1.16+.116*err+.049*b.angularVelocity.y-.012*sideSpeed-m.pull
 const live=!r.rush||r.time>3.2
 const shock=live?m.shock||0:0
 const unstable=live?clip((Math.abs(b.angularVelocity.y)-.83)*.7+(Math.abs(sideSpeed)-2.4)*.106,0,1):0
 const catchSlip=clip((m.shockSide||0)*.024,-.137,.137)*shock
 const correction=clip(b.angularVelocity.y*.154+sideSpeed*.026+catchSlip,-.41,.41)*Math.max(shock,unstable)
 const steer=clip((command+correction)*(1+.00262*f*f)/spec.turn)
 let aim=m.aim
 if(Math.abs(err)>.85)aim=Math.min(aim,6.25)
 if(Math.abs(m.offset)>r.road.halfWidth-2.4)aim=Math.min(aim,7.75)
 if(live&&m.freeUntil>r.time&&!m.back&&f<1)aim=Math.max(aim,3.5)
 if(r.brawl&&m.aim>12&&Math.abs(err)>.47)aim=Math.min(aim,13)
 const lift=Math.max(unstable*.76,shock*.89)
 return {ai:true,steer,gas:clip((aim-f)*.5,0,1)*(1-lift),brake:clip((f-aim-.09)*.38,0,1)*(1-.6*unstable)}
}

// Race for a piece of road, not a particular car. A line challenge needs
// forward overlap, room for the outside driver and a visible exit. Cars
// cannot aim attacks at the player through walls, or change velocity directly.
function attackLine(m,r,speed){
 const {id,spec,b,s,offset}=m,{near}=r.path
 const [bold,base,pace,preferredSide]=styles[id]
 const p=b.position,phase=r.road.wrap(s)%(r.road.length*.5)
 const launch=phase<25&&phase>11
 const bend=clip(near(s+8).bend*28,0,1),onset=clip((near(s+20).bend-near(s+5).bend)*28,0,1)
 const duress=m.hubs.reduce((v,n)=>v+Math.max(n-.4,0),0)
 const profile=pace*[1.01,1,.961,.988][m.type]*(1-.078*m.engine-.085*duress)
 const corner=[18.2,17.75,17.1,17.8][m.type]*profile
 const toBend=Math.max(0,41-phase)
 let desired=Math.min(31.4,Math.sqrt(corner*corner+2*(6.2+1.9*bold)*toBend))
 // Space to set up a late apex, then release the steering on exit.
 let line=clip(2.88*bend-1.4*onset+.89*base+.42*Math.sin(s*.07+id*1.38),-3.25,4.05)
 let nearest=1e6,victim=null,obstruction=null
 const others=[]
 for(const o of r.cars){
   if(o===m)continue
   const ds=r.road.signed(o.s-s)
   if(ds< -13||ds>39)continue
   const a=near(o.s).a,u=o.b.velocity
   const lateral=clip(u.x*Math.cos(a)+u.z*Math.sin(a),-5,5)
   const forward=u.x*Math.sin(a)-u.z*Math.cos(a)
   const yaw=Math.abs(Math.sin(direction(o.b)-a))
   const span=(spec.w+o.spec.w+yaw*(o.spec.l-o.spec.w))*.5
   const len=(spec.l+o.spec.l)*.5
   const gap=ds*(1-.5*near(s+ds*.5).bend*(offset+o.offset))
   const delta=o.offset-offset,clear=Math.abs(delta)-span
   const blocked=o.retired||o.flipped||o.wrong||forward<4||o.back>0
   const item={o,gap,delta,clear,forward,lateral,span,len,blocked}
   others.push(item)
   if(blocked){
     if(gap>0&&gap<28&&clear<2.4&&(!obstruction||gap<obstruction.gap))obstruction=item
     continue
   }
   const score=Math.abs(gap-2.4)+Math.abs(delta)*.48
   if(gap> -2.6&&gap<14&&Math.abs(delta)<6.2&&score<nearest){victim=item;nearest=score}
 }
 const ready=m.up>.7&&m.shock<.37&&speed>8&&r.time>.36&&!m.wrong
 let action='line'
 if(obstruction){
   const {o,gap,span,len,clear}=obstruction
   const open=[1,-1].map(side=>{
     const x=clip(o.offset+side*(span+1.4),-5.45,5.45)
     let score=1.1*Math.abs(x-offset)+12*Math.max(0,span+.42-Math.abs(x-o.offset))
     for(const k of others)if(k.o!==o&&k.gap> -5&&k.gap<gap+7)score+=10*Math.max(0,k.span+.38-Math.abs(x-k.o.offset))
     return {score,x}
   }).sort((a,b)=>a.score-b.score)
   line=open[0].x
   if(clear<.35)desired=Math.min(desired,Math.max(2.3,Math.sqrt(15.6*Math.max(0,gap-len-1))))
   m.strike=null;action='avoid'
 }else if(ready){
   if(m.strike){
     const k=others.find(v=>v.o.id===m.strike.id)
     if(!k||k.blocked||r.time>m.strike.end||k.gap>5||k.gap< -3.6||Math.abs(offset)>4.65){
       m.strike=null;m.rest=r.time+.94+.6*(1-bold)
     }
   }
   if(!m.strike&&victim){
     const {o,gap,span,delta,forward,clear}=victim
     const closing=speed-forward
     const aligned=gap> -1.8&&gap<4.1&&Math.abs(delta)>.67*span&&Math.abs(delta)<4.8
     // Aggressive drivers close the door and lean on a rival. The
     // cooler drivers aim outside a slower car, holding their side until clear.
     if(aligned&&bold>.43&&r.time>(m.rest||0)&&Math.abs(offset)<4.65&&Math.abs(o.offset)<4.1&&closing> -3.6){
       m.strike={id:o.id,side:Math.sign(delta),end:r.time+.48+.42*bold}
     }else if(gap>1.5&&clear<1.32){
       let side=Math.abs(delta)>.63?-Math.sign(delta):preferredSide
       if(Math.abs(o.offset+side*(span+.5))>4.85||others.some(k=>k.o!==o&&Math.abs(k.gap)<5.75&&side*k.delta>0&&Math.abs(k.delta)<3.65))side=-side
       const challenge=bold>.64&&gap<9&&closing>1.85
       line=o.offset+side*(span+(challenge?-.57:.53))
       action=challenge?'dive':'pass'
       if(clear<.21&&gap<8&&closing>5&&!challenge)desired=Math.min(desired,forward+2.9)
     }else if(gap<1.5&&Math.abs(delta)<3.25){
       line=o.offset-Math.sign(delta||1)*(span+.26);action='defend'
     }
   }
   if(m.strike){
     const k=others.find(v=>v.o.id===m.strike.id)
     line=k.o.offset+k.lateral*.2-m.strike.side*(.64-.77*bold)
     desired+=1.36;action='lean'
   }
 }else m.strike=null
 if(Math.abs(offset)>5.1&&!m.wrong){
   line=clip(line,-2.35,2.35)
   desired=Math.min(desired,Math.max(9.5,corner-2))
 }
 if(m.air>.04)line=m.want
 if(launch&&spec.h>2&&action==='line')line=clip(line,-2.7,2.7)
 m.aim=desired
 m.route=clip(line,-5.18,5.18)
 if(action!==m.action)m.decisions[action]=(m.decisions[action]||0)+1
 m.action=action
}

