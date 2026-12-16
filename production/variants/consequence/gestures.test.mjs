import {test} from 'node:test'
import assert from 'node:assert/strict'
import {trial,cfg} from './trials.mjs'
import {createGestures} from '../../../studio/forge/gestures/index.mjs'

for (const engine of ['story','quest']) {
  test(engine+' · 正式触点，点已锁的牌只回应一次。再次点另一张才生效',()=>{
    const t=trial(engine), gestures=createGestures(cfg(engine))
    const key=engine==='story'?0:'fruit'
    const tap=i=>{
      assert.equal(gestures.tap(i?713:247,465,t.snap()),true)
      for(let j=0;j<24;j++)t.press(gestures.step(t.snap())||{})
      assert.equal(gestures.pending(),false)
      return t.snap()
    }
    t.play(key);t.play(key)
    const i=t.indexOf(key)
    assert.ok(!t.snap().consequence.entries[i].allowed)
    let s=tap(i)
    assert.equal(s.consequence.ledger.length,2)
    assert.equal(s.consequence.rejected,1)
    assert.equal(s.consequence.balance,0)
    t.press({},60)
    assert.equal(t.snap().score,2)
    assert.equal(t.snap().consequence.rejected,1)
    s=tap(1-i)
    if(engine==='story'){
      assert.equal(s.phase,'reply');assert.equal(s.consequence.balance,0)
      s=tap(1)
    }else assert.equal(s.phase,'run')
    assert.equal(s.consequence.ledger.length,3)
    assert.equal(s.consequence.balance,1)
    assert.notEqual(s.consequence.last.key,key)
  })
}

