import test from 'node:test'
import assert from 'node:assert/strict'
import {Race} from '../src/race.js'
import {place} from '../src/dynamics.js'
import {escapeControl,blockedBehind,rescue} from '../src/escape.js'
import {step} from '../src/config.js'

test('rear clearance follows the actual yawed footprint, not the other car’s lap coordinate',()=>{
 const r=new Race({},false,0,true),[m,o]=r.cars
 r.cars=[m,o]
 place(m,r.road.at(22),r.soil)
 const p=r.road.at(17.6,3.21)
 place(o,p,r.soil)
 assert.equal(blockedBehind(m,r),false)
 o.s+=r.road.length/2
 p.a+=Math.PI/2
 place(o,p,r.soil)
 assert.equal(blockedBehind(m,r),true)
})

test('a blocked nose lifts off while the car ahead makes room, without body or lap edits',()=>{
 const r=new Race({},false,0,true),[m,o]=r.cars
 r.cars=[m,o]
 r.time=3
 place(m,r.road.at(15),r.soil)
 place(o,r.road.at(20.3),r.soil)
 Object.assign(m,{stuck:.42,s:15,offset:0})
 const pos=m.b.position.toArray()
 const cmd=escapeControl(m,r)
 assert.equal(cmd.gas,0)
 assert.ok(cmd.brake>0)
 assert.deepEqual(m.b.position.toArray(),pos)
 assert.equal(m.s,15)
 m.stuck=1
 rescue(m,r)
 assert.ok(m.back>0)
 assert.equal(escapeControl(m,r).brake,1)
 assert.deepEqual(m.b.position.toArray(),pos)
 assert.equal(m.s,15)
})

test('a three-car pileup between the freight barriers drives clear under tyre power',()=>{
 const r=new Race({},false,0,true)
 const convoy=[r.hero,r.cars[2],r.cars[3]]
 for(const m of r.cars)if(!convoy.includes(m))r.world.removeBody(m.b)
 r.cars=convoy
 const a=-1.34
 let d=0,last
 for(const m of convoy){
   if(last)d+=(last.spec.l+m.spec.l)*.5+.05
   last=m
   const s=20-d*Math.cos(a)
   const x=-r.road.halfWidth+Math.sin(-a)*(r.hero.spec.l/2)+Math.cos(a)*r.hero.spec.w*.5+.26-d*Math.sin(a)
   const q=r.road.at(s,x)
   q.a=a
   place(m,q,r.soil)
   Object.assign(m,{s,offset:x,line:x,want:x,route:null})
 }
 for(let i=0;i<13.5/step;i++)r.advance({gas:true})
 assert.ok(convoy.some(m=>m.reverses>0))
 for(const m of convoy){
   assert.equal(m.rescues,0)
   assert.ok(m.s>26,'car '+m.id+' still stuck at '+m.s)
 }
})
