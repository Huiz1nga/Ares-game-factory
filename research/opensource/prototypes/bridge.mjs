// 仅使用生产组件公开入口、快照和五键。两个独立测试，不加载其他组件。
import assert from 'node:assert/strict'
import {createScene as build} from '../../../production/forge/construct/index.mjs'
import {createScene as dive} from '../../../production/forge/expedition/index.mjs'
const play=(scene,key='')=>{scene.step(1/60,key?{[key]:true}:{});return scene.snapshot()}
const tap=(scene,key)=>{play(scene,key);return play(scene)}
function checkPool(s){
  const {cols:w,rows:h,pin}=s, block=new Set([...s.rocks,...s.built]),seen=new Set([pin])
  let edge=false
  for(const p of seen){
    const x=p%w,y=Math.floor(p/w)
    if(!x||!y||x===w-1||y===h-1)edge=true
    for(const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
      const q=u+v*w
      if(u>=0&&v>=0&&u<w&&v<h&&!block.has(q))seen.add(q)
    }
  }
  assert.deepEqual(seen,new Set(s.water))
  assert.equal(edge,s.openSea)
  assert.equal(s.ready.includes(pin),!edge&&seen.size===s.quota)
  assert.equal(s.stock+s.built.length,s.capacity)
}
function basin(cfg){
  const game=build({...cfg,engine:'construct',pattern:'pulse'})
  let s=game.snapshot()
  const w=s.cols,start=s.stock, points=s.water.filter(p=>p!==s.pin)
  let snapshots=1
  const visit=p=>{
    for(let i=0;i<50&&p!==s.selected;i++){
      const dx=p%w-s.selected%w
      s=tap(game,dx?(dx>0?'right':'left'):(p>s.selected?'down':'up'))
    }
    assert.equal(p,s.selected)
    s=tap(game,'action')
    checkPool(s)
    snapshots++
  }
  checkPool(s)
  const wall=points.sort((a,b)=>Math.abs(a-s.pin)-Math.abs(b-s.pin)).slice(0,Math.min(3,start))
  assert.ok(wall.length>0)
  for(const p of wall)visit(p)
  assert.equal(s.stock,start-wall.length)
  for(const p of wall.reverse())visit(p)
  assert.equal(s.stock,start)
  // 枚举泉眼周围的连通内部形状，完全从快照构造边界。
  const pin=s.pin
  const edges=land=>[...new Set(land.flatMap(p=>[p-w,p+w,p-1,p+1]))]
    .filter(p=>!s.rocks.includes(p)&&!land.includes(p))
  const inside=p=>p>=w&&p<w*(s.rows-1)&&p%w>0&&p%w<w-1
  function search(land){
    const rim=edges(land)
    if(land.length===s.quota)return rim.length<=s.capacity?rim:null
    for(const q of rim.filter(inside)){
      const found=search([...land,q])
      if(found)return found
    }
    return null
  }
  const small=edges([pin])
  for(const p of small)visit(p)
  assert.equal(s.openSea,false)
  assert.equal(s.water.length,1)
  assert.ok(s.quota>1&&!s.ready.includes(pin))
  visit(pin)
  assert.equal(s.score,0)
  assert.equal(s.armed,pin)
  for(const p of small)visit(p)
  const plan=search([pin])
  assert.ok(plan)
  for(const p of plan)visit(p)
  assert.ok(s.ready.includes(pin))
  assert.equal(s.score,0)
  visit(pin)
  assert.equal(s.remaining,31)
  for(let j=0;j<30;j++)s=play(game)
  assert.equal(s.score,0)
  s=play(game)
  assert.equal(s.score,1)
  return snapshots
}
function returnTrip(cfg){
  const game=dive({...cfg,engine:'expedition',pattern:'sweep'})
  let s=game.snapshot()
  const go=(test,key,limit=140)=>{
    for(let i=0;i<limit&&!test();i++)s=play(game,key)
    assert.ok(test(),key+' '+s.tick)
  }
  const goal=s.sites.find(p=>!p.deep&&p.side>0)
  go(()=>s.x>=goal.x-25,'right')
  go(()=>s.near===goal.id,'down',24)
  const r=s.airRate
  s=play(game,'action')
  assert.equal(s.score,0)
  assert.equal(s.load,1)
  assert.ok(Math.abs(s.airRate-r-.17)<1e-8)
  go(()=>s.atCamp,'left')
  assert.equal(s.dock,1)
  assert.equal(s.air,s.maxAir)
  assert.equal(s.score,0)
  const frames=s.unloadFrames
  go(()=>s.dock>=10,'')
  go(()=>!s.atCamp,'right')
  assert.equal(s.dock,0)
  assert.equal(s.load,1)
  go(()=>s.atCamp,'left')
  go(()=>s.dock===frames-1,'')
  assert.equal(s.score,0)
  s=play(game)
  assert.equal(s.score,1)
  assert.equal(s.load,0)
  return frames
}
function deep(cfg){
  const game=dive({...cfg,engine:'expedition',pattern:'sweep'})
  let s=game.snapshot()
  const p=s.sites.filter(p=>p.deep).sort((a,b)=>Math.abs(a.x-s.home.x)-Math.abs(b.x-s.home.x))[0]
  for(let j=0;j<140&&s.y<p.y-12;j++)s=play(game,'down')
  for(let j=0;j<60&&s.near!==p.id;j++)s=play(game,p.side>0?'right':'left')
  assert.equal(s.near,p.id)
  const before=s
  s=play(game,'action')
  assert.equal(s.load,2)
  assert.equal(s.score,0)
  assert.equal(s.cargo[0].value,2)
  const depth=.28*Math.min(1,Math.max(0,(s.y-265)/137))
  assert.ok(Math.abs(s.airRate-(1.34+depth))<1e-8)
  assert.ok(Math.abs(before.air-s.air-.55-(1+depth)/60)<1e-8)
  for(let j=0;j<600&&s.rescues===0;j++)s=play(game)
  assert.equal(s.rescues,1)
  assert.equal(s.penalty,4)
  assert.equal(s.score,0)
  assert.equal(s.load,0)
}
let cases=0,checks=0,frames=new Set()
for(const seed of [1,932,9999])for(const difficulty of ['easy','normal','hard'])for(const world of ['alpine','neon','ink','dusk']){
  const cfg={seed,world,feel:'snap',difficulty,target:5}
  checks+=basin(cfg)
  frames.add(returnTrip(cfg));deep(cfg);cases++
}
console.log(JSON.stringify({casesPerEngine:cases,wrongSizeThenCorrect:cases,waterSnapshots:checks,deepLoss:cases,interruptedReturns:cases,unloadFrames:[...frames],step:'1/60 s',feel:'snap',target:5},null,2))
