import test from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'cannon-es'
import {Race} from '../src/race.js'
import {garage,lineup} from '../src/garage.js'
import {basin,freight} from '../src/course.js'
import {dockJumps,jumps} from '../src/soil.js'
import {place} from '../src/dynamics.js'
import {rescue,steerCar} from '../src/drivers.js'
import {drive} from '../src/tyres.js'
import {step} from '../src/config.js'

function pose(r,m,s,offset,speed){
  const q=r.road.at(s,offset)
  place(m,q,r.soil)
  Object.assign(m,{s,offset,line:offset,want:offset,route:null,until:0,back:0,stuck:0})
  m.b.velocity.set(speed*Math.sin(q.a),0,-speed*Math.cos(q.a))
  return m
}

// Decisions at the same instant, using the actual body lengths, velocities
// and lane offsets. Only the nominated vehicles are in the driver's view.
function traffic(dock=true){
  const r=new Race({},false,0,dock)
  const grid=r.cars
  r.time=3
  r.tick=Math.round((r.time+r.light)/step)
  r.cars=[]
  function add(id,s,x,v){
    const m=pose(r,grid[id],s,x,v)
    r.cars.push(m)
    return m
  }
  return {r,add}
}

test('selecting each model preserves the fleet and drives every physical hub',()=>{
  const types=['coupe','pickup','van','tractor']
  const launch={}
  for(const key of types){
    const type=garage.findIndex(g=>g.key===key)
    assert.ok(type>=0)
    const r=new Race({},false,type,true)
    assert.equal(r.hero.spec.key,key)
    assert.deepEqual(r.cars.map(m=>m.type).sort(),lineup.slice().sort())
    r.help=false
    for(let i=0;i<Math.round(2.08/step);i++)r.advance({gas:true})
    const frame=r.sample()
    for(const m of r.cars){
      const saved=frame.cars[m.id],n=m.spec.key==='tractor'?6:4
      assert.equal(m.b.mass,m.spec.kg)
      assert.equal(saved.type,m.type)
      assert.equal(m.spec.hubs.length,n)
      assert.equal(saved.spins.length,n)
      assert.equal(saved.susp.length,n)
      assert.ok(saved.susp.every(Number.isFinite))
      assert.ok(saved.spins.every(x=>x>0&&Number.isFinite(x)))
    }
    assert.equal(r.hero.contact,r.hero.spec.hubs.length)
    launch[key]=r.speed
  }
  assert.ok(launch.tractor>0&&launch.coupe>launch.tractor)
})

test('a matched frontal impulse damages the lighter car more than the tractor',()=>{
  const r=new Race()
  function hit(key){
    const m=r.cars.find(c=>c.spec.key===key)
    const [x,y,z]=m.spec.parts[0][0]
    const p=m.b.pointToWorldFrame(new Vec3(x,y-m.spec.cg,z))
    const j=m.b.vectorToWorldFrame(new Vec3(0,0,12500))
    r.impact(m,null,j.length(),p,j)
    for(let i=0;i<60;i++)m.frame.step(step)
    return m
  }
  const coupe=hit('coupe'),truck=hit('tractor')
  assert.ok(coupe.health<truck.health&&truck.health<1)
  assert.ok(coupe.engine>truck.engine&&truck.engine>0)
  assert.ok(coupe.frame.front>truck.frame.front)
})

test('concurrent freight and basin runs keep independent grids, terrain, navigation and lap seams',()=>{
  const west=new Race({},false,0,false),dock=new Race({},true,0,true)
  assert.equal(west.road,basin)
  assert.equal(dock.road,freight)
  assert.equal(dock.rush,false)
  assert.notEqual(west.path,dock.path)
  assert.notEqual(west.world,dock.world)
  for(const r of [dock,west]){
    assert.deepEqual(r.road.at(0),r.road.at(r.road.length))
    const s=r.road.length*.25,p=r.road.at(s),q=r.path.near(s)
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.5)
  }
  for(const [a,b,crest] of [[dock,west,dockJumps[0]],[west,dock,jumps[0]]]){
    const {x,z}=crest
    assert.ok(a.soil.height(x,z)>b.soil.height(x,z)+.5)
  }
  dock.soil.press(-24,20,3700,.5,.1,.1)
  assert.ok(dock.soil.depth(-24,20)>0)
  assert.equal(west.soil.depth(-24,20),0)
  for(let i=0;i<205;i++){
    dock.advance({gas:true})
    west.advance({gas:true})
  }
  for(const r of [dock,west]){
    pose(r,r.hero,r.road.length-.033,0,12)
    r.advance({gas:true})
    assert.equal(r.split.length,1)
    if(r===dock)assert.equal(west.split.length,0)
  }
})

test('a closing driver prepares a pass but brakes immediately at short range',()=>{
  function approach(distance){
    const {r,add}=traffic()
    const m=add(2,13,0,15)
    add(0,13+distance,0,3)
    const input=steerCar(m,r)
    return {m,input}
  }
  const far=approach(14),near=approach(6)
  assert.equal(far.m.action,'pass')
  assert.ok(Math.abs(far.m.route)>far.m.spec.w)
  assert.ok(near.m.aim<far.m.aim)
  assert.ok(near.input.brake>.5&&near.input.gas===0)
})

test('overtaking respects an occupied side and falls back to following when boxed in',()=>{
  for(const side of [-1,1,0]){
    const {r,add}=traffic()
    const m=add(2,13,0,15)
    add(0,21,0,2)
    if(side>=0)add(1,13,2.6,13)
    if(side<=0)add(3,13,-2.6,13)
    const command=steerCar(m,r)
    if(side){
      assert.equal(m.action,'pass')
      assert.ok(side*m.route< -2&&side*command.steer<0)
    }else{
      assert.equal(m.action,'follow')
      assert.ok(Math.abs(m.route)<.5)
      assert.ok(command.gas===0&&command.brake>.5)
    }
  }
})

test('crossing traffic is judged by arrival time on the other branch',()=>{
  function approach(lead){
    const {r,add}=traffic(false)
    // Compare manoeuvres below the van’s 14.5 m/s crest speed.
    const m=add(2,36.65,0,12)
    add(1,36.65+basin.length/2+lead,0,12)
    const input=steerCar(m,r)
    return {m,input}
  }
  const simultaneous=approach(0),cleared=approach(8)
  assert.equal(simultaneous.m.action,'yield')
  assert.ok(simultaneous.input.brake>0&&simultaneous.input.gas===0)
  assert.notEqual(cleared.m.action,'yield')
  assert.ok(cleared.input.gas>0&&cleared.input.brake===0)
})

test('unsticking checks the rear gap before and during reverse, including fast closing traffic',()=>{
  const {r,add}=traffic()
  const m=add(2,18,0,0),other=add(4,12,0,0)
  function attempt(){
    m.stuck=1
    rescue(m,r)
    drive(m,steerCar(m,r),r.soil,r.time)
    return m.reverse
  }
  assert.equal(attempt(),false,'stationary tractor close behind')
  pose(r,other,9,0,14)
  assert.equal(attempt(),false,'closing tractor still several metres away')
  pose(r,other,12,3.5,0)
  assert.equal(attempt(),true,'clear rear path with the tractor in the adjacent lane')
  assert.ok(m.back>0)
  pose(r,other,12,0,0)
  const brake=steerCar(m,r)
  drive(m,brake,r.soil,r.time)
  assert.equal(m.back,0)
  assert.equal(m.reverse,false)
  assert.ok(brake.brake>0&&brake.gas===0)
})

