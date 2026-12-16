import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createScene} from '../index.mjs'
import {play,route} from './replay.mjs'

const config={engine:'traverse',world:'alpine',seed:173,pattern:'sweep',target:7,feel:'flow',difficulty:'normal'}
const scene=options=>createScene({...config,...options})
function steps(g,input={},n=1){
  for(let k=0;k<n;k++)g.step(1/60,input)
  return g.snapshot()
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b)

test('单一工厂，空闲与冲刺键单独按下均不消耗，复制状态不改关卡',()=>{
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.equal(src.match(/export /g).length,1)
  assert.doesNotMatch(src,/\b(import|eval|window|document|fetch|Date|XMLHttpRequest|WebSocket|Math\.random|setInterval|setTimeout)\b/)
  const g=scene(),a=g.snapshot()
  assert.deepEqual(Object.keys(g).sort(),['draw','reset','snapshot','step'])
  g.step(0,{up:true})
  g.snapshot().next.spring.x=500
  g.snapshot().branches.pop()
  assert.deepEqual(g.snapshot(),a)
  const b=steps(g,{action:true},120)
  assert.equal(b.travel,0);assert.equal(b.dashes,0)
  assert.equal(b.fuel,b.capacity);assert.equal(b.status,'playing')
  const c=steps(g,{left:true,right:true,up:true,down:true},48)
  assert.equal(c.x,0);assert.equal(c.z,0)
  assert.equal(c.score,0)
})

test('1/60 s 均速积分，三档启动与刹停，反向先降至零，独立慢退',()=>{
  for(const [feel,full,v6,stop,slide] of [['snap',6,300,4,10],['flow',12,150,8,20],['weight',20,90,16,40]]){
    const g=scene({feel})
    close(steps(g,{up:true},6).vz*80,v6)
    close(steps(g,{up:true},full-6).vz,3.75)
    const before=g.snapshot()
    const end=steps(g,{},stop)
    close(end.vz,0)
    close((end.z-before.z)*80,slide)
    close(before.z*80,full*2.5)
    steps(g,{up:true},full)
    close(steps(g,{down:true},stop).vz,0)
    close(steps(g,{down:true},full).vz,-1.75)
    const sideways=scene({feel})
    close(steps(sideways,{left:true},full).vx,-3.75)
    close(steps(sideways,{right:true},stop).vx,0)
  }
})

test('点一次冲刺生效，长按不重复，松开方向取消，停耗后再次触发',()=>{
  const walk=scene(),burst=scene()
  const normal=steps(walk,{up:true},28)
  steps(burst,{up:true,action:true})
  const fast=steps(burst,{up:true},27)
  close(fast.vz,6.5)
  assert.ok(fast.arm>normal.arm&&fast.arm<6.55*1.12)
  assert.ok(fast.spent>normal.spent&&fast.z>normal.z)
  assert.equal(steps(burst,{}).dash,0)
  assert.equal(steps(burst,{up:true,action:true}).dashes,1)
  steps(burst,{},135)
  assert.equal(steps(burst,{down:true,action:true}).dashes,2)
  const held=scene()
  assert.equal(steps(held,{up:true,action:true},210).dashes,1)
})

test('直行被实心地形挡住，沿切线绕行不穿模，路径失误可倒退',()=>{
  const g=scene()
  const hit=steps(g,{up:true,action:true},107)
  assert.equal(hit.blocked,true)
  assert.equal(hit.onPath,false)
  const {x,z,radius}=hit.next.rock
  close(Math.hypot(hit.x-x,hit.z-z),radius)
  const escape=steps(g,{left:true},35)
  assert.ok(!escape.blocked&&escape.x<hit.x)
  assert.ok(steps(g,{down:true},32).z<escape.z)
})

test('必须在灯座附近停步，错过后仍可返回；掠过、停在远处均不计分',()=>{
  const g=scene()
  let s=g.snapshot()
  while(s.tick<600&&Math.hypot(s.next.goal.z-s.z,s.next.goal.x-s.x)>1){
    s=steps(g,route(s,'near'))
  }
  assert.ok(s.tick<600)
  assert.equal(s.score,0);assert.ok(s.speed>1)
  s=steps(g,{up:true},67)
  assert.ok(s.z>s.next.goal.z+s.capture)
  assert.equal(steps(g,{},90).score,0)
  s=g.snapshot()
  while(s.tick<780&&s.charging===0)s=steps(g,route(s,'near'))
  assert.ok(s.charging>0)
  assert.equal(steps(g,{},16).score,0)
  assert.equal(steps(g).score,1)
  assert.equal(steps(g,{},180).score,1)
})

test('同种子近路更快，绕行能补油，全程只走近路会失败；失败和胜利都能重置',()=>{
  const rows=[]
  for(const choice of ['near','spring']){
    const g=scene(),start=g.snapshot()
    let first
    const s=play(g,choice,false,state=>{
      if(state.score===1&&!first)first=state
    })
    assert.equal(first.branches[0],choice)
    assert.equal(first.visited,choice==='near'?0:1)
    assert.equal(s.status,choice==='near'?'lost':'won')
    if(s.status==='lost')assert.equal(s.fuel,0)
    assert.deepEqual(steps(g,{left:true},60),s)
    g.reset()
    assert.deepEqual(g.snapshot(),start)
    rows.push({choice,firstTick:first.tick,firstTravel:first.travel,firstFuel:first.fuel,
      result:s.status,score:s.score,tick:s.tick,visits:s.visited})
  }
  assert.ok(rows[0].firstTick<rows[1].firstTick&&rows[0].firstTravel<rows[1].firstTravel)
  assert.ok(rows[1].firstFuel>rows[0].firstFuel)
  console.table(rows)
  const mixed=play(scene(),['near','spring','near','spring','near','spring','near'])
  assert.equal(mixed.status,'won')
  assert.equal(mixed.visited,3)
})

test('蓝泉仅首次接近恢复，重返不重复补给',()=>{
  const g=scene()
  let s=g.snapshot()
  while(!s.visited&&s.tick<240)s=steps(g,route(s))
  assert.equal(s.visited,1);assert.equal(s.fuel,s.capacity)
  const a=steps(g,{down:true},50)
  assert.ok(Math.hypot(a.x-a.next.spring.x,a.z-a.next.spring.z)>a.chargeRadius)
  let back=a
  while(Math.hypot(back.x-back.next.spring.x,back.z-back.next.spring.z)>back.chargeRadius&&back.tick<a.tick+100)
    back=steps(g,{up:true})
  assert.ok(back.tick<a.tick+100)
  assert.ok(back.fuel<a.fuel)
  assert.equal(back.visited,1)
})

test('不改变关卡的装饰和世界，种子与地形会改变路径',()=>{
  const initial=scene().snapshot()
  for(const world of ['dusk','ink','neon'])assert.deepEqual(scene({world}).snapshot().next,initial.next)
  for(const pattern of ['switch','pulse'])assert.notDeepEqual(scene({pattern}).snapshot().next,initial.next)
  assert.notDeepEqual(scene({seed:174}).snapshot().next,initial.next)
  const sides=[]
  play(scene({pattern:'switch'}),'spring',false,s=>{sides[s.score]=Math.sign(s.next.goal.x)})
  assert.deepEqual(sides,[1,-1,1,-1,1,-1,1])
})

test('4 世界、3 手感、3 地形、3 难度、3 目标、3 种子。全部输入回放获胜并验证重置',()=>{
  let count=0,low=Infinity,high=0
  for(const world of ['alpine','dusk','neon','ink'])
  for(const feel of ['snap','weight','flow'])for(const pattern of ['sweep','switch','pulse'])
  for(const difficulty of ['easy','normal','hard'])for(const seed of [1,173,9999])for(const target of [3,5,7]){
    const cfg={world,feel,pattern,difficulty,target,seed}
    const g=scene(cfg),a=g.snapshot()
    let last=0
    const s=play(g,'spring',true,state=>{
      if(state.score!==last){assert.equal(state.score,last+1);last=state.score}
      assert.ok(Number.isFinite(state.speed)&&state.fuel>=0&&state.fuel<=state.capacity)
    })
    assert.equal(s.status,'won',JSON.stringify(cfg))
    assert.equal(s.score,target);assert.equal(s.visited,target)
    g.reset()
    assert.deepEqual(g.snapshot(),a)
    count++;low=Math.min(low,s.tick);high=Math.max(high,s.tick)
  }
  assert.equal(count,972)
  console.log({count,low,high})
})
