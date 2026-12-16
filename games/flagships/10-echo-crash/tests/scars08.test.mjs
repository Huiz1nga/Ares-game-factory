import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,CubeTexture} from 'three'
import {garage} from '../src/garage.js'
import {Structure} from '../src/structure.js'
import {material} from '../src/geo.js'
import {classics} from '../src/cars3d.js'
import {strikeList,finishDamage} from '../src/scars.js'

test('scrapes accumulate locally, reject future strikes and fit the uniform budget',()=>{
 const log=[{x:.9,y:.61,z:1,d:.23,t:2},{x:.83,y:.67,z:.97,d:.41,t:3},{x:-.9,y:.61,z:1,d:.66,t:4}]
 const original=structuredClone(log)
 const merged=strikeList(log,3,3)
 assert.equal(merged.length,1)
 assert.ok(merged[0].d>.41&&merged[0].d<.64)
 assert.deepEqual(strikeList(log,1),[log[0]])
 assert.deepEqual(log,original)
 const hits=Array.from({length:18},(_,i)=>({x:i%2-.5,y:.4,z:Math.floor(i/2)*.5-2,d:(i+1)/18,t:i}))
 const chosen=strikeList(hits,18)
 assert.equal(chosen.length,12)
 assert.equal(chosen[0].d,1)
 assert.equal(chosen.at(-1).d,7/18)
})

test('a broken panel remembers only impacts taken on the car and replays reset on new races',()=>{
 const paint=finishDamage(),shader={uniforms:{},fragmentShader:''}
 paint.compile(shader)
 const {scarCount,scars}=shader.uniforms
 const log=[{x:-.91,y:.49,z:0,d:.29,t:2},{x:.8,y:.53,z:1.27,d:.72,t:3}]
 paint.update(log,2,2.5)
 assert.equal(scarCount.value,1)
 assert.equal(scars.value[0].x,-.91)
 paint.update(log,2)
 assert.equal(scarCount.value,2)
 paint.update(log,0)
 assert.equal(scarCount.value,0)
 paint.update(log,1)
 paint.update([log[1]],1)
 assert.equal(scars.value[0].x,.8)
})

test('rear tandem wheel leaves the chassis, uses the rigid body pose, despawns and reattaches on seek',()=>{
 const spec=garage[3],base={id:0,type:3,spec,damage:[],dropped:[]}
 const draw=classics(new Scene(),material(null,'auto'),{cars:[base]},null,{target:{texture:new CubeTexture()}})
 const h=spec.hubs.map(()=>0)
 const o={x:12,y:0,z:15,q:[0,0,0,1],a:0,ground:0,spins:h,susp:h,toe:h,hubs:h.slice(),mud:0,frame:new Structure(spec).frame(),d:1,loss:0}
 const cars=[{...base,damage:[{x:.82,y:.38,z:1.1,d:.4,t:1}]}]
 const frame={cars:[o],pieces:[]}
 draw(frame,cars)
 const chassis=draw.group.children[0]
 const countVisible=()=>chassis.children.filter(c=>c.visible).length
 assert.equal(countVisible(),1+h.length)
 const index=5,pose={id:0,index:index+4,x:7,y:.73,z:8,q:[.6,0,0,.8]}
 const wheel=chassis.children.find(c=>c.position.x===spec.hubs[index][0]&&c.position.z===spec.hubs[index][1]&&c.visible)
 o.hubs[index]=.73
 draw(frame,cars)
 assert.ok(Math.abs(wheel.rotation.z)>.13)
 o.hubs[index]=1
 frame.pieces.push(pose)
 draw(frame,cars)
 assert.equal(wheel.parent,draw.group)
 assert.deepEqual(wheel.position.toArray(),[7,.73,8])
 assert.deepEqual(wheel.quaternion.toArray(),pose.q)
 assert.equal(countVisible(),1+h.length)
 frame.pieces=[]
 draw(frame,cars)
 assert.ok(!wheel.visible)
 o.hubs[index]=0
 draw(frame,cars)
 assert.equal(wheel.parent,chassis)
 assert.ok(wheel.visible)
 assert.equal(countVisible(),1+h.length)
})
