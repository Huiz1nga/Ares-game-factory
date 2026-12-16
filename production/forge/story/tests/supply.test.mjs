import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {defaults,tap,take} from './matrix.mjs'
const game=cfg=>createScene({...defaults,pattern:'pulse',...cfg})

test('单键、每站只选左或右都耗尽一项。以可见库存取舍则能恢复',()=>{
  for(const feel of ['snap','weight','flow'])for(const side of [null,0,1]){
    const g=game({feel})
    const opening=g.snapshot().options.map(o=>o.actor)
    for(let turn=0;turn<3;turn++){
      const start=g.snapshot()
      assert.deepEqual(start.options.map(o=>o.actor),opening)
      tap(g,side)
      const proposed=g.snapshot()
      assert.deepEqual(proposed.committed,start.stock)
      assert.match(proposed.prompt,turn===2?/还差.*改口/:/油 .*→.*绳 .*→/)
      if(turn<2)tap(g,null)
    }
    const p=g.snapshot()
    assert.equal(p.status,'playing')
    assert.equal(p.ending.won,false)
    assert.equal(p.history.length,2)
    tap(g,0)
    const retry=g.snapshot()
    assert.equal(retry.revisions,0)
    assert.deepEqual(retry.stock,p.committed)
    assert.equal(retry.options[retry.selected].warning,'')
    assert.notEqual(retry.options[retry.selected].actor,p.actor)
    take(g,retry.selected)
    assert.equal(g.snapshot().score,3)
  }
})

test('整批与散换都有通关分支，信物、库存和熟练度继续生效',()=>{
  const g=game({difficulty:'easy'})
  take(g,0);take(g,1)
  const stock=g.snapshot().stock
  const offers=g.snapshot().options
  assert.deepEqual([stock.oil,stock.rope],[4,4])
  assert.ok(offers.every(o=>!o.warning))
  assert.deepEqual(offers.map(o=>o.delta.oil+o.delta.rope).sort(),[-1,0])
  const outcomes=[]
  for(const side of [0,1]){
    const scene=game({difficulty:'easy'})
    take(scene,0);take(scene,1);take(scene,side)
    const midway=scene.snapshot().stock
    for(let i=0;i<2;i++)take(scene,scene.snapshot().options.findIndex(o=>!o.warning))
    assert.equal(scene.snapshot().status,'won')
    outcomes.push(midway)
  }
  assert.notDeepEqual(outcomes[0],outcomes[1])
})

test('各难度与局长均有多条赢法，能走到两条送信线。无双方都透支的死局',()=>{
  for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7])for(let seed=179;seed<=9999;seed+=487){
    const wins=new Set()
    for(let mask=0;mask<1<<target;mask++){
      const g=game({difficulty,target,seed})
      for(let i=0;i<target;i++){
        const state=g.snapshot()
        if(state.status!=='playing')break
        assert.ok(state.options.some(o=>!o.warning),JSON.stringify([difficulty,target,seed,state.stock]))
        take(g,(mask>>i)&1)
      }
      const end=g.snapshot()
      if(end.status==='won')wins.add(end.ending.id)
    }
    assert.deepEqual([...wins].sort(),['beacon','bridge'])
  }
})
