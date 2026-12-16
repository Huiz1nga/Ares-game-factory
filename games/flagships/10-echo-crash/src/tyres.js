import {Vec3 as V} from 'cannon-es'
import {step as dt} from './config.js'
import {surface} from './course.js'
import {locked} from './hubs.js'

export const clip=(x,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,x))
export const smooth=(a,b,k)=>a+(b-a)*(1-Math.exp(-k*dt))
// Peak grip, sliding grip, rolling loss, fluid drag, short-wave road texture.
export const ground=[[1.13,.94,.022,.00015,.004],[.85,.655,.063,.00245,.012],[.73,.52,.043,.0054,.004],[.978,.76,.034,.00092,.014]]
const right=new V(1,0,0),up=new V(0,1,0),forward=new V(0,0,-1)

function gradient(soil,x,z){
  const h=.165
  return new V(soil.height(x-h,z)-soil.height(x+h,z),2*h,soil.height(x,z-h)-soil.height(x,z+h)).unit()
}


export function drive(m,input,soil,t,contact=surface){
  const b=m.b,v=b.velocity,q=b.quaternion,spec=m.spec,centres=spec.hubs,count=centres.length
  const nose=q.vmult(forward),roof=q.vmult(up),side=q.vmult(right)
  const speed=nose.dot(v),abs=Math.abs(speed),mass=b.mass,rear=m.setup===1
  const d=spec.drive,boost=m.brawl
  const counter=(input.steer||0)*b.angularVelocity.y>.16
  const stop=spec.turn/(1+(counter?.00165:.0025)*abs*abs)
  m.lock=smooth(m.lock,clip(input.steer||0)*stop,d.rack*(counter?1.36:input.steer?1:1.52))
  m.steer=m.lock/spec.turn
  const gas=clip(+input.gas||0,0,1),brake=clip(+input.brake||0,0,1)
  const reversing=brake&&speed<.74&&!input.ai
  m.pedal=smooth(m.pedal,brake?0:gas,gas>m.pedal?d.pedal:24)
  m.pressure=smooth(m.pressure,brake&&!reversing?brake:0,brake?d.pedal*1.55:32)
  m.braking=!!(m.pressure>.09||input.drift)
  // Use road speed at the driven wheels for shift points. Excess slip revs
  // the engine, but does not trigger an upshift while the wheels are airborne.
  const wheelRPM=abs*30/(Math.PI*centres[0][2])*(rear?.895:1)
  const ratios=d.ratios
  m.shift=Math.max(0,m.shift-dt)
  if(!m.shift&&m.contact){
    const rpm=wheelRPM*ratios[m.gear-1]
    if(rpm>d.shiftAt&&m.gear<ratios.length){m.gear++;m.shift=d.delay}
    else if(rpm<d.shiftAt*.479&&m.gear>1){m.gear--;m.shift=d.delay*.72}
  }
  const ratio=ratios[m.gear-1]*(rear?.895:1)
  const rpm=Math.max(d.idle,wheelRPM*ratios[m.gear-1])
  const curve=1-.225*Math.min(1.6,((rpm-d.peak)/(d.limit-d.peak))**2)
  const clutch=m.shift?1-.82*Math.sin(Math.PI*m.shift/d.delay):1
  const shaft=d.torque*curve*clutch*(m.power/spec.power)*(1-.46*m.engine)*(boost?1.61:1)
  const accel=m.pedal*shaft*ratio*.91/(mass*centres[0][2])*clip((d.limit-rpm)/340,0,1)
  m.reverse=speed<-.76||!!reversing
  const braking=(brake||m.pressure>.035)&&!reversing
  const demand=reversing?(speed> -8.8?(boost?-7.8:-5.1):0):braking?
     -m.pressure*clip(speed*5,input.ai&&speed<-.16?-8:0,d.stop*spec.brakes*(boost?1.15:1)):accel
  let spin=0,slip=0,mud=0,water=0,dirt=0,hits=0,bed=0
  const stiffness=mass/1425*(4/count)*spec.stiff
  m.up=roof.y
  // Each anti-roll bar exchanges equal and opposite support between the
  // two sides of its own axle. It cannot create lift when both wheels unload.
  for(let i=0;i<count;i+=2){
    const torsion=m.hubs[i]>=1||m.hubs[i+1]>=1?0:(m.susp[i]-m.susp[i+1])*d.rollBar*stiffness
    m.axleRoll[i]=torsion;m.axleRoll[i+1]=-torsion
  }
  for(let i=0;i<count;i++){
    const [x,z,radius]=centres[i],front=i<2,wear=m.wear[i<4?i:i-2]
    const share=front?spec.front/2:(1-spec.front)/(count-2),staticLoad=mass*9.81*share
    const axle=q.vmult(new V(x,-spec.cg,z)),wp=axle.vadd(b.position)
    const id=contact(wp.x,wp.z),g=ground[id],depth=soil.depth(wp.x,wp.z)
    const texture=g[4]*(.56*Math.sin(1.48*wp.z+2.8*wp.x)+.44*Math.sin(5.45*wp.z-3.1*wp.x))
    const sink=soil.height(wp.x,wp.z)+texture-wp.y
    const hub=m.hubs[i],seized=hub>=locked
    if(hub>=1){
      // No spring, brake torque, tread contact or power at a torn corner.
      // The exposed disc can still scrape once the chassis drops onto it.
      m.susp[i]=-.05;m.omega[i]=m.tyreSlip[i]=0
      const clearance=radius*.55-.05
      if(roof.y>.35&&sink>clearance){
        const n=gradient(soil,wp.x,wp.z),spot=axle.vadd(roof.scale(clearance))
        const vv=b.angularVelocity.cross(spot).vadd(v)
        const approach=vv.dot(n)
        const force=clip(((sink-clearance)*125000-approach*6500)*stiffness,0,staticLoad*4.8)
        const scrape=vv.vsub(n.scale(approach)),speed=scrape.length()
        b.applyForce(n.scale(force).vsub(scrape.scale(.41*force/Math.max(.81,speed))),spot)
        slip=Math.max(slip,clip(speed/10,0,1))
      }
      continue
    }
    const compression=clip(sink/Math.max(.55,roof.y),-.147,.158)
    m.susp[i]=roof.y<.23?-.082:compression
    const skid=seized||!front&&input.drift
    if(seized)m.omega[i]=0
    if(sink<-.146||roof.y<.23){
      m.tyreSlip[i]=0;m.omega[i]=skid?0:smooth(m.omega[i],gas*d.limit*.10472/ratio,gas?3:.53)
      m.rotation[i]+=m.omega[i]*dt
      continue
    }
    const n=gradient(soil,wp.x,wp.z)
    const spot=axle.vadd(roof.scale(compression))
    const vv=b.angularVelocity.cross(spot).vadd(v)
    const jounce=-vv.dot(n)
    const elastic=staticLoad+stiffness*(compression*(32200-5250*wear)+Math.max(0,sink-.123)*134000)
    const weight=clip(elastic+m.axleRoll[i]+(jounce>0?3310*d.bump:3790*d.rebound)*jounce*stiffness,0,staticLoad*7.85)*clip((roof.y-.23)*2.3,0,1)
    if(weight<8){m.rotation[i]+=m.omega[i]*dt;continue}
    hits++
    // Ackermann steering and local toe change at a bent suspension mount.
    const tangent=Math.tan(m.lock)
    const angle=m.toe[i]=(front?Math.atan(tangent/(1-x*tangent/spec.wb))+m.pull:0)
      +Math.sign(x)*wear*(front?.071:.048)
    const heading=nose.scale(Math.cos(angle)).vadd(side.scale(Math.sin(angle)))
    const rightT=heading.cross(n).unit(),dir=n.cross(rightT)
    const long=vv.dot(dir),lateral=vv.dot(rightT)
    const drift=m.tyreSlip[i]=smooth(m.tyreSlip[i],Math.atan2(lateral,Math.max(3.6,Math.abs(long))),
      Math.max(27,Math.abs(long)/d.trail))
    const peak=(g[1]+(g[0]-g[1])*Math.exp(-5.8*drift*drift))*(1-.31*wear)*(1-.86*depth)
    const limit=weight*peak*spec.grip*clip(1-.062*(weight/staticLoad-1),.79,1.06)*(boost?1.26:1)
    const bias=braking?d.bias:rear?0:d.split
    const split=front?bias*.5:(1-bias)/(count-2)
    let tx=demand*mass*split
    let ty=-limit*Math.tanh(d.corner[front?0:1]*drift)*(skid?.126:1)
    // Seized bearings resist motion in either direction, even on throttle.
    // With small slips the force ramps down, allowing a slow pull-away.
    if(seized)tx=-clip(long*.87)*limit*.64
    else if(skid)tx=-clip(long*1.6)*limit
    else tx*=1-(rear&&!front?.225:.75)*Math.abs(ty)/limit
    const util=Math.max(1,Math.hypot(tx,ty)/limit)
    const spinout=clip(util-1,0,2)*Math.sign(demand)
    tx/=util;ty/=util
    tx-=clip(long*2)*weight*(g[2]+(g[3]+.00272)*long*long/9.81+.079*wear+depth*.445+(!brake&&!gas?d.coast*.102:0))
    b.applyForce(n.scale(weight).vadd(dir.scale(tx)).vadd(rightT.scale(ty)),spot)
    m.omega[i]=skid?0:smooth(m.omega[i],long/radius+spinout*13,33)
    m.rotation[i]+=m.omega[i]*dt
    const loss=Math.max(Math.abs(drift),Math.abs(spinout)*.32,skid?.92:0)
    soil.press(wp.x,wp.z,weight,loss,Math.hypot(long,lateral)*dt,t)
    slip=Math.max(slip,loss);bed=Math.max(bed,depth)
    spin+=long;mud+=id===1?1/count:0;water+=id===2?1/count:0;dirt+=id===3?1/count:0
  }
  m.contact=hits;m.rut=bed
  m.air=hits||roof.y<.23?0:m.air+dt
  m.rpm=smooth(m.rpm,clip(rpm+m.pedal*d.limit*(.045+slip*.17+(hits===0?.31:0)),d.idle,d.limit),d.pedal+3)
  m.spin+=dt*spin/(count*centres[0][2])
  m.slip=slip;m.skid=abs>4.2&&slip>.23
  m.surface=contact(b.position.x,b.position.z)
  m.mud=clip(m.mud+dt*(abs*.013*(mud+.25*dirt+.03)-.186*water),0,1)
  m.spray=hits?clip(abs*.069,0,1)*(water+.7*mud+.18*dirt+.12*slip):0
  // No corrective roll torque in flight. Only air resistance and gravity remain.
  if(!hits)b.applyForce(v.scale(-mass*.009))
}
