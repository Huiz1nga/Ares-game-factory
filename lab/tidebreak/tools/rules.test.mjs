import test from 'node:test'
import assert from 'node:assert/strict'
import {createRun,dt,options,validRules,docks} from '../play/loop.mjs'
import {readFile} from 'node:fs/promises'
const preset=JSON.parse(await readFile(new URL('../play/rules.json',import.meta.url),'utf8'))
test('settings are coherent, bounded and reject unknown keys',()=>{
  assert.deepEqual(preset,options);assert.deepEqual(validRules({}),preset)
  for(const key of [[],null,123,'',true,{mode:'squad'},{sky:'late'},{hull:'80'},{hull:141},{hull:81},{hull:70},{chargeMs:100},{chargeMs:1200},{chargeMs:1250},{chargeMs:560},{extras:0},{mode:''},{chargeMs:NaN},{chargeMs:Infinity}])assert.equal(validRules(key),null)
  let count=0
  for(const mode of ['duel','valley'])for(const sky of ['sunrise','dusk'])for(let hull=80;hull<=140;hull+=10)for(let chargeMs=550;chargeMs<=1150;chargeMs+=50){
    const cfg={mode,sky,hull,chargeMs};const {s}=createRun(cfg)
    assert.deepEqual(s.rules,cfg);assert.equal(s.hero.max,hull);assert.equal(s.mobs.some(m=>m.type==='rival'),mode==='duel')
    count++
  }
  assert.equal(count,364)
})
function run(mode,policy,max=60*70){
  const r=createRun({mode}),events=[]
  for(let i=0;i<max&&r.s.phase==='fight';i++){
    r.step(policy(i,r.s));events.push(...r.s.events.splice(0))
    assert.ok(Math.hypot(r.s.hero.x,r.s.hero.z)<17.101)
  }
  return {r,s:r.s,events}
}
test('neither inaction nor permanently holding the key wins a fight',()=>{
  for(const mode of ['valley','duel'])for(const fire of [true,false]){
    const {s}=run(mode,()=>({fire}))
    assert.equal(s.beacons,0);assert.equal(s.phase,'lost');assert.equal(s.releases,0);assert.equal(s.hero.hp,0)
    if(mode==='valley'&&fire)assert.equal(s.kills,4)
  }
})
test('charged release breaks a shield, chains between enemies and stops counting after clearing',()=>{
  const {r,s,events}=run('valley',i=>({fire:i%66<57}))
  assert.equal(s.phase,'dock');assert.ok(s.breaks>0);assert.ok(s.chains>=2)
  assert.ok(events.some(e=>e.type==='shatter'))
  const releases=s.releases
  for(let i=0;i<300;i++)r.step({fire:i%66<57})
  assert.equal(s.releases,releases);assert.equal(s.beacons,0)
  for(let i=0;i<160&&s.phase==='dock';i++){
    const dx=docks[0].x-s.hero.x,dz=docks[0].z-s.hero.z
    r.step(Math.hypot(dx,dz)>1.4?{x:dx,z:dz}:{})
  }
  assert.equal(s.phase,'upgrade');assert.equal(s.beacons,1)
  assert.equal(r.choose(2),false);assert.equal(r.choose(0),true)
  assert.equal(r.choose(1),false);assert.equal(s.stage,1);assert.equal(s.perks[0],'prism')
})
test('countering works on its own; no hidden automatic input is needed',()=>{
  const {s}=run('valley',i=>({guard:i%169===151}))
  assert.equal(s.phase,'dock');assert.equal(s.releases,0);assert.ok(s.parries>0)
})
test('short boost and held glide take different paths and settle correctly',()=>{
  const a=createRun(),b=createRun()
  for(let i=0;i<36;i++){a.step({x:1,dash:i===0});b.step({x:1,dash:i===0,dashHeld:true})}
  assert.ok(b.s.hero.hover>.9);assert.ok(b.s.hero.x>a.s.hero.x)
  for(let i=0;i<100;i++)b.step({})
  assert.ok(b.s.hero.hover<.001)
})
test('a duel has telegraphs, an accelerated phase and a solo outcome',()=>{
  const {s,events,r}=run('duel',(i,s)=>({fire:i%64<55,x:Math.round(Math.sin(i/47))}))
  assert.equal(s.phase,'won');assert.equal(s.kills,1);assert.equal(s.beacons,0);assert.ok(s.dodges>0)
  for(const key of ['rivalDash','lance','windup','shift','shatter','won'])assert.ok(events.some(e=>e.type===key),key)
  const result=JSON.stringify(s);for(let n=0;n<120;n++)r.step({fire:true,dash:true})
  assert.equal(JSON.stringify(s),result);assert.equal(dt,1/60)
})
test('same recipe and same input produce the same receipts',()=>{
  const f=()=>run('duel',i=>({fire:i%64<55,x:Math.round(Math.sin(i/47)),guard:i%134===3}))
  assert.deepEqual(f().s,f().s)
})
