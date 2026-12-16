// Local 60 Hz rehearsal. Only normal inputs enter the real scene.
// Sample the advice five times a second unless testing an exact release.
import assert from 'node:assert/strict'
import {createScene} from '../../../production/forge/traverse/index.mjs'
import {trailGuide} from './index.mjs'
const patterns=['sweep','switch','pulse'],feels=['snap','flow','weight']
const base={engine:'traverse',world:'ink',seed:274,feel:'weight',target:7,difficulty:'hard'}
const buttons=h=>Object.fromEntries(h.keys.map(k=>[k,true]))
const distance=(s,p)=>Math.hypot(s.x-p.x,s.z-p.z)
const atLamp=s=>distance(s,s.next.goal)
const round=x=>+x.toFixed(2)
function run(c,shortcuts=0,dash=false){
  const g=createScene(c)
  let s=g.snapshot(),cmd={},lit=0,first=null,water=null,low=false
  const initial=s
  if(!shortcuts)sides.add(trailGuide(s).keys.at(-1))
  for(let t=0;t<4200&&s.status==='playing';t++){
    if(t%12===0){
      const guide=trailGuide(s,s.score<shortcuts?'near':'spring')
      cmd=buttons(guide)
      low||=guide.cost.includes('油少')
      if(t===0&&dash)cmd.action=true
    }
    g.step(1/60,cmd)
    const a=s
    s=g.snapshot()
    if(!water&&s.visited)water={tick:s.tick,spent:round(s.spent)}
    if(s.score!==a.score){
      assert.ok(a.charging>0&&atLamp(a)<=a.capture)
      lit++
      first??={tick:s.tick,fuel:round(s.fuel),spent:round(s.spent)}
    }
  }
  assert.equal(lit,s.score)
  if(s.status!=='playing')assert.equal(trailGuide(s),null)
  g.reset()
  assert.deepEqual(g.snapshot(),initial)
  return {status:s.status,score:s.score,visited:s.visited,tick:s.tick,first,water,low}
}

const failed=[],sides=new Set()
let total=0
for(const [world,seed] of [['ink',274],['dusk',17],['neon',3097],['alpine',9987]])
for(const pattern of patterns)for(const feel of feels)for(const target of [3,5,7])for(const difficulty of ['easy','normal','hard']){
  const c={...base,world,seed,pattern,feel,target,difficulty}
  for(const shortcuts of [0,1]){
    const result=run(c,shortcuts)
    total++
    if(result.status!=='won'||result.visited!==target-shortcuts)failed.push({c,shortcuts,result})
  }
}
console.log({total,failed:failed.length})
if(failed.length)console.log(failed)
assert.equal(failed.length,0)
assert.ok(sides.has('left')&&sides.has('right'))

for(const pattern of patterns){
  const c={...base,pattern},g=createScene(c),initial=g.snapshot()
  const advance=(keys,n=1)=>{for(let i=0;i<n;i++)g.step(1/60,keys);return g.snapshot()}
  assert.equal(trailGuide(null),null)
  assert.equal(trailGuide({...initial,mode:'paused'}),null)
  assert.match(trailGuide({...initial,mode:'ready'}).move,/开始后/)
  assert.equal(trailGuide({...initial,next:null}),null)
  assert.equal(trailGuide(initial,'unknown'),null)
  const opening=trailGuide(initial)
  assert.ok(opening.keys.includes('up'))
  assert.ok(opening.keys.includes(initial.next.spring.x>initial.x?'right':'left'))
  for(const keys of [{},{action:true},{down:true}]){
    g.reset()
    const idle=advance(keys,600)
    assert.equal(idle.score,0)
    assert.equal(idle.dashes,0)
    if(keys.down){
      assert.ok(idle.z<initial.z&&idle.blocked)
      assert.ok(trailGuide(idle).keys.includes('up'))
    }else assert.equal(idle.fuel,initial.fuel)
  }
  for(const [key,axis,sign] of [['left','x',-1],['right','x',1],['up','z',1],['down','z',-1]]){
    g.reset()
    assert.ok(sign*(advance({[key]:true},24)[axis]-initial[axis])>0,key)
  }
  const spring=run(c),firstNear=run(c,1),near=run(c,c.target),dash=run(c,0,true)
  assert.equal(near.status,'lost')
  assert.ok(near.low&&near.visited===0&&near.first.tick<spring.first.tick)
  assert.ok(firstNear.status==='won'&&spring.first.fuel>firstNear.first.fuel)
  assert.ok(dash.water.tick<spring.water.tick&&dash.water.spent>spring.water.spent)

  // Deliberately miss the spring on the same bank, then follow the correction.
  g.reset()
  let s=initial
  for(let t=0;t<350&&s.z<initial.next.rock.z+.6;t++){
    const dx=initial.next.spring.x-s.x
    s=advance({up:true,left:dx< -2.1,right:dx>2.1})
  }
  assert.equal(s.visited,0)
  assert.equal(trailGuide(s).phase,'refill')
  for(let t=0;t<120&&!s.visited;t++)s=advance(buttons(trailGuide(s)))
  assert.equal(s.visited,1)
  assert.ok(s.fuel<=s.capacity)

  // Ignore the stop signal and continue past the lamp, then return and wait.
  let straight=false
  for(let t=0;t<400&&trailGuide(s).phase!=='stop';t++){
    const h=trailGuide(s)
    straight||=h.phase==='straighten'
    s=advance(buttons(h))
  }
  assert.ok(straight&&trailGuide(s).phase==='stop')
  for(let t=0;t<140&&s.z<s.next.goal.z+2;t++)s=advance({up:true})
  assert.equal(s.score,0)
  assert.ok(trailGuide(s).keys.includes('down'))
  assert.equal(trailGuide(s).phase,'return')
  for(let t=0;t<250&&!s.charging;t++)s=advance(buttons(trailGuide(s)))
  assert.equal(trailGuide(s).phase,'lighting')
  assert.deepEqual(trailGuide(s).keys,[])
  s=advance({},24)
  assert.equal(s.score,1)
  console.log(pattern,opening.move,JSON.stringify({spring,firstNear,near,dash}))
}
// A late dash makes the release point depend on velocity. Check that
// releasing before entry really carries the player into the circle.
for(const pattern of patterns)for(const feel of feels){
  const c={...base,pattern,feel},g=createScene(c)
  let s=g.snapshot(),dashed=false,brake=null
  for(let t=0;t<600&&!s.score;t++){
    const h=trailGuide(s)
    const keys=buttons(h)
    if(!dashed&&h.route==='goal'&&atLamp(s)<=4.35){keys.action=true;dashed=true}
    if(h.phase==='stop'&&!brake)brake={distance:atLamp(s),speed:s.speed}
    if(brake)assert.deepEqual(keys,{})
    g.step(1/60,keys)
    s=g.snapshot()
  }
  assert.equal(s.dashes,1)
  assert.ok(brake.distance>s.capture&&s.score===1)
  console.log(pattern,feel,'松手时距灯',round(brake.distance),'灯圈半径',s.capture,'点灯帧',s.tick)
}
for(const feel of feels){
  const g=createScene({...base,pattern:'sweep',feel})
  for(let t=0;t<36;t++)g.step(1/60,{up:true,action:true})
  const before=g.snapshot()
  assert.ok(before.dash>0&&before.speed>6)
  assert.match(trailGuide(before).dash,/冲刺中/)
  for(let t=0;t<50;t++)g.step(1/60,{})
  const after=g.snapshot()
  assert.match(trailGuide(after).dash,/冷却/)
  assert.equal(after.speed,0)
  console.log(feel,'冲刺松手滑行',round(after.z-before.z))
}
