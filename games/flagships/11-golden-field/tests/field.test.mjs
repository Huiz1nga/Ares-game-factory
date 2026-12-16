import test from 'node:test'
import assert from 'node:assert/strict'
import {mission,tick} from '../field/game.mjs'
const dt=1/120
for(const [label,pre,press] of [['opening counter',false,191],['counter after dash',true,346]]){
 test(label+' recovers without inheriting thrust, accepts movement and attack',()=>{
  const s=mission(1)
  let release,origin
  for(let i=0;i<press+354;i++){
   const responding=release&&i>release+6
   tick(s,{x:responding?-1:pre&&i<15?1:0,dash:pre&&i===12,guard:i===press,fire:!!responding},dt)
   for(const m of [s.p,...s.mobs])for(const key of ['x','y','z','vx','vz','step','a'])assert(Number.isFinite(m[key]),key+' step '+i)
   if(!release&&s.combo?.age>=.61){
    release=i;origin=s.p.x
    assert.equal(s.p.dash,0)
    assert.equal(s.p.rush,false)
    assert.equal(s.p.vx,0)
   }
  }
  assert.equal(s.counters,1)
  assert.ok(s.p.x<origin-3)
  assert.ok(s.hits>0)
 })
}
test('guard alone cannot trigger a cut',()=>{
 let s=mission(1)
 for(let i=0;i<240;i++)tick(s,{guard:i===0},dt)
 assert.equal(s.counters,0);assert.equal(s.blocks,0);assert.ok(s.p.hp<100)
})
import {upgrade} from '../field/game.mjs'
for(const route of [0,1])for(const hull of [80,100,140])for(const perk of [0,1]){
 test('route '+route+' / hull '+hull+' / perk '+perk+' can finish with a consistent receipt',()=>{
  const s=mission(route,hull)
  for(let n=0;n<120*90&&s.phase==='play';n++){
   const dir=Math.floor(n/120/1.75)%4
   tick(s,{fire:true,x:[1,0,-1,0][dir],z:[0,1,0,-1][dir],dash:n%495===100,dashHeld:n%495>100&&n%495<152},dt)
   if(s.phase==='upgrade')upgrade(s,perk)
  }
  assert.equal(s.phase,'won')
  assert.equal(s.kills,16)
  assert.equal(s.wrecks.length,s.kills)
  assert.equal(s.scars.length,s.kills)
  assert.ok(s.bits.some(b=>b.bounces>=3))
  const before=s.elapsed
  tick(s,{dash:true},dt)
  assert.equal(s.elapsed,before)
 })
}

import {pose} from '../field/halcyon.mjs'
const apart=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)
function dummy(z=2.7){
 const state=mission(1),m=state.mobs[0]
 state.mobs=[m];Object.assign(m,{x:0,z,stun:60,hp:1000,max:1000})
 return state
}
test('rendered lights and simulation sockets agree at all headings and poses',()=>{
 const {p}=mission()
 for(let i=0;i<81;i++){
  Object.assign(p,{a:i*.35,x:Math.sin(i),z:Math.cos(i),step:i,y:i%3===0?1.25:0,dash:i%7===0?.1:0,
   vx:Math.sin(i)*4,vz:Math.cos(i)*4,recoil:.078,guard:i%4===1?.23:0,focus:(i%10)/32,
   gunEnd:{x:6,y:1,z:5},look:{x:-6,y:1,z:5},brace:1,salvo:.31,
   cut:i%5===2?{index:i%3,life:.45,age:.022*(i%20),hitAt:.4}:null})
  const mesh=[]
  const a=pose(p,1,(x,y,z,w,h,d,col)=>mesh.push({x,y,z,col,w}))
  assert.deepEqual(a,pose(p,1))
  for(const [port,width,color] of [[a.cannon,.234,0x18dfff],[a.gun,.147,0x18dfff],...a.pods.map(v=>[v,.106,0xff9021]),...a.jets.map(v=>[v,.165,0xb9ffff])]){
   assert.ok(mesh.some(b=>b.col===color&&b.w===width&&apart(b,port)<.015))
  }
  for(const q of [a.gun,a.cannon,a.tip,...a.feet,...a.jets,...a.pods])assert.ok(Number.isFinite(q.x+q.y+q.z))
 }
})
test('the six indexed shots leave the moving rack in order while boosting',()=>{
 const s=dummy(10),seen=[]
 for(let i=0;i<92;i++){
  tick(s,{rockets:i===1,x:1,dash:i===9,dashHeld:i>8&&i<83},dt)
  for(const b of s.missiles)if(!seen.includes(b.idx)){
   const mesh=pose(s.p,s.t)
   assert.ok(apart(b.origin,mesh.pods[b.idx])<1e-7)
   assert.ok(apart(b.axis,mesh.podAxis)<1e-7)
   seen.push(b.idx)
  }
 }
 assert.deepEqual(seen,[0,1,2,3,4,5]);assert.equal(s.volleys,1)
 for(let j=0;j<168;j++)tick(s,{rockets:true},dt)
 assert.equal(s.volleys,1);assert.equal(s.missiles.length,0)
 assert.equal(s.mobs[0].hp,904)
})
test('charged shoulder shot crosses aligned units behind the target and spares the flank',()=>{
 const s=dummy(6),m=s.mobs[0]
 s.mobs.push({...m,z:10,x:.44},{...m,z:8,x:3})
 for(let n=0;n<50&&!s.rails;n++)tick(s,{rail:true},dt)
 const beam=s.fx.find(e=>e.type==='lance'),rig=pose(s.p,s.t)
 assert.equal(s.rails,1)
 assert.ok(apart(beam,rig.cannon)<1e-7)
 assert.ok(beam.end.z>9)
 assert.deepEqual(s.mobs.map(q=>q.hp),[952,952,1000])
 for(let n=0;n<45;n++)tick(s,{rail:true},dt)
 assert.equal(s.rails,1)
})
test('rifle pulse begins at the actual wrist weapon when strafing',()=>{
 for(const aim of [null,{x:1,z:0}]){
  const s=dummy(8)
  tick(s,{x:1,fire:true,aim},dt)
  assert.ok(apart(s.bolts[0].origin,pose(s.p,s.t).gun)<1e-7)
 }
})
test('blade contact drives damage, impact stops, knockback and cooldown bonus',()=>{
 for(const z of [1,1.5,2,2.7,3.4]){
  const s=dummy(z),m=s.mobs[0],sequence=[]
  s.p.railCD=s.p.podCD=4
  for(let i=0;i<212;i++){
   const before=s.swings
   tick(s,{fire:before<3},dt)
   if(i===4)assert.equal(m.hp,1000)
   if(before<s.swings){
    assert.ok(s.stop>0);assert.ok(m.flinch>0)
    assert.ok(s.p.cut.struck.has(m));sequence.push(m.hp)
   }
  }
  assert.deepEqual(sequence,[974,941,879]);assert.equal(s.links,1)
  assert.ok(s.p.railCD<1.5&&s.p.podCD<1.5)
  assert.ok(m.z>z+.94)
 }
})
test('a whiff and a cancelled wind-up cause no contact, reward or impact stop',()=>{
 for(let escape of [true,false]){
  const s=dummy(2.5),m=s.mobs[0]
  for(let i=0;i<75;i++){
   if(escape&&i===6)m.z=11
   tick(s,{fire:i===0,dash:!escape&&i===5,x:-1},dt)
   assert.equal(s.stop,0)
  }
  assert.equal(m.hp,1000);assert.equal(s.links,0);assert.equal(s.swings,0)
 }
})

test('close guards retain two silhouettes around centre and all four borders',()=>{
 let cases=0,near=5,projected=5
 for(const [x,z] of [[0,0],[21.92,16.96],[-21.85,-16.9],[-21.85,16.98],[21.99,-16.95]]){
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,X=x+Math.sin(a)*3.7,Z=z+Math.cos(a)*3.7
   if(Math.abs(X)>22||Math.abs(Z)>17)continue
   const s=mission(1),p=s.p,m=s.mobs[0]
   s.mobs=[m];Object.assign(p,{x,z});Object.assign(m,{x:X,z:Z,a:a+Math.PI,cd:0,dash:.23})
   for(let j=0;j<161;j++){
    tick(s,{guard:j===0,fire:j>99},dt)
    const dx=m.x-p.x,dz=m.z-p.z
    near=Math.min(near,Math.hypot(dx,dz))
    projected=Math.min(projected,Math.hypot(dx,dz*.6+p.y*.8))
    for(const actor of [p,m])assert.ok(Math.abs(actor.x)<=22&&Math.abs(actor.z)<=17)
   }
   assert.equal(s.counters,1);cases++
  }
 }
 console.log({cases,near,projected})
 assert.ok(cases>=48);assert.ok(near>2.90);assert.ok(projected>1.99)
})
test('pressing into a duelist keeps torso separation while allowing actual blade contact',()=>{
 for(const route of [0,1]){
  const s=mission(route)
  for(let j=0;j<2700&&s.phase==='play';j++){
   const p=s.p,foes=s.mobs.filter(m=>m.kind==='knight'),m=foes[0]||s.mobs[0]
   const a=m?Math.atan2(m.x-p.x,m.z-p.z):0
   tick(s,{x:Math.sin(a),z:Math.cos(a),fire:true,dash:j%323===203},dt)
   for(const f of foes)if(f.hp>0)assert.ok(Math.hypot(f.x-p.x,f.z-p.z)>2.88)
   if(s.phase==='upgrade')upgrade(s,0)
  }
  assert.ok(s.swings>=3)
 }
})
test('side-stepping the telegraphed thrust misses even at close range',()=>{
 const s=mission(1),m=s.mobs[0];s.mobs=[m]
 Object.assign(m,{z:1.69,x:-2.7,a:Math.PI/2,dash:.14})
 for(let i=0;i<19;i++)tick(s,{},dt)
 assert.equal(s.p.hp,100)
})


function parryTrial(frames,attackAt=Infinity){
 const s=mission(1),swings=[]
 let touch,cut,done
 for(let i=0;i<630;i++){
   const count=s.swings
   tick(s,{guard:i===185,guardHeld:i>=185&&(touch===undefined||i<touch+frames),fire:i>=attackAt},dt)
   if(s.combo)touch??=i
   if(s.combo?.cut)cut??=i
   if(touch!==undefined&&!s.combo)done??=i
   if(s.swings>count)swings.push(i)
   for(const m of [s.p,...s.mobs])assert([m.x,m.y,m.z,m.a].every(Number.isFinite))
 }
 assert(done>cut&&cut>touch)
 assert.equal(s.p.bracing,0)
 return {delay:(cut-touch)*dt,swings,done}
}
test('tap, release and full hold give distinct counter timing without extending a released guard',()=>{
 const quick=parryTrial(0),partial=parryTrial(35),long=parryTrial(110),early=parryTrial(150,241)
 assert(Math.abs(quick.delay-.53)<dt)
 assert(Math.abs(long.delay-1.1)<dt)
 assert(partial.delay>quick.delay&&partial.delay<long.delay)
 assert(early.delay>quick.delay&&early.delay<long.delay)
 assert(early.swings.length>0)
})
test('first pursuit after a braced counter closes the gap with three strikes',()=>{
 const {swings,done}=parryTrial(110,426)
 assert(swings.length>=3)
 const [a,b,c]=swings
 assert(a>done&&(a-done)*dt<.2)
 assert(Math.abs((b-a)*dt-.30)<.025)
 assert(Math.abs((c-b)*dt-1/3)<.025)
})

test('side change stays close to the ground and braces before the hit',()=>{
 const s=mission(1)
 let high=0,contact,plant,hit
 for(let i=0;i<450;i++){
  tick(s,{guard:i===185,guardHeld:i>=185&&i<292},dt)
  if(s.combo)contact??=i
  if(s.combo?.planted)plant??=i
  if(s.combo?.cut)hit??=i
  high=Math.max(high,s.p.y)
  if(s.p.rush){
   const ankle=Math.min(...pose(s.p,s.t).feet.map(q=>q.y))
   assert(ankle<.263)
  }
 }
 assert(high>0&&high<.08)
 assert(plant>contact&&hit-plant>=26)
 assert.equal(s.p.plant,0)
 assert.equal(s.p.rush,false)
 assert.equal(s.p.slide<1e-8,true)
})
test('flight coasts into one landing, reverse input brakes and a tap is still short',()=>{
 const trial=(long,reverse)=>{
  const s=mission(0),p=s.p
  let high=0,exhaust=false,start,run,travel,stop,landing=0
  for(let i=0;i<160;i++){
   const input=i<84?-1:reverse?1:0
   tick(s,{x:input,z:input,dash:i===0,dashHeld:long&&i<84},dt)
   high=Math.max(high,p.y)
   exhaust ||= p.wash?.length>2
   landing+=s.sounds.filter(e=>e.type==='land').length
   s.sounds.length=0
   if(i===83)start=[p.x,p.z]
   if(i===102)run=-(p.vx+p.vz)
   if(i===113)travel=Math.hypot(p.x-start[0],p.z-start[1])
   if(i===143)stop=Math.hypot(p.vx,p.vz)
  }
  assert.equal(landing,1)
  return {high,run,travel,stop,exhaust}
 }
 const air=trial(true,false),turn=trial(true,true),tap=trial(false,false)
 assert(air.high<.81&&air.high>.60&&air.exhaust)
 assert(air.travel>1.2&&air.travel<1.55&&air.stop<.15)
 assert(turn.run<0&&air.run>0)
 assert(tap.high<.2&&!tap.exhaust&&tap.travel<.4)
})
test('directional impact reacts during hit-stop, then clears without a second hit',()=>{
 const s=dummy(3.1)
 for(let i=0;i<38&&!s.strike;i++)tick(s,{fire:true},dt)
 const moment=s.t,x=s.p.x,z=s.p.z,hit=s.strike
 assert.equal(hit.target,s.mobs[0])
 assert(Number.isFinite(hit.spot.y))
 tick(s,{},dt)
 assert(hit.age>0&&s.stop>0)
 assert.equal(s.t,moment)
 assert.equal(s.p.x,x);assert.equal(s.p.z,z)
 for(let i=0;i<34;i++)tick(s,{},dt)
 assert.equal(s.strike,null)
 assert.equal(s.swings,1)
})

test('the blue trail retains the pose captured at each ground crossing sample',()=>{
 const s=mission(1),seen=new Map()
 for(let i=0;i<450;i++){
  tick(s,{guard:i===185,guardHeld:i>184&&i<286},dt)
  for(const e of s.combo?.echoes??[]){
   assert.notEqual(e.body,s.p)
   const q=pose(e.body,e.time)
   assert.deepEqual(q.feet,e.feet)
   assert.deepEqual(q.eye,e.eye)
   assert.deepEqual(q.tip,e.tip)
   const snapshot=[e.body.x,e.body.y,e.body.z,e.body.a]
   if(!seen.has(e.born))seen.set(e.born,snapshot)
   assert.deepEqual(snapshot,seen.get(e.born))
  }
 }
 assert(seen.size>=5)
 const list=Array.from(seen.values())
 assert(Math.abs(list[0][0]-list.at(-1)[0])>4)
 assert.equal(s.combo,null)
})
test('a finishing cut holds the struck unit for recoil and produces just one wreck',()=>{
 const s=dummy(3.1),m=s.mobs[0]
 m.hp=100
 for(let i=0;i<235&&!s.strike?.breaking;i++)tick(s,{fire:true},dt)
 assert.equal(s.strike?.breaking,true)
 assert.equal(s.strike.target,m)
 assert(s.strike.heavy&&s.stop>0&&m.hp<=0)
 assert.equal(s.mobs.includes(m),false)
 assert.equal(s.wrecks.length,0)
 const start=m.flinch
 for(let i=0;i<6;i++)tick(s,{},dt)
 assert(m.flinch<start)
 assert.equal(s.wrecks.length,0)
 for(let i=0;i<80;i++)tick(s,{},dt)
 assert.equal(s.kills,1)
 assert.equal(s.wrecks.length,1)
 assert.equal(s.scars.length,1)
 assert.equal(s.strike,null)
})
test('the low wake follows the tip in world space across different bearings',()=>{
 for(const a of [0,1.22,-1.65,3.08]){
  const s=dummy(3.05),p=s.p
  Object.assign(s.mobs[0],{x:3.05*Math.sin(a),z:3.05*Math.cos(a)})
  let n=0
  for(let i=0;i<57;i++){
   tick(s,{fire:i<15},dt)
   if(!p.cut)continue
   const q=p.cut.trail.at(-1)
   const {furrow:f,end:e}=q
   assert(Number.isFinite(f.x+f.z+f.y))
   assert(Math.abs((f.x-p.x)*(e.z-p.z)-(f.z-p.z)*(e.x-p.x))<1e-6)
   assert(Math.hypot(f.x-p.x,f.z-p.z)<=2.211)
   n++
  }
  assert(n>20&&s.swings===1)
 }
})
