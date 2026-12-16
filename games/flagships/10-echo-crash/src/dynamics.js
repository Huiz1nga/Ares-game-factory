import {Vec3 as V, Quaternion as Q, World, SAPBroadphase, Body, Box, Sphere, Cylinder, Heightfield, Material, ContactMaterial} from 'cannon-es'
import {step as dt} from './config.js'
import {walls} from './course.js'
import {elevation} from './soil.js'
import {garage} from './garage.js'
import {Structure} from './structure.js'
export const CG=.56
export const partLayout=garage[0].parts
const vec=(x,y,z)=>new V(x,y,z)
const up=vec(0,1,0),right=vec(1,0,0),nose=vec(0,0,-1)
export const direction=b=>{const n=b.quaternion.vmult(nose);return Math.atan2(n.x,-n.z)}
const floorBit=1,carBit=2,railBit=4,shardBit=8,skidBit=16
const pitch=.4
const grid=dock=>Array.from({length:226},(_,i)=>Array.from({length:346},(_,j)=>elevation(i*pitch-45,101-pitch*j,dock)-.042))
const grids=[grid(false),grid(true),grid(2)]
export function place(m,q,soil){
  const b=m.b
  b.position.set(q.x,soil.height(q.x,q.z)+m.spec.cg+.016,q.z)
  b.quaternion.setFromAxisAngle(up,-q.a)
  b.velocity.setZero();b.angularVelocity.setZero();b.torque.setZero();b.force.setZero()
  b.aabbNeedsUpdate=true;b.wakeUp()
  m.spin=0;m.omega=m.spec.hubs.map(()=>0);m.rotation=m.omega.slice();m.susp=m.omega.slice()
  m.contact=m.hubs.filter(d=>d<1).length;m.air=0;m.flipped=false;m.flipTime=0
  m.pedal=m.pressure=m.shock=m.shockSide=m.shift=m.lock=0
  m.shockAt=-99;m.steer=0;m.gear=1;m.rpm=m.spec.drive.idle
  m.tyreSlip=m.omega.slice();m.toe=m.omega.slice()
  m.axleRoll=m.omega.slice();m.yawKick=0
}
function attach(b,shape,p,group,mask){
  shape.collisionFilterGroup=group;shape.collisionFilterMask=mask;b.addShape(shape,p)
}
function block(b,x,y,z,w,h,d){
 const s=new Box(vec(w*.5,h*.5,d*.5))
 attach(b,s,vec(x,y-b.owner.spec.cg,z),carBit,carBit|railBit|shardBit)
}
function shoe(b,x,y,z,r){
 attach(b,new Sphere(r),vec(x,y-b.owner.spec.cg,z),skidBit,floorBit)
}
function resize(shape,key,value){
 shape.halfExtents[key]=value
 shape.updateConvexPolyhedronRepresentation();shape.updateBoundingSphereRadius()
}
export function crushShape(m){
  const b=m.b,s=m.frame,{scale:[,sy,sz],h,cab,cg}=m.spec
  for(let i=0;i<2;i++){
    const d=Math.min(.57,Math.max(0,(i?s.rear:s.front)*sz))
    if(Math.abs(d-m.rebuilt[i])<.012)continue
    m.rebuilt[i]=d
    const sign=i?1:-1
    resize(b.shapes[1+i],'z',.447*sz-.5*d)
    b.shapeOffsets[1+i].z=sign*(1.968*sz-.5*d)
    for(const j of [0,1])b.shapeOffsets[4+2*i+j].z=sign*(2.195*sz-d)
    b.aabbNeedsUpdate=true
  }
  const loss=Math.min(.344,Math.max(0,s.roof))*sy
  if(Math.abs(loss-m.rebuilt[2])>.01){
    m.rebuilt[2]=loss;resize(b.shapes[3],'y',(cab[1]-loss)*.5)
    b.shapeOffsets[3].y=h-.012-.5*(cab[1]+loss)-cg
    for(let j=8;j<12;j++)b.shapeOffsets[j].y=h-.171-loss-cg
    b.aabbNeedsUpdate=true
  }
}
export class Dynamics{
 constructor(soil){
  this.soil=soil
  const world=this.world=new World({gravity:vec(0,-9.81,0),allowSleep:true})
  world.broadphase=new SAPBroadphase(world)
  world.solver.iterations=12
  world.defaultContactMaterial.friction=.29;world.defaultContactMaterial.restitution=.16
  const rubber=this.rubber=new Material('rail'),metal=this.metal=new Material('shell'),grit=this.grit=new Material('dirt')
  const pair=(a,b,mu,e)=>world.addContactMaterial(new ContactMaterial(a,b,{friction:mu,restitution:e,contactEquationStiffness:4e7,contactEquationRelaxation:3}))
  // Cannon clamps tangential lambda at each contact. Its slip-force
  // estimate (mu * g * reducedMass) has to be an impulse for a 120 Hz step.
  const slip=soil.dock===2?dt:1
  pair(rubber,metal,.048*slip,.15);pair(metal,metal,.091*slip,.145);pair(grit,metal,.019,.106)
  const tread=this.tread=new Material('loose tread')
  pair(tread,grit,.52,.27);pair(tread,rubber,.26,.26);pair(tread,metal,.22,.19)
  const field=this.field=new Heightfield(grids[+soil.dock].map(row=>row.slice()),{elementSize:pitch,minValue:-.55,maxValue:4})
  field.collisionFilterGroup=floorBit;field.collisionFilterMask=skidBit|shardBit
  const floor=new Body({mass:0,shape:field,position:vec(-45,0,101),material:grit,collisionFilterGroup:floorBit,collisionFilterMask:carBit|shardBit})
  floor.quaternion.setFromAxisAngle(right,-Math.PI/2)
  floor.road=true;world.addBody(floor)
  for(const [x,z,u,v] of soil.course?.walls||walls){
    const h=elevation(x,z,soil.dock),h2=elevation(u,v,soil.dock),d=Math.hypot(u-x,v-z)
    const high=soil.dock===2&&Math.abs((z+v)/2-(x<0?25:37))<13?.69:0
    const shape=new Box(vec(d*.5+.019,.43+high+Math.abs(h-h2)*.48,.26))
    shape.collisionFilterGroup=railBit
    const rail=new Body({mass:0,material:rubber,shape,position:vec((x+u)*.5,(h+h2)*.5+.295+high,(z+v)*.5),collisionFilterGroup:railBit,collisionFilterMask:carBit|shardBit})
    rail.quaternion.setFromAxisAngle(up,-Math.atan2(v-z,u-x));world.addBody(rail)
  }
  this.scrap=[]
 }
 add(m,q,kg){
  const b=m.b=new Body({mass:kg,material:this.metal,linearDamping:.019,angularDamping:.35,allowSleep:false,collisionFilterGroup:carBit,collisionFilterMask:-1})
  b.owner=m
  const spec=m.spec||=garage[0]
  const {scale:[sx,sy,sz],sill,deck,cab,h,hubs}=spec
  const truck=spec===garage[3]
  block(b,0,(sill+deck)*.5,0,1.962*sx,deck-sill,3.18*sz)
  for(const sign of [-1,1]){
    const low=sill+.08,high=truck?(sign>0?1.07:1.82):deck-.007
    block(b,0,(low+high)*.5,1.968*sz*sign,1.873*sx,high-low,.894*sz)
  }
  block(b,0,h-.012-.5*cab[1],cab[3],cab[0],cab[1],cab[2])
  for(const sign of [-1,1])for(const x of [-.716,.716])shoe(b,x*sx,.558+sill-.19,2.195*sz*sign,.175)
  for(const z of [-1,1])for(const x of [-1,1])shoe(b,x*(cab[0]/2-.168),h-.171,cab[3]+z*(cab[2]/2-.19),.174)
  for(const [x,z,r] of hubs)shoe(b,x*.945,r+.188,z,.225)
  if(truck)for(const x of [-.585,.585])shoe(b,x,1.62,-2.846,.196)
  b.inertia.set(kg*(1.79*sz*sz+.12*(sy*sy-1)),kg*(1.79*sz*sz+.27*sx*sx),kg*(.305*sx*sx+.13*sy*sy))
  b.invInertia.set(1/b.inertia.x,1/b.inertia.y,1/b.inertia.z);b.updateInertiaWorld(true)
  this.world.addBody(b)
  m.hubs=hubs.map(()=>0)
  m.frame=new Structure(spec);m.rebuilt=[0,0,0];m.loss=0;m.dropped=[]
  place(m,q,this.soil)
 }
 dent(m,pt,k,t){
  const b=m.b
  const v=b.pointToLocalFrame(pt),iv=b.vectorToLocalFrame(k)
  v.y+=m.spec.cg
  const flex=m.brawl?(m.type===3?1.78:1.24):1
  m.frame.hit(v.x,v.y,v.z,iv.x*flex,iv.y*flex,iv.z*flex)
  m.lastImpulse=iv;m.lastHit=t
  return v
 }
 release(m,index,t){
  const parent=m.b,[center,size,mass]=m.spec.parts[index]
  const local=vec(...center);local.y-=m.spec.cg
  const sign=center[2]>0?1:-1
  const position=parent.pointToWorldFrame(local)
  const shape=new Box(vec(...size).scale(.5))
  shape.collisionFilterGroup=shardBit;shape.collisionFilterMask=carBit|railBit|floorBit
  const b=new Body({mass,position,quaternion:parent.quaternion.clone(),shape,linearDamping:.165,angularDamping:.26,collisionFilterGroup:shardBit,collisionFilterMask:railBit|floorBit,allowSleep:true,sleepTimeLimit:.45,sleepSpeedLimit:.39})
  // The separated part inherits point velocity, including the angular component.
  parent.getVelocityAtWorldPoint(position,b.velocity)
  const k=m.lastImpulse||new V(),strength=Math.min(1.62,k.length()/10300)
  const kick=parent.vectorToWorldFrame(vec(Math.sign(k.x)*strength*1.55,index<2?1.12:3.32,sign*(1.4+strength)))
  b.velocity.vadd(kick,b.velocity)
  parent.applyImpulse(kick.scale(-mass),position.vsub(parent.position))
  const spin=parent.vectorToWorldFrame(vec(sign*(index<2?3:5),k.x*.00029,Math.sign(k.x||1)*3))
  parent.angularVelocity.vadd(spin,b.angularVelocity)
  b.debris=true;this.world.addBody(b)
  m.loss|=1<<index
  const item={id:m.id,index,b,t,frame:m.frame.frame()}
  this.scrap.push(item);m.dropped[index]=item
 }
 freeWheel(m,i,t){
  const parent=m.b,index=4+i,[x,z,r]=m.spec.hubs[i]
  const dual=m.spec.hubs.length===6&&i>=2
  const width=dual?.58:r*.69,mass=dual?116:[25,34,30,65][m.type]
  const local=vec(x,r+m.susp[i]-m.spec.cg,z)
  const position=parent.pointToWorldFrame(local)
  const rotation=new Q().setFromEuler(-m.rotation[i],-m.toe[i],0,'YXZ')
  const quaternion=parent.quaternion.mult(rotation)
  const b=new Body({mass,position,quaternion,material:this.tread,linearDamping:.052,angularDamping:.157,
      collisionFilterGroup:shardBit,collisionFilterMask:railBit|floorBit,allowSleep:true,sleepTimeLimit:.65,sleepSpeedLimit:.42})
  const shape=new Cylinder(r,r,width,14)
  shape.collisionFilterGroup=shardBit;shape.collisionFilterMask=carBit|railBit|floorBit
  // Cannon cylinders run along Y. The wheel mesh and spin run along X.
  b.addShape(shape,new V(),new Q().setFromAxisAngle(nose,Math.PI*.5))
  parent.getVelocityAtWorldPoint(position,b.velocity)
  const iv=m.lastImpulse||new V()
  const speed=Math.min(3.7,iv.length()/3900)
  const kick=parent.vectorToWorldFrame(vec(Math.sign(x)*speed,speed*.51,iv.z*.00005))
  b.velocity.vadd(kick,b.velocity)
  const spin=quaternion.vmult(vec(-m.omega[i],0,Math.sign(x)*speed*.8))
  parent.angularVelocity.vadd(spin,b.angularVelocity)
  // Remove the separated mass while keeping the chassis's tuned inertia
  // tensor, then balance the extra linear momentum at the wheel centre.
  const ratio=(parent.mass-mass)/parent.mass
  parent.mass-=mass;parent.invMass=1/parent.mass
  parent.inertia.scale(ratio,parent.inertia);parent.invInertia.scale(1/ratio,parent.invInertia)
  parent.updateInertiaWorld(true)
  parent.applyImpulse(b.velocity.vsub(parent.velocity).scale(-mass),position.vsub(parent.position))
  b.debris=true;this.world.addBody(b)
  const item={id:m.id,index,b,t}
  this.scrap.push(item);m.dropped[index]=item
 }
 advance(run){
  const w=this.world
  w.step(dt)
  const pairs=new Map()
  for(const contact of w.contacts){
    const j=contact.multiplier*dt
    if(!Number.isFinite(j)||j<38)continue
    const {bi,bj,ri,rj,ni}=contact
    if(bi.debris||bj.debris||(!bi.owner&&!bj.owner))continue
    const a=bi.owner||bj.owner,b=bi.owner?bj.owner:null
    const key=b?Math.min(a.id,b.id)*10+Math.max(a.id,b.id):100+a.id
    const p=bi.owner?bi.position.vadd(ri):bj.position.vadd(rj)
    const k=ni.scale(bi.owner?-j:j)
    const item=pairs.get(key)
    if(item){
      item.k.vadd(item.a===a?k:k.negate(),item.k)
      item.p=p.scale(j).vadd(item.p.scale(item.j)).scale(1/(j+item.j));item.j+=j
    }else pairs.set(key,{a,b,k,p,j,floor:bi.road||bj.road})
  }
  for(const {a,b,p,k,j,floor} of pairs.values())if(j>(floor?725:475))run.impact(a,b,j,p,k,floor)
  for(const m of run.cars){
    m.frame.step(dt)
    crushShape(m)
    for(let i=0;i<4;i++)if(!(m.loss&(1<<i))&&m.frame.parts[i]>=.999)this.release(m,i,run.t)
    for(let i=0;i<m.hubs.length;i++)if(m.hubs[i]>=1&&!m.dropped[4+i])this.freeWheel(m,i,run.t)
  }
  for(const d of this.scrap){
    if(run.t-d.t>.32)d.b.collisionFilterMask=railBit|floorBit|carBit
    if(run.t-d.t>12&&d.b.world)w.removeBody(d.b)
  }
 }
 debris(t){
   const out=[]
   for(const {b,id,index,t:born,frame} of this.scrap)if(t-born<=12)
     out.push({id,index,frame,x:b.position.x,y:b.position.y,z:b.position.z,q:b.quaternion.toArray()})
   return out
 }
}
