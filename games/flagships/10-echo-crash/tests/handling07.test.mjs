import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handling,rearEnd} from '../tools/handling.mjs'
import {Race} from '../src/race.js'
test('uncapped hardpack launch, steering and stopping distance depend on the chassis',()=>{
 const cars=[0,1,2,3].map(handling)
 for(let i=1;i<cars.length;i++){
  assert.ok(cars[i-1].zero60>0&&cars[i-1].zero60<cars[i].zero60)
  assert.ok(cars[i-1].brake60<cars[i].brake60)
  assert.ok(cars[i-1].yawDeg>cars[i].yawDeg)
 }
 assert.ok(cars[3].brake60>cars[0].brake60*1.29)
 assert.ok(cars[3].zero60>1.5*cars[0].zero60)
})
test('reversing who strikes whom reverses the residual speed and panel loss, with small longitudinal momentum error',()=>{
 const a=rearEnd(3,0),b=rearEnd(0,3)
 for(const p of [a,b]){
   assert.ok(Math.abs(p.momentumRatio-1)<.02)
   assert.ok(p.impulse>15000)
 }
 assert.ok(a.afterKmh[0]>36&&a.afterKmh[1]>45)
 assert.ok(b.afterKmh[0]<9&&b.afterKmh[1]<19)
 assert.ok(a.crushCm[1]>a.crushCm[0]*3&&b.crushCm[0]>b.crushCm[1]*3)
 assert.ok(a.panels[0]===0&&a.panels[1]===10)
 assert.ok(b.panels[0]===5&&b.panels[1]===0)
})
test('rolling freight starts on the timing line with eight separated cars and no earned distance',()=>{
 for(let type=0;type<4;type++){
  const r=new Race({},false,type,true,true)
  assert.equal(r.hero.s,0)
  assert.ok(r.rank>1&&r.rank<8)
  assert.deepEqual(new Set(r.cars.map(m=>m.type)),new Set([0,1,2,3]))
  for(let i=0;i<202;i++)r.advance({gas:true})
  assert.ok(r.cars.every(m=>m.b.velocity.length()>10&&m.b.velocity.length()<12))
  assert.equal(r.hits.length,0)
  assert.ok(!r.split.length)
 }
})
