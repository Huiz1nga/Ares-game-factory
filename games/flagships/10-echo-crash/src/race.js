import {Soil} from './soil.js'
import {Dynamics,place,direction} from './dynamics.js'
import {step as dt} from './config.js'
import {hitHub} from './hubs.js'
import {basin,freight,oval} from './course.js'
import {clip,drive} from './tyres.js'
import {project,steerCar,guidePath,rescue} from './drivers.js'
import {garage,lineup} from './garage.js'
// Permanent loss includes accumulated panel crush, actual detached panels,
// suspension bind and engine damage. Recovery cannot increase this value.
function condition(m){
 const panel=Number(!!(m.loss&1))+Number(!!(m.loss&2))+Number(!!(m.loss&4))+Number(!!(m.loss&8))
 let running=0
 for(const h of m.hubs)running+=h*.072+(h>=1?.144:h>=.65?.062:0)
 const bent=(m.frame.front+m.frame.rear)*.205+.142*m.frame.roof
 const loss=.515*(1-Math.exp(-m.stress*.86))+m.engine*.185+running+bent+.035*panel
 m.health=Math.min(m.health,clip(1-loss,.01,1))
}
export const laps=3
export class Race{
  constructor(cfg={},rush=false,model=0,dock=false,rolling=false){
    this.brawl=dock===2
    const road=this.road=this.brawl?oval:dock?freight:basin,{at,length}=road
    this.path=guidePath(road)
    this.model=model;this.dock=dock
    if(dock)rush=false
    this.race=true;this.cfg=cfg;this.tick=this.t=this.time=this.speed=this.steer=this.score=this.count=0
    this.tape=[];this.hits=[];this.cars=[];this.touch=new Map()
    this.rush=rush
    // Stagger the freight rolling grid across the timing line. The player
    // starts at s=0 and drives three full laps, with cars on both flanks.
    this.rolling=this.brawl||!!(rolling&&dock)
    this.cluster=[];this.chain=0;this.maxChain=0;this.sideHits=0;this.bestSpeed=0;this.highlights=[]
    const pack=this.brawl?[[0,0],[-7.7,-3.92],[7.35,-.93],[.35,3.74],[-9.2,.48],[-8,3.95],[.23,-3.85],[7.1,3.2]]:[[0,0],[-7.8,-3.74],[7.7,-.06],[.52,3.59],[-9.1,.14],[-8.8,3.56],[-.66,-3.55],[7.1,-3.12]]
    this.soil=new Soil(road);this.rig=new Dynamics(this.soil)
    this.world=this.rig.world;this.peakAir=0;this.rolls=0
    this.split=[];this.roundAt=0;this.ready=false;this.light=1.65;this.rank=8;this.cool=0;this.help=true
    for(let i=0;i<8;i++){
      const start=rush?13+(i>=4?length/2:0):0
      const line=this.rolling?pack[i][1]:rush?(i===0?-2.2:i===1?1.6:i%2?-2.35:2.35):(i%2?-2.2:2.2)
      const s=this.rolling?pack[i][0]:start+(rush?Math.floor(i%4/2)*7:Math.floor(i/2)*7)+(i%2?1.1:0)
      const q=at(s,line)
      const type=i===0?model:i===lineup.indexOf(model)?0:lineup[i],spec=garage[type]
      const m={start,spec,type,brawl:this.brawl,stress:0,sector:[0,0,0,0],decisions:{},rescues:0,reverses:0,kind:i?'target':'hero',id:i,s,line,offset:line,want:line,power:spec.power*(i?.961+.013*(i%4):1),
        back:0,stuck:0,off:0,win:null,pitch:0,roll:0,rv:0,pv:0,y:0,vy:0,susp:[0,0,0,0],wear:[0,0,0,0],mud:.16,damage:[],health:1,pull:0,engine:0,shift:0,gear:1,rpm:940,steer:0,lock:0,ax:0,ay:0,spin:0,slip:0,spray:0,surface:0}
      this.rig.add(m,q,spec.kg)
      this.cars.push(m)
    }
    this.hero=this.cars[0]
    if(this.rolling)this.rank=1+this.cars.slice(1).filter(m=>m.s>0).length
    this.store()
  }
  impact(a,b,j,p,k,floor=false){
    const key=b?Math.min(a.id,b.id)*10+Math.max(a.id,b.id):100+a.id+(floor?25:0)
    const prev=this.touch.get(key)
    if(prev&&this.t-prev.t<.134&&j<prev.j*1.45)return
    this.touch.set(key,{t:this.t,j})
    const e=clip(j/16400,0,1.53),direct=!a.id||b?.id===0
    let type=floor?'落地':b?'追撞':'擦墙',deltaV=0,side=0
    const heavy=a.type===3||b?.type===3,actor=direct&&b?(a.id? a.type:b.type):null
    // The solver has already exchanged momentum. Use the impulse once for
    // the occupants' response and panel damage, never boost body velocities.
    const impulse=k.length()
    for(const m of [a,b])if(m){
      const v=this.rig.dent(m,p,m===a?k:k.negate(),this.t)
      hitHub(m,v,m.lastImpulse,this.t,floor)
      const dv=impulse/m.b.mass,lat=m.lastImpulse.x/m.b.mass
      const shock=clip((dv-(floor?2.25:.48))/(floor?11:7.2),0,1)
      if(shock>.035&&shock>m.shock*.68){
        m.shockAt=this.t;m.shockSide=lat;m.shock=Math.max(m.shock,shock)
        m.yawKick=m.b.angularVelocity.y
      }
      if(!m.id){
        deltaV=dv;side=lat
        if(b){
          const sideHit=Math.abs(v.x)>.34*m.spec.w&&(Math.abs(v.z)<.38*m.spec.l||Math.abs(lat)>dv*.52)
          type=sideHit?'侧撞':v.z>0?'被追尾':m.type===3&&actor===0?'顶撞跑车':'追撞'
        }
      }
      if(floor&&m.up<.1)type='翻滚'
      const zone=v.z/m.spec.scale[2],lateral=Math.abs(lat)/Math.max(.01,dv)
      // A high rail or tyre strike bypasses the bumper. The body and
      // hardpoints keep a load history independent of the contact counter.
      const load=impulse/Math.sqrt(m.spec.armour)
      const severe=load*(floor&&m.up>.45?.27:b?1:.78)*(1+.33*lateral)
      const hit=clip((severe-860)/11200,0,1.8)
      if(hit>0){
        const row=Math.abs(zone)>1.82&&lateral<.53?+(zone>0):2+ +(v.x>0)
        m.sector[row]=Math.min(1,m.sector[row]+hit*.69)
        m.stress+=hit*(.55+.28*m.sector[row])
        if(zone< -1.31)m.engine=clip(m.engine+hit*[.298,.235,.369,.159][m.type],0,1)
        m.damage.push({x:v.x,y:v.y,z:v.z,d:clip(.08+hit*.9,0,1),t:this.t})
      }
      condition(m)
    }
    if(b&&j>1800){
      if(direct){this.count++;if(type==='侧撞')this.sideHits++}
      this.cluster=this.cluster.filter(h=>this.t-h.t<1.48)
      this.cluster.push({a:a.id,b:b.id,t:this.t})
      // Count only connected impacts. Two separate pairs touching at
      // opposite ends of the circuit cannot make a four-car pile-up.
      const ids=new Set([a.id,b.id])
      for(let i=this.cluster.length-1;i>=0;i--){
        const h=this.cluster[i]
        if(ids.has(h.a)||ids.has(h.b)){ids.add(h.a);ids.add(h.b)}
      }
      this.maxChain=Math.max(this.maxChain,ids.size)
      if(ids.has(0)&&ids.size>=3){this.chain=Math.max(this.chain,ids.size);this.lastChain={t:this.t,n:ids.size}}
    }
    this.hits.push({x:p.x,y:p.y,z:p.z,t:this.t,j,energy:e,type,direct,heavy,deltaV,side,actor,a:a.id,b:b?.id})
    if(this.hits.length>240)this.hits.shift()
  }
  recover(m=this.hero){
    if(!this.ready||this.light>0||m.retired||m.win||(!m.id&&this.cool>0))return false
    for(let i=0;i<7;i++){
      const s=m.s-3.6-3.7*Math.floor(i/2),l=i%2?-3:3
      const q=this.road.at(s,l)
      if(this.cars.some(o=>{
        if(o===m)return false
        const p=o.b.position,v=o.b.velocity,dx=q.x-p.x,dz=q.z-p.z
        const horizon=clip((dx*v.x+dz*v.z)/(.1+v.x*v.x+v.z*v.z),0,.56)
        return Math.hypot(dx-horizon*v.x,dz-horizon*v.z)<.5*(m.spec.l+o.spec.l)+.41
      }))continue
      m.rescues++;m.route=null;m.s=s;place(m,q,this.soil)
      m.back=m.stuck=m.off=m.lock=0;m.wrong=false;m.stall=0;m.marker=m.s
      m.uTurn=m.jamTime=m.tries=m.freeUntil=m.reverseSince=m.until=0;m.offset=m.line=m.want=l;m.last=m.s;m.check=this.time
      if(!m.id){this.cool=2}
      return true
    }
    return false
  }
  advance(input={}){
    if(this.finished)return
    if(!this.ready){
      if(!input.gas&&!input.brake)return
      this.ready=true
    }
    this.t=++this.tick*dt
    this.light=Math.max(0,1.65-this.t)
    if(this.light){
      if(this.tick%2===0)this.store()
      return
    }
    if(!this.launched&&(this.rush||this.rolling)){
      for(const m of this.cars){
        const a=direction(m.b),v=this.brawl?24.6:this.rolling?11:28-(m.id%2)
        if(this.brawl)m.gear=m.type===3?4:3
        m.b.velocity.set(Math.sin(a)*v,0,-Math.cos(a)*v)
      }
      this.launched=true
    }
    const length=this.road.length,distance=laps*length
    this.time=this.t-1.65;this.cool=Math.max(0,this.cool-dt)
    for(const m of this.cars){
      m.shock*=Math.exp(-dt*3.63)
      if(m.retired){
        // The wreck remains a live collidable body, with no driver or engine.
        drive(m,{gas:0,brake:1,ai:true},this.soil,this.t)
        continue
      }
      const guide=steerCar(m,this)
      let control=guide
      if(!m.id){
        control={...input,steer:input.steer||0}
        if(this.help&&input.gas&&!input.brake&&!input.drift){
          if(!control.steer){control=guide}
          else control.steer=clip(control.steer*.89+guide.steer*.16)
        }
      }
      if(!m.id&&this.cool>0)control={gas:false,steer:0,brake:1,ai:true}
      const was=m.air
      drive(m,control,this.soil,this.t)
      if(!m.id){
        this.peakAir=Math.max(this.peakAir,m.air)
        if(was>.2&&!m.air)this.landing={t:this.t,air:was}
      }
    }
    this.rig.advance(this)
    for(const m of this.cars){
      const oldS=m.s
      for(let j=0;j<4;j++)m.wear[j]=m.frame.wear[j]
      m.engine=Math.max(m.engine,clip(m.frame.front*1.38,0,1))
      m.pull=(m.wear[1]-m.wear[0])*.046
      if(m.stress||m.loss||m.hubEvent)condition(m)
      if(m.up<.08&&!m.flipped){m.flipped=true;m.rollAt=this.t;m.rollCount=(m.rollCount||0)+1;if(!m.id)this.rolls++}
      if(m.up>.53)m.flipped=false
      m.flipTime=m.flipped?m.flipTime+dt:0
      project(m,this)
      if(this.brawl&&!m.win&&!m.retired&&m.hubEvent){
        const front=m.hubs[0]===1&&m.hubs[1]===1
        const rear=m.hubs.slice(2).every(h=>h===1)
        const broken=m.hubs.filter(h=>h>=.65).length
        m.disabled=broken>=2&&!m.flipped&&m.b.velocity.length()<1.35?(m.disabled||0)+dt:0
        if(front||rear||m.disabled>6.5){
          m.retired=this.t;m.reason=front?'前轮全部脱落':rear?'后轮全部脱落':'多轮损坏，失去驱动'
          m.health=0;m.back=0
        }
      }
      if(m.retired)continue
      if(!m.id){
        if(this.help&&input.gas&&!input.brake&&!input.steer&&!input.drift&&!this.cool&&!m.flipped)rescue(m,this,true)
        else {m.back=0;m.stuck=input.gas&&m.b.velocity.length()<1.1&&!this.cool?m.stuck+dt:0}
        if(m.reverse)m.wrong=true
        // Driver assistance can call for a tow only after a sustained jam.
        // Hand steering, releasing W or selecting direct mode cancels it.
        if(this.help&&!this.rush&&input.gas&&!input.steer&&!input.brake&&!input.drift&&!this.cool){
          if(m.s-(m.marker??0)>2.7||m.b.velocity.length()>6){m.marker=m.s;m.stall=0}
          else if(this.time>2)m.stall=(m.stall||0)+dt
          if(m.stall>14||m.flipped&&m.flipTime>4.8&&m.b.velocity.length()<3)this.recover(m)
        }else {m.stall=0;m.marker=m.s}
      }
      if(m.id)rescue(m,this)
      if(m.s-m.start>=distance&&!m.win)m.win=this.time-dt*clip((m.s-m.start-distance)/Math.max(.000001,m.s-oldS),0,1)
    }
    const h=this.hero
    if(h.s-h.start>=(this.split.length+1)*length&&this.split.length<laps){
      this.split.push(this.time-this.roundAt);this.roundAt=this.time
    }
    this.rank=1+this.cars.slice(1).filter(m=>m.win?(!h.win||m.win<h.win):!m.retired&&(h.retired||m.s-m.start>h.s-h.start)).length
    this.speed=h.b.velocity.length();this.steer=h.steer
    this.bestSpeed=Math.max(this.bestSpeed,this.speed)
    this.score=Math.round(Math.max(0,h.s-h.start)*11)+(8-this.rank)*700
    if(h.win||h.retired&&this.t-h.retired>2.75||this.time>=165){this.finished=true;this.crash=this.t-3.1}
    if(this.tick%2===0||this.finished)this.store()
  }
  store(){
    const h=this.hero
    this.tape.push({race:true,t:this.t,steer:this.steer,speed:this.speed,rank:this.rank,chain:this.lastChain,lap:clip(1+this.split.length,1,laps),score:this.score,count:this.count,skid:h.skid,light:this.light,rpm:h.rpm,pedal:h.pedal,
     pieces:this.rig.debris(this.t),cars:this.cars.map(m=>{
       const p=m.b.position
       return {x:p.x,z:p.z,type:m.type,hubs:m.hubs.slice(),retired:m.retired,rollAt:m.rollAt,hubEvent:m.hubEvent,sector:m.sector.slice(),stop:m.braking,throttle:m.pedal,toe:m.toe.slice(),shock:m.shock,shockSide:m.shockSide,back:m.back,rpm:m.rpm,vx:m.b.velocity.x,vz:m.b.velocity.z,y:p.y-m.spec.cg,a:direction(m.b),q:m.b.quaternion.toArray(),spin:m.spin,spins:m.rotation.slice(),d:m.damage.length,
         ground:this.soil.height(p.x,p.z),contact:m.contact,air:m.air,flipped:m.flipped,stall:m.stall||0,loss:m.loss,frame:m.frame.frame(),active:true,s:m.s,progress:m.s-m.start,bed:m.rut||0,stuck:m.stuck,health:m.health,gear:m.reverse?"R":m.gear,steer:m.steer,susp:m.susp.slice(),mud:m.mud,slip:m.slip,spray:m.spray,surface:m.surface,wrong:m.wrong}
     })})
    if(this.tape.length>420)this.tape.shift()
  }
  sample(t){
    return t==null?this.tape.at(-1):this.tape[clip(Math.round((t-this.tape[0].t)*60),0,this.tape.length-1)]
  }
}
