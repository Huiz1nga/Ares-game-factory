import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createScene} from '../index.mjs'
import {demo,dt} from './matrix.mjs'
import {contrast} from './contrast.mjs'

test('普通与挑战的补牌需另一格实际出牌，挪回、等候、回收模式和确认连按均无法提前使用',()=>{
  for(const difficulty of ['normal','hard'])for(const pattern of ['pulse','switch','sweep']){
    const g=createScene({...demo,difficulty,pattern})
    const tap=(key='action')=>{g.step(dt,{[key]:true});g.step(dt,{});return g.snapshot()}
    const wait=n=>{for(let i=0;i<n;i++)g.step(dt,{})}
    const start=tap(),slot=start.selected
    assert.equal(start.resting,slot)
    assert.equal(start.hand[slot].playable,false)
    assert.equal(start.hand[slot].preview.blocked,true)
    tap('right');wait(18);tap('left');wait(310)
    tap('down');tap();tap('up')
    const blocked=tap()
    assert.equal(blocked.denied,2)
    for(const k of ['plays','spent','recovered','score','energy','light','serial','deckSize'])assert.equal(blocked[k],start[k])
    assert.deepEqual(start.hand,blocked.hand)
    tap('right');wait(18)
    const free=tap()
    assert.equal(free.hand[slot].playable,true)
    assert.equal(free.hand[slot].id,start.hand[slot].id)
    assert.equal(free.plays,2)
  }
})
test('轻松难度仍允许同一格连续出两张，长按一次只执行一张',()=>{
  const g=createScene({...demo,difficulty:'easy'})
  for(let i=0;i<30;i++)g.step(dt,{action:true})
  assert.equal(g.snapshot().plays,1)
  g.step(dt,{})
  g.step(dt,{action:true})
  assert.equal(g.snapshot().plays,2)
  assert.equal(g.snapshot().denied,0)
})
test('保留确认时刻删方向、只按确认、固定最左、删确认和静置均不能过关',()=>{
  const r=contrast()
  assert.equal(r.count,216)
  assert.equal(r.equalTiming.length,12)
  assert.ok(r.equalTiming.some(f=>f.priorWithoutDirections===5))
  assert.ok(r.equalTiming.every(f=>f.original.score===0&&f.taps.score===0))
  assert.ok(r.weaker>0)
  assert.ok(r.examples.every(e=>e.alt.score<e.score))
})
