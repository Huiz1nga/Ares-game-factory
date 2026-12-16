import {World,Vec2,Box,Polygon,Circle} from 'planck'
import {step as dt,edge,drums,spawn,validate} from './config.js'
const clamp=(x,n)=>Math.min(n,Math.max(-n,x))
const damp=(x,y,k)=>x+(y-x)*(1-Math.exp(-k*dt))
const len=v=>Math.hypot(v.x,v.y)
function hull(w,h) {
  const d=.27
  return new Polygon([[-w+d,-h],[w-d,-h],[w,-h+d],[w,h-d],[w-d,h],[-w+d,h],[-w,h-d],[-w,-h+d]].map(([x,y])=>new Vec2(x,y)))
}
export class Run {
  constructor(config) {
    this.cfg=validate(config)
    this.t=this.tick=this.score=this.count=this.steer=this.speed=0
    this.hits=[];this.cars=[];this.tape=[];this.lastPair=new Map()
    this.world=new World({gravity:new Vec2(0,0)})
    const wall=this.world.createBody()
    edge.forEach(([x,z],i)=>{
      const [u,v]=edge[(i+1)%edge.length]
      wall.createFixture(new Box(Math.hypot(u-x,v-z)/2+.04,.13,new Vec2((x+u)/2,(z+v)/2),Math.atan2(v-z,u-x)),{friction:.22,restitution:.26})
    })
    this.hero=this.add('hero',0,spawn,0)
    const speed=this.cfg.trafficSpeed
    // The clear space between packs is a way out for free driving.
    for (const [dir,z,k,p] of [[-1,6,1,0],[1,.5,.83,13],[-1,-5,.92,6]]) {
      for(let group=0;group<3;group++)for(let i=0;i<5;i++){
        const x=((group*56+i*7.1+p+84+168-3.76*dir*speed*k)%168)-84
        const car=this.add('target',x,z,dir*Math.PI/2)
        car.flow=dir*speed*k
        car.lane=z
      }
    }
    for (const [x,z] of drums)this.add('drum',x,z,0)
    this.world.on('post-solve',(c,p)=>{
      const a=c.getFixtureA().getBody().getUserData(),b=c.getFixtureB().getBody().getUserData()
      const total=p.normalImpulses.slice(0,c.getManifold().pointCount).reduce((s,v)=>s+v,0)
      if(total>90)this.impact(a,b,total,c.getWorldManifold(null).points[0])
    })
    this.store()
  }
  add(kind,x,z,a){
    const drum=kind==='drum',hero=kind==='hero'
    const b=this.world.createDynamicBody({position:new Vec2(x,z),angle:a,bullet:hero,linearDamping:drum?1.3:.055,angularDamping:drum?2:1.6})
    b.createFixture(drum?new Circle(.39):hero?hull(1.01,2.27):hull(.96,2.34),
      {density:drum?75:hero?178:134,friction:drum?.36:.29,restitution:drum?.42:.22})
    const o={kind,b,id:this.cars.length,active:hero,pitch:0,roll:0,pv:0,rv:0,height:0,vy:0,spin:0,damage:[],tip:0}
    b.setUserData(o);this.cars.push(o);return o
  }
  impact(a,b,j,pt){
    if(!a)[a,b]=[b,a]
    if(!a||!(a.active||b?.active))return
    const props=a.kind==='drum'||b?.kind==='drum'
    if(j<(props?90:390))return
    const key=(a.id+1)*1024+(b?.id??-1)
    if(this.t-(this.lastPair.get(key)??-1)<.19)return
    this.lastPair.set(key,this.t)
    const direct=a===this.hero||b===this.hero
    if(!this.crash&&!direct&&!props&&!this.free)return
    const was=this.crash, t=this.t
    if(!this.free&&!was&&direct&&!props&&j>4400&&this.moved)this.crash=t
    const energy=Math.min(1.7,j/(props?1100:16500))
    let side=false
    for(const m of [a,b])if(m){
      const local=m.b.getLocalPoint(pt)
      side ||= m.kind!=='drum'&&Math.abs(local.x)>.88&&Math.abs(local.y)<1.94
      if(!m.active){
        m.active=true
        if(m.kind==='target'&&this.crash){this.count++;this.score+=500+this.count*115}
      }
      if(m.kind==='drum'){
        m.vy=2+energy*3;m.tipped=true
      }else if(!props){
        m.pv+=local.y*energy*.5;m.rv+=local.x*energy*1.9
        if(energy>.67)m.vy=Math.max(m.vy,energy*(m===this.hero?1.5:2.7))
        if(m.damage.length<7)m.damage.push({x:local.x,z:local.y,d:energy,t})
      }
    }
    const type=props?'滚桶':j<4400?'擦碰':!direct?'传递':!b?'护栏':side?'侧撞':'正碰'
    if(this.crash&&b&&!props&&j>1700)this.score+=Math.round(j*.021)
    this.hits.push({x:pt.x,z:pt.y,t,j,energy,type,direct,a:a.id,b:b?.id})
    if(this.hits.length>128)this.hits.shift()
  }
  drive(input){
    const b=this.hero.b,a=b.getAngle(),v=b.getLinearVelocity(),s=Math.sin(a),c=Math.cos(a)
    let f=v.x*s-v.y*c,l=v.x*c+v.y*s
    this.steer=damp(this.steer,input.steer||0,input.steer?7.5:11)
    const skid=!!input.drift&&Math.abs(f)>6
    this.skid=skid||Math.abs(l)>3.8
    const force=input.drift? -clamp(f*10,12):input.brake?(f>1?-18:f>-10?-6:0):input.gas?this.cfg.acceleration:0
    f+=(force-.0032*f*Math.abs(f)-clamp(f*3,1.1)*(input.gas||input.brake?0:1))*dt
    l*=Math.exp(-dt*(skid?1.35:10.8))
    const turn=this.steer*clamp(f/6,1)*(skid?2.2:1.68/(1+.041*Math.abs(f)))
    b.setLinearVelocity(new Vec2(s*f+c*l,-c*f+s*l))
    b.setAngularVelocity(damp(b.getAngularVelocity(),turn,skid?4:9))
    this.hero.pv+=(force*.0029-this.hero.pitch)*49*dt
    this.hero.rv+=(turn*f*.0045-this.hero.roll)*56*dt
    if(Math.abs(f)>2)this.moved=true
  }
  advance(input={}){
    if(this.finished)return
    this.t=++this.tick*dt
    if(!this.crash)this.drive(input)
    for(const m of this.cars){
      const b=m.b,v=b.getLinearVelocity(),p=b.getPosition(),a=b.getAngle()
      if(!m.active&&m.flow){
        if(Math.abs(p.x)>84){b.setTransform(new Vec2(p.x-Math.sign(p.x)*168,m.lane),Math.sign(m.flow)*Math.PI/2)}
        b.setLinearVelocity(new Vec2(m.flow,0))
      } else if(m.active&&(m!==this.hero||this.crash)&&m.kind!=='drum'){
        const cx=Math.cos(a),cz=Math.sin(a),side=(v.x*cx+v.y*cz)*dt*2.6
        const drag=Math.max(0,1-4*dt/Math.max(.01,len(v)))
        if(m.height<.02)b.setLinearVelocity(new Vec2((v.x-side*cx)*drag,(v.y-side*cz)*drag))
      }
      if(!m.active&&!m.flow)continue
      m.spin+=(v.x*Math.sin(a)-v.y*Math.cos(a))*dt/.36
      if(!m.active)continue
      if(m.height>0||m.vy>0){
        m.vy-=10*dt;m.height+=m.vy*dt
        if(m.height<=0){m.height=0;m.vy=m.vy< -2?-m.vy*.28:0;m.pv-=.28}
      }
      if(m.tipped)m.tip=damp(m.tip,Math.PI/2,5)
      const k=m===this.hero&&!this.crash?0:54
      m.pv+=( -k*m.pitch-8*m.pv)*dt;m.rv+=(-k*m.roll-7*m.rv)*dt
      m.pitch=clamp(m.pitch+m.pv*dt,.19);m.roll=clamp(m.roll+m.rv*dt,.38)
    }
    this.world.step(dt,9,4)
    this.speed=len(this.hero.b.getLinearVelocity())
    if(this.tick%2===0)this.store()
    if(this.crash&&this.t-this.crash>3.1){this.finished=true;this.store()}
  }
  store(){
    this.tape.push({t:this.t,steer:this.steer,speed:this.speed,score:this.score,count:this.count,skid:this.skid,
      cars:this.cars.map(m=>{
        const p=m.b.getPosition()
        return {x:p.x,z:p.y,a:m.b.getAngle(),y:m.height,pitch:m.pitch,roll:m.roll,tip:m.tip,spin:m.spin,d:m.damage.length,active:m.active}
      })})
    if(this.tape.length>368)this.tape.shift()
  }
  sample(t) {
    const list=this.tape
    if(t==null||t>=list.at(-1).t)return list.at(-1)
    let i=Math.min(list.length-2,Math.max(0,Math.floor((t-list[0].t)*60)))
    const a=list[i],b=list[i+1]
    if(!b)return a
    const f=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)))
    return {...a,t,cars:a.cars.map((o,k)=>{
      const q=b.cars[k],v={...o}
      for(const key of ['x','z','a','y','pitch','roll','tip','spin'])if(Math.abs(q[key]-o[key])<80)v[key]+=(q[key]-o[key])*f
      return v
    })}
  }
}
