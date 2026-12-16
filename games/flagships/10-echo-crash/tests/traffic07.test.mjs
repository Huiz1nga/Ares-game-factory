import test from 'node:test'
import assert from 'node:assert/strict'
import {Race} from '../src/race.js'
import {rescue,steerCar} from '../src/drivers.js'
import {place} from '../src/dynamics.js'
import {step} from '../src/config.js'

function setup(){
 const r=new Race({},false,0,true)
 r.tick=720;r.t=r.tick*step;r.time=r.t-1.65
 const grid=r.cars
 r.cars=[]
 function add(id,s,x,v){
   const m=grid[id],p=r.road.at(s,x)
   place(m,p,r.soil)
   Object.assign(m,{s,offset:x,line:x,want:x,route:null})
   m.b.velocity.set(0,0,-v)
   r.cars.push(m)
   return m
 }
 return {r,add}
}
test('a sideswipe lifts the throttle and countersteers into the skid, then releases',()=>{
 const {r,add}=setup()
 const m=add(3,17,0,10)
 steerCar(m,r)
 m.route=m.want=0
 m.b.velocity.x=2.7
 m.b.angularVelocity.y=1.2
 const before=steerCar(m,r)
 m.shock=1;m.shockSide=2.7;m.shockAt=r.t
 const stunned=steerCar(m,r)
 assert.ok(stunned.gas<before.gas*.4)
 assert.ok(stunned.steer>before.steer+.15)
 m.b.velocity.x=m.b.angularVelocity.y=m.shock=0
 const settled=steerCar(m,r)
 assert.ok(settled.gas>.85&&Math.abs(settled.steer)<.04)
})

test('a queue can unwind even when a driver is boxed in across a six-second boundary',()=>{
 const {r,add}=setup()
 let calls=0
 r.recover=()=>{calls++}
 const m=add(1,17,0,0),tail=add(4,11,0,0)
 m.last=m.s
 function run(seconds){
   for(let j=0;j<seconds/step;j++){
     r.t+=step;r.time+=step
     rescue(m,r)
   }
 }
 run(7.2)
 assert.equal(calls,0)
 assert.equal(m.reverses,0)
 place(tail,r.road.at(11,3.5),r.soil)
 run(.6)
 assert.ok(m.back>0)
 assert.equal(m.reverses,1)
 m.s+=5;m.b.velocity.z=-6
 run(2)
 assert.equal(m.jamTime,0)
 assert.equal(calls,0)
})

test('a spun car turns towards the open half of the road and rejoins under tyre power',()=>{
 const r=new Race({},false,0,true),m=r.hero
 for(const other of r.cars.splice(1))r.world.removeBody(other.b)
 const p=r.road.at(13,3.6)
 p.a+=Math.PI
 place(m,p,r.soil)
 Object.assign(m,{s:13,offset:3.6,line:3.6,want:3.6})
 let committed=false
 for(let j=0;j<11/step;j++){
   r.advance({gas:1})
   if(m.uTurn===1)committed=true
 }
 assert.ok(committed)
 assert.equal(m.rescues,0)
 assert.ok(m.s>24&&!m.wrong&&m.uTurn===0)
})
