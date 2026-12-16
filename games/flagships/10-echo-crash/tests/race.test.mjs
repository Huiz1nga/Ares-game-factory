import test from 'node:test'
import assert from 'node:assert/strict'
import {Vec3} from 'cannon-es'
import {Race} from '../src/race.js'
import {at,length,surface} from '../src/course.js'
import {CG,place} from '../src/dynamics.js'
import {step} from '../src/config.js'
import {jumps} from '../src/soil.js'

const frames=(r,n,i)=>{for(let j=0;j<n;j++)r.advance(i)}
function start(r,id,s,speed=0,line=0,backwards=false){
  const m=r.cars[id],q=at(s,line)
  if(backwards)q.a+=Math.PI
  m.s=s
  place(m,q,r.soil)
  m.b.velocity.set(Math.sin(q.a)*speed,0,-Math.cos(q.a)*speed)
}
// Keep the real ground and rails. Remove traffic for a repeatable approach.
function isolated(n=1){
  const r=new Race()
  for(const m of r.cars.splice(n))r.world.removeBody(m.b)
  frames(r,199,{gas:true})
  r.help=false
  return r
}

test('8-shaped course is closed and both crossing paths retain their local arc',()=>{
  assert.deepEqual(at(0),at(length))
  assert.equal(surface(0,32),2)
  const r=new Race()
  frames(r,240,{})
  assert.equal(r.t,0)
  assert.equal(r.rank,8)
  frames(r,230,{gas:true})
  for(const s of [46.7,46.7+length*.5]){
    start(r,0,s)
    r.advance()
    assert.ok(Math.abs(r.hero.s-s)<.15)
  }
})

test('reverse never advances laps and recovery does not repair the engine or suspension',()=>{
  const r=new Race()
  frames(r,500,{brake:true})
  assert.equal(r.sample().cars[0].gear,'R')
  const h=r.hero
  assert.ok(h.s<0)
  const pt=h.b.pointToWorldFrame(new Vec3(.92,.49-CG,-1.53))
  const impulse=h.b.vectorToWorldFrame(new Vec3(-10000,0,7500))
  r.impact(h,null,impulse.length(),pt,impulse)
  frames(r,48,{})
  assert.ok(h.engine>0&&h.pull>0&&h.wear[1]>h.wear[0])
  const before=[h.health,h.engine,h.pull,...h.wear,h.frame.frame()]
  assert.ok(r.recover())
  assert.deepEqual([h.health,h.engine,h.pull,...h.wear,h.frame.frame()],before)
  assert.equal(r.recover(),false)
  assert.equal(r.split.length,0)
})

test('separate finish times for two cars crossing within the same 1/120s',()=>{
  const r=new Race()
  frames(r,223,{gas:true})
  start(r,0,length*3-.024,13,-1.68)
  start(r,1,length*3-.006,13,1.68)
  r.advance({gas:true})
  assert.equal(r.rank,2)
  const gap=r.hero.win-r.cars[1].win
  assert.ok(r.finished&&r.cars[1].win>0&&gap>0&&gap<=step)
})

test('real fixed-step race covers all ground types, finishes and preserves the replay',()=>{
  const r=new Race(),ids=new Set()
  for(let j=0;j<Math.ceil(168/step)&&!r.finished;j++){
    r.advance({gas:true})
    ids.add(r.hero.surface)
  }
  assert.ok(r.finished&&r.hero.win,`W-only run stopped at ${r.hero.s.toFixed(1)} / ${(3*length).toFixed(1)} m, t=${r.t.toFixed(2)} s, rank=${r.rank}`)
  assert.equal(r.split.length,3)
  assert.deepEqual(ids,new Set([0,1,2,3]))
  assert.ok(r.count>0&&r.hero.health<1)
  assert.equal(r.sample().lap,3)
  assert.ok(r.sample(r.t-4).t<r.t-3.9)
  assert.equal(r.sample().t,r.t)
  assert.ok(r.cars.every(c=>[c.s,...c.b.position.toArray(),...c.b.quaternion.toArray()].every(Number.isFinite)))
})

test('a recovery over the start seam preserves the credited lap',()=>{
  const r=new Race()
  frames(r,222,{gas:true})
  start(r,0,length+.27)
  r.advance({gas:true})
  assert.ok(r.recover())
  frames(r,4,{})
  assert.equal(r.sample().lap,2)
  assert.equal(r.split.length,1)
})

test('opposing cars crush their collision shapes and shed independent, replayable parts',()=>{
  const r=isolated(2)
  start(r,0,10,16)
  start(r,1,17,16,0,true)
  const nose=m=>m.b.shapeOffsets[1].z-m.b.shapes[1].halfExtents.z
  const original=r.cars.map(nose),before=r.sample()
  frames(r,80,{})
  assert.ok(r.count>0)
  for(const m of r.cars){
    assert.ok(m.frame.front>.1&&m.frame.broken>0)
    assert.ok(Math.abs(nose(m)-original[m.id]-m.frame.front*m.spec.scale[2])<.02)
    assert.equal(m.loss&5,5)
    for(const index of [0,2]){
      const pieces=r.rig.scrap.filter(d=>d.id===m.id&&d.index===index)
      assert.equal(pieces.length,1)
      const detached=pieces[0].b
      assert.ok(detached.world===r.world&&detached.mass>0&&detached!==m.b)
      assert.ok(detached.position.distanceTo(m.b.position)>1)
    }
  }
  assert.equal(before.pieces.length,0)
  assert.equal(before.cars[0].loss,0)
  const after=r.sample()
  assert.ok(after.pieces.length>=4)
  assert.equal(after.cars[0].loss&5,5)
  const first=r.tape.find(f=>f.pieces.length)
  const {id,index,x,y,z}=first.pieces[0]
  frames(r,14,{})
  const piece=r.sample(first.t+.11).pieces.find(o=>o.id===id&&o.index===index)
  assert.ok(Math.hypot(piece.x-x,piece.y-y,piece.z-z)>.01)
  assert.equal(r.sample(first.t).pieces[0].y,y)
})

test('loaded tyres leave four tracks and airborne wheels stop pressing the soil',()=>{
  const r=isolated()
  start(r,0,3,13)
  const b=r.hero.b,patches=[]
  for(const z of [-1.43,1.43])for(const x of [-.845,.845]){
    const p=b.pointToWorldFrame(new Vec3(x,-CG,z))
    patches.push([p.x,p.z,r.soil.height(p.x,p.z)])
  }
  r.advance()
  assert.equal(r.hero.contact,4)
  for(const [x,z,initial] of patches)assert.ok(r.soil.height(x,z)<initial-.0005)
  b.position.y+=4
  b.aabbNeedsUpdate=true
  const seq=r.soil.seq
  frames(r,12,{gas:true})
  assert.equal(r.hero.contact,0)
  assert.equal(r.soil.seq,seq)
})

test('both crests launch an unassisted car and suspension reloads on landing',()=>{
  assert.ok(jumps.length>=2)
  for(const jump of jumps){
    const r=isolated()
    start(r,0,jump.s-13,22)
    let height=0
    for(let j=0;j<360&&!r.landing;j++){
      r.advance({gas:true})
      const h=r.hero,p=h.b.position
      if(!h.contact)height=Math.max(height,p.y-CG-r.soil.height(p.x,p.z))
    }
    assert.ok(height>.65&&r.landing?.air>.25,`no jump at ${jump.s} m`)
    assert.ok(r.hero.contact>0&&r.hero.s>jump.s)
  }
})

test('taking the high outside lip rolls the car and crushes the roof on impact',()=>{
  const r=isolated()
  // Put only the outside tyre pair on the rising edge of the kicker.
  start(r,0,jumps[0].s-13,22,-4.45)
  let minUp=1
  for(let j=0;j<560;j++){
    r.advance({gas:true})
    minUp=Math.min(minUp,r.hero.up)
  }
  assert.ok(r.rolls>=1&&minUp<-.8)
  assert.ok(r.hero.frame.roof>.01)
  assert.ok(r.recover())
  frames(r,4,{})
  assert.ok(r.hero.up>.9&&r.hero.frame.roof>.01)
})
test('crossing start uses two live grids and preserves independent wreckage on recovery',()=>{
  const r=new Race({},true,2),m=r.hero
  frames(r,790,{gas:true})
  assert.ok(r.rolls>=1&&m.frame.broken>0&&m.loss&1&&m.loss&4)
  assert.ok(r.hits.some(h=>h.direct&&h.b!=null&&h.j>5100))
  const fresh=r.sample(2).cars[0],hit=r.sample()
  assert.equal(fresh.loss,0)
  assert.ok(hit.pieces.some(p=>p.id===0&&Math.hypot(p.x-hit.cars[0].x,p.z-hit.cars[0].z)>1))
  const loss=m.loss
  assert.ok(r.recover())
  frames(r,240,{gas:true})
  assert.equal(m.loss,loss)
  assert.ok(m.health<1&&m.up>.9)
})
