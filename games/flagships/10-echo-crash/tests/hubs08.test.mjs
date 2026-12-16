import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vec3,Cylinder} from 'cannon-es'
import {hitHub,locked} from '../src/hubs.js'
import {Race} from '../src/race.js'
import {step} from '../src/config.js'
import {drive} from '../src/tyres.js'
import {place,direction} from '../src/dynamics.js'

function run(types=[0]){
 const r=new Race({},false,types[0],true)
 for(const m of r.cars)if(m.id&&m.type!==types[1])r.world.removeBody(m.b)
 r.cars=r.cars.filter(m=>m.b.world)
 r.help=false
 place(r.hero,{x:-28,z:67,a:0},r.soil)
 return r
}
function advance(r,n,cmd={}){
 for(let i=0;i<n;i++){
   r.t+=step
   for(const m of r.cars)drive(m,cmd,r.soil,r.t)
   r.rig.advance(r)
 }
}
function load(m,i,impulse){
 const [x,z,radius]=m.spec.hubs[i]
 m.lastImpulse=new Vec3(-Math.sign(x)*impulse,0,0)
 hitHub(m,new Vec3(x,radius+m.susp[i],z),m.lastImpulse,.5)
}
test('a bound bearing arrests spin and pulls towards the loaded side under coasting',()=>{
 function coast(i){
   const r=run(),m=r.hero
   advance(r,60)
   if(i>=0){
     for(let j=0;j<18&&m.hubs[i]<locked;j++)load(m,i,3100)
     assert.ok(m.hubs[i]>=locked&&m.hubs[i]<1)
   }
   m.b.velocity.z=-13;m.omega.fill(13/m.spec.hubs[0][2])
   advance(r,64)
   if(i>=0){
     assert.equal(m.omega[i],0)
     assert.ok(m.omega[1-i]>10)
   }
   return {speed:m.b.velocity.length(),yaw:direction(m.b)}
 }
 const clean=coast(-1),left=coast(0),right=coast(1)
 assert.ok(left.speed<clean.speed-.5&&right.speed<clean.speed-.5)
 assert.ok(left.yaw<-.025&&right.yaw>.025)
})
test('a corner strike shears only the struck wheel, whose body and pose survive replay and recovery',()=>{
 const r=run([0,3]),[a,b]=r.cars
 place(a,{x:-26.5,z:56,a:0},r.soil)
 place(b,{x:-31.6,z:53.3,a:Math.PI*.5},r.soil)
 b.b.velocity.x=14
 r.store()
 const before=r.sample()
 advance(r,44)
 r.store()
 const hit=r.sample()
 assert.ok(r.hits.some(h=>h.b!=null&&h.j>10000))
 assert.equal(before.cars[0].hubs[0],0)
 assert.equal(hit.cars[0].hubs[0],1)
 assert.ok(a.hubs.slice(1).every(n=>n<locked))
 assert.ok(a.contact<=3&&a.b.mass<a.spec.kg)
 const wheel=a.dropped[4],pose=hit.pieces.find(d=>d.id===0&&d.index===4)
 assert.ok(wheel.b.shapes[0] instanceof Cylinder)
 assert.ok(wheel.b.world===r.world&&wheel.b.mass>0)
 assert.ok(pose.q.every(Number.isFinite))
 const pos=wheel.b.position.clone()
 advance(r,30)
 assert.ok(wheel.b.position.distanceTo(pos)>.1)
 assert.equal(pose.x,pos.x)
 assert.notDeepEqual(wheel.b.quaternion.toArray(),pose.q)
 r.ready=true;r.light=0
 assert.ok(r.recover(a))
 assert.equal(a.hubs[0],1)
 assert.equal(a.contact,3)
 advance(r,2)
 assert.equal(r.rig.scrap.filter(d=>d.id===0&&d.index===4).length,1)
})
test('tandem rear wheels fail separately and a light scrape leaves them free',()=>{
 const r=run([3]),m=r.hero
 for(let i=0;i<6;i++)load(m,i,610)
 assert.deepEqual(m.hubs,[0,0,0,0,0,0])
 load(m,5,18800)
 assert.equal(m.hubs[5],1)
 assert.ok(m.hubs.slice(0,5).every(h=>h<locked))
})
test('the bare outboard corner drops onto the rotor and no longer lays a tyre track',()=>{
 const r=run(),m=r.hero
 advance(r,60)
 const [x,z]=m.spec.hubs[0],arm=new Vec3(x,-m.spec.cg,z)
 const height=m.b.pointToWorldFrame(arm).y
 load(m,0,14000)
 advance(r,60)
 const marks=[]
 const soil={height:()=>0,depth:()=>0,press:(x,z)=>marks.push([x,z])}
 drive(m,{gas:true},soil,r.t)
 assert.equal(marks.length,3)
 assert.ok(m.b.pointToWorldFrame(arm).y<height-.08)
 assert.equal(m.omega[0],0)
})
test('one missing front or drive wheel leaves enough tractive force to limp away',()=>{
 for(const type of [0,1,2,3]){
   const speed=[]
   for(const wheel of [-1,0,2]){
     const r=run([type]),m=r.hero
     advance(r,60)
     if(wheel>=0)load(m,wheel,21000)
     advance(r,66)
     const start=m.b.position.clone()
     advance(r,156,{gas:true})
     assert.equal(m.contact,m.spec.hubs.length-Number(wheel>=0))
     assert.ok(m.b.position.distanceTo(start)>2)
     speed.push(m.b.velocity.length())
   }
   assert.ok(speed[0]>speed[1]&&speed[0]>speed[2])
 }
})
test('a rolling wheel physically collides with another chassis after separation',()=>{
 const r=run([0,3]),[a,b]=r.cars
 place(b,{x:-26,z:56,a:0},r.soil)
 load(a,0,13000)
 advance(r,46)
 // Put the freed wheel on a known trajectory across the other car.
 const w=a.dropped[4].b
 w.position.set(-30,.5,56)
 w.velocity.set(12,0,0);w.angularVelocity.setZero()
 w.quaternion.set(0,0,0,1);w.aabbNeedsUpdate=true;w.wakeUp()
 let contact=false
 for(let i=0;i<48;i++){
   advance(r,1)
   if(r.world.contacts.some(c=>c.bi===w&&c.bj===b.b||c.bj===w&&c.bi===b.b)){
     contact=true
     assert.ok(w.velocity.x<0&&b.b.velocity.x>.01)
     break
   }
 }
 assert.ok(contact)
})
