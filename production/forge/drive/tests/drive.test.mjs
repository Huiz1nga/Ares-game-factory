import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {base,worlds,buttons,tick,run} from './driver.mjs'

function step(g,frames,dir=0,action=false){
  for(let i=0;i<frames;i++)g.step(tick,buttons(dir,action))
  return g.snapshot()
}

test('324 组世界、手感、弯道、难度和目标组合，反向失败、重开、外部控制通关、无输入失败',()=>{
  let count=0
  for(const world of worlds)for(const feel of ['flow','snap','weight'])
  for(const pattern of ['sweep','switch','pulse'])for(const difficulty of ['easy','normal','hard'])
  for(const target of [3,5,7]){
    const seed=[1,6,777,2345,8888,9999,808,258][count++%8]
    const config={engine:'drive',world,feel,pattern,difficulty,target,seed}
    const id=JSON.stringify(config)
    const g=createScene(config),initial=g.snapshot()
    assert.equal(initial.status,'playing')
    assert.equal(initial.target,target)
    assert.equal(initial.score,0)
    const reverse=run(g,config,'reverse').state
    assert.equal(reverse.status,'lost',id)
    assert.equal(reverse.reason,'offroad',id)
    assert.equal(reverse.score,0)
    assert.deepEqual(step(g,20,1,true),reverse)
    g.reset()
    assert.deepEqual(g.snapshot(),initial)
    const {state,scores}=run(g,config)
    assert.equal(state.status,'won',id)
    assert.deepEqual(scores,Array.from({length:target},(_,i)=>i+1))
    assert.equal(state.nextGate,0)
    assert.deepEqual(step(g,20,-1,true),state)
    g.reset()
    assert.deepEqual(g.snapshot(),initial)
    const idle=run(g,config,'idle').state
    assert.equal(idle.status,'lost',id)
  }
  assert.equal(count,324)
})

test('162 组高低种子，正常巡航和全程加速都能外部操控通过七个检查点',()=>{
  for(const seed of [1,6,777,2345,8888,9999])for(const feel of ['flow','snap','weight'])
  for(const pattern of ['sweep','switch','pulse'])for(const difficulty of ['easy','normal','hard']){
    const c={...base,feel,pattern,seed,difficulty,target:7}
    for(const mode of ['cruise','fast']){
      const {state}=run(createScene(c),c,mode)
      assert.equal(state.status,'won',JSON.stringify([c,mode,state]))
      assert.equal(state.score,7)
    }
  }
})

test('触碰路肩可救回，路外越过检查点不能得分',()=>{
  const c={...base,seed:5,feel:'snap',difficulty:'easy'}
  const g=createScene(c)
  const off=step(g,52,-1)
  assert.ok(off.offRoad&&off.status==='playing'&&off.offTime>0)
  const saved=step(g,70,1)
  assert.ok(!saved.offRoad&&saved.status==='playing')
  g.reset()
  const missed=run(g,c,'idle').state
  assert.ok(missed.offRoad&&missed.status==='lost')
  assert.equal(missed.reason,'missed')
  assert.equal(missed.score,0)
})

test('回正与横向惯性可测，双向抵消，松开加速回落',()=>{
  const response={}
  for(const feel of ['snap','flow','weight']){
    const g=createScene({...base,feel})
    const turned=step(g,10,1)
    const released=step(g,6)
    assert.ok(released.steering>0&&released.steering<turned.steering)
    assert.ok(released.offset>turned.offset)
    response[feel]=[turned.steering,released.steering/turned.steering]
  }
  const {snap,flow,weight}=response
  assert.ok(snap[0]>flow[0]&&flow[0]>weight[0])
  assert.ok(weight[1]>flow[1]&&flow[1]>snap[1])
  const g=createScene(base),other=createScene(base)
  for(let i=0;i<50;i++)g.step(tick,{left:true,right:true})
  assert.deepEqual(g.snapshot(),step(other,50))
  g.reset()
  const fast=step(g,50,0,true)
  assert.ok(fast.speed>other.snapshot().speed&&fast.distance>other.snapshot().distance)
  assert.ok(step(g,12).boost<fast.boost)
})

test('同种子重现，世界不会偷偷调整难度或操作，路线模式影响门距',()=>{
  const reference=run(createScene(base),base)
  for(const world of worlds)assert.deepEqual(run(createScene({...base,world}),base),reference)
  const sizes=['sweep','switch','pulse'].map(pattern=>createScene({...base,pattern}).snapshot().nextGate)
  assert.equal(new Set(sizes).size,3)
  const a=step(createScene(base),10)
  const b=step(createScene({...base,seed:2}),10)
  assert.ok(a.curvature>0&&b.curvature<0)
})

test('拒绝越界配置，空步进和非正时间不会使车辆前进',()=>{
  for(const v of [{seed:0},{seed:10000},{seed:5.1},{target:4},{difficulty:'unknown'},
    {world:'moon'},{engine:'jump'},{pattern:'flat'},{feel:'custom'}]){
    assert.throws(()=>createScene({...base,...v}),TypeError)
  }
  const g=createScene(base),s=g.snapshot()
  for(const dt of [0,-1,NaN,Infinity])g.step(dt,buttons(1,true))
  assert.deepEqual(g.snapshot(),s)
})
