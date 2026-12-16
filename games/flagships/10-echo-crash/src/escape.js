import {step} from './config.js'
import {direction} from './dynamics.js'
import {clip} from './tyres.js'

const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
// Measure along the actual car, not along the circuit. At the crossing
// the vehicle behind may be sideways or on a different branch entirely.
function blocker(m,r,sign){
 const p=m.b.position,a=direction(m.b),sn=Math.sin(a),cs=Math.cos(a)
 let near=null
 for(const o of r.cars){
   if(m===o)continue
   const q=o.b.position,dx=q.x-p.x,dz=q.z-p.z
   const y=sign*(dx*sn-dz*cs)
   if(y<.85||y>16.5||Math.abs(p.y-q.y)>2.8)continue
   const x=dx*cs+dz*sn,b=direction(o.b)-a
   const across=Math.abs(Math.sin(b)),along=Math.abs(Math.cos(b))
   const wide=o.flipped?o.spec.h:o.spec.w
   const width=.5*(m.spec.w+wide*along+o.spec.l*across)
   const gap=y-.5*(m.spec.l+o.spec.l*along+wide*across)
   const v=o.b.velocity
   const closing=-sign*(v.x*sn-v.z*cs)
   const creep=m.jamTime>1.45&&v.length()<1.25&&m.b.velocity.length()<1.9
   const limit=sign<0?(creep?.37:1.38)+clip(.43*closing,0,7.8):1.21
   if(gap>limit)continue
   const dt=clip(gap/Math.max(closing,2.5),0,.42)
   const next=x+(v.x*cs+v.z*sn)*dt
   if(x*next>0&&Math.min(Math.abs(x),Math.abs(next))>width+.21)continue
   if(!near||near.gap>gap)near={car:o,gap,x}
 }
 return near
}
export const blockedBehind=(m,r)=>!!blocker(m,r,-1)

function plan(m,r){
 const p=m.b.position,a=direction(m.b)
 const err=angle(r.path.near(m.s).a-a)
 const front=blocker(m,r,1)
 // Use the original branch as the exit, even when a shove has pushed
 // both axles across the opposite lane. Keep a flank free for the tail.
 let side=Math.sign(err||-m.offset||1)
 if(m.uTurn)side=m.uTurn
 else if(Math.abs(err)>.57)side=Math.sign(err)
 else if(Math.abs(m.offset)>r.road.halfWidth-3.65)side=-Math.sign(m.offset)
 else if(front&&Math.abs(err)<.75){
   side=Math.abs(front.x)>.27?-Math.sign(front.x):Math.sign(-m.offset||m.id%2-.5)
   if(m.tries%2)side=-side
   for(const o of r.cars){
     if(o===m||o===front.car)continue
     const dx=o.b.position.x-p.x,dz=o.b.position.z-p.z
     const across=(dx*Math.cos(a)+dz*Math.sin(a))*side
     if(across>.85&&across<3.6&&Math.abs(dx*Math.sin(a)-dz*Math.cos(a))<m.spec.l*.9){side=-side;break}
   }
 }
 const long=m.spec.l>6
 // Back straight out from under an overlapping panel before applying
 // counter-lock. Later attempts make a longer arc around the obstruction.
 m.reverseSteer=-side*(m.uTurn||Math.abs(err)>.48?1:.74)
 m.back=(r.brawl?1.38:1.04)+(long?.24:0)+.18*Math.min(2,m.tries)
 m.freeUntil=r.time+m.back+(r.brawl?.94:1.58)
 m.breakoutX=p.x;m.breakoutZ=p.z;m.breakoutAt=r.time
 m.breakoutLane=clip(m.offset+side*(front?3.8:2.9),-3.8,3.8)
 m.stuck=0;m.reverses++;m.tries++
}

// Recovery only requests the same pedals and steering as an ordinary
// driver. It never writes to position, velocity or the race progress.
export function escapeControl(m,r){
 if(m.flipped)return {ai:true,gas:0,brake:0,steer:0}
 if(m.back>0){
   if(blockedBehind(m,r)){
     m.back=m.stuck=0
     return {ai:true,brake:1,steer:0,gas:0}
   }
   const p=m.b.position,travel=Math.hypot(p.x-m.breakoutX,p.z-m.breakoutZ)
   if(travel<2.55+.42*Math.min(2,m.tries)){
     const scale=clip(Math.max(travel*1.45,(r.time-m.breakoutAt-.18)*3.6),.15,1)
     return {brake:1,steer:m.reverseSteer*scale,gas:0}
   }
   m.back=0;m.freeUntil=r.time+1.58
 }
 const breakout=m.freeUntil>r.time&&m.breakoutLane!=null
 const pinned=m.stuck>.31&&r.time>1.65
 if(!m.uTurn&&!breakout&&!pinned)return null
 const b=m.b,p=b.position,v=b.velocity,a=direction(b)
 const f=v.x*Math.sin(a)-v.z*Math.cos(a)
 if(m.uTurn){
   const aim=m.spec.l>6?4.15:4.75
   return {ai:true,steer:m.uTurn*(m.brawl&&Math.abs(m.offset)>r.road.halfWidth-2.6?clip(.18+Math.abs(f)*.33,.18,1):1),gas:clip((aim-f)*.56,0,1),brake:clip((f-aim-.38)*.38,0,1)}
 }
 const front=blocker(m,r,1)
 if(front&&front.gap<.7&&Math.abs(f)<1.9&&!(r.brawl&&m.jamTime>1.37)){
   // A car waiting at the back of a jam must unload the nose of the
   // car ahead. Leave the gap open until that car starts steering out.
   if(front.car.back>0||pinned&&front.car.b.velocity.length()<1.7&&Math.abs(angle(r.path.near(m.s).a-a))<.45)
     return {ai:true,gas:0,brake:.8,steer:0}
 }
 if(!breakout)return null
 const q=r.road.at(m.s+5.35,m.breakoutLane)
 const err=angle(Math.atan2(q.x-p.x,p.z-q.z)-a)
 const steer=clip(err*2.5+b.angularVelocity.y*.14-m.pull)
 return {ai:true,gas:clip((6.1-f)*.48,0,1),brake:0,steer}
}

export function rescue(m,r,player=false){
 if(m.flipped){
   if(!player&&m.flipTime>3.85&&m.b.velocity.length()<1.5&&m.b.angularVelocity.length()<.77)r.recover(m)
   return
 }
 const v=m.b.velocity.length()
 m.back=Math.max(0,m.back-step)
 const slow=v<1.94
 m.stuck=slow&&!m.back?m.stuck+step:0
 m.off=m.wrong?m.off+step:0
 if(m.wrong||m.uTurn){
   const error=angle(r.path.near(m.s).a-direction(m.b))
   if(r.brawl&&Math.abs(m.offset)>4.85&&Math.abs(error)>2.2)m.uTurn=Math.sign(m.offset)
   else if(Math.abs(error)<1.24)m.uTurn=0
   else if(Math.abs(error)>1.95&&!m.uTurn)m.uTurn=Math.sign(Math.abs(error)>2.71&&Math.abs(m.offset)>1?m.offset:error)
 }
 if(!m.jamTime||m.s>(m.jamMark??m.s)+3.8||!m.wrong&&v>5.9&&!m.back){
   m.jamMark=m.s;m.jamTime=0;m.tries=0
   if(v>5.9)m.freeUntil=0
 }
 if(slow||m.wrong||m.jamTime)m.jamTime+=step
 if(m.stuck>.52+.038*m.id&&r.time>1.65&&(m.freeUntil||0)<r.time){
   if(blockedBehind(m,r)){m.stuck=.39}
   else plan(m,r)
 }
 // Only the normal tow mechanism handles an overturned or truly immobile
 // car after several attempts, and only if it can find a safe opening.
 if(!player&&!m.back&&m.jamTime>11.5&&v<2.2&&(m.tries>=3||m.jamTime>15)){
   if(r.recover(m)){m.jamTime=m.tries=m.freeUntil=m.uTurn=0}
 }
}

