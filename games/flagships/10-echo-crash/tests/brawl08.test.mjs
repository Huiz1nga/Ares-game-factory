import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Race} from '../src/race.js'
import {oval} from '../src/course.js'
import {Vec3} from 'cannon-es'
import {wheelName} from '../src/damagehud.js'

const rolling=model=>new Race({},false,model,2,true)
test('the banked circuit joins cleanly and rolls three abreast at speed with all four classes',()=>{
 for(const d of [0,41,oval.length/2,oval.length-5]){
  const a=oval.at(d-.02,5),b=oval.at(d+.02,5)
  assert.ok(Math.hypot(b.x-a.x,b.z-a.z)<.041)
 }
 const r=rolling(1)
 assert.equal(new Set(r.cars.map(m=>m.type)).size,4)
 for(let k=0;k<199;k++)r.advance({gas:true})
 assert.ok(r.speed*3.6>85&&r.speed*3.6<91)
 assert.equal(r.hero.health,1)
 assert.ok(!r.count)
 assert.equal(wheelName(4,6),'左后')
 assert.equal(wheelName(3,6),'右中')
})
test('connected contacts count once per vehicle and do not combine distant pileups',()=>{
 const r=rolling(1)
 const hit=(a,b)=>{
   const m=r.cars[a],p=m.b.pointToWorldFrame(new Vec3(-1,0,-1.58))
   r.t+=.2
   r.impact(m,r.cars[b],3100,p,new Vec3(3100,0,0))
 }
 hit(4,6);hit(0,2)
 assert.equal(r.chain,0)
 hit(2,1);assert.equal(r.chain,3)
 hit(0,1);assert.equal(r.chain,3)
 assert.ok(r.hero.health<.91)
 const before=r.hero.health
 for(let i=0;i<6;i++)hit(0,2)
 assert.equal(r.count,8)
 assert.ok(r.hero.health<before&&r.hero.health<.8)
 assert.ok(r.hero.sector[2]>0)
})
test('a destroyed steering axle retires the car but the wreck remains solid and cannot respawn',()=>{
 const r=rolling(0),m=r.cars[2]
 m.hubs[0]=m.hubs[1]=1
 m.hubEvent={i:1,t:1.65,lost:true}
 for(let i=0;i<225;i++)r.advance({gas:true})
 assert.ok(m.retired)
 assert.equal(m.health,0)
 assert.equal(m.b.world,r.world)
 assert.equal(r.recover(m),false)
 assert.equal(m.rescues,0)
 assert.equal(r.sample().cars[2].retired,m.retired)
 assert.equal(r.rig.scrap.filter(d=>d.id===2&&d.index>=4).length,2)
})
test('full assisted run has independently recorded side impacts, vehicle failures and passing actions',()=>{
 const r=rolling(1)
 let longest=0
 while(!r.finished){
    r.advance({gas:true})
    for(const m of r.cars)if(!m.retired&&!m.win)longest=Math.max(longest,m.jamTime||0)
 }
 assert.ok(r.hero.win&&r.split.length===3)
 assert.ok(r.count>=3&&r.sideHits>0&&r.hero.health<.94)
 assert.ok(r.chain>=3&&r.cars.some(m=>m.id&&m.decisions.lean&&m.decisions.pass))
 assert.ok(r.cars.some(m=>m.hubEvent))
 assert.ok(longest<23)
 assert.ok(r.cars.every(m=>m.rescues<4))
})
