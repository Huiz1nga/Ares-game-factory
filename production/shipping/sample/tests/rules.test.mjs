import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRules } from '../src/rules.mjs'
const config = JSON.parse(readFileSync(new URL('../config.json',import.meta.url)))
function press(game,key) {
  game.step(1/60,{[key]:true})
  for (let i=0;i<16;i++) game.step(1/60,{})
}
function sell(game) {
  const goal = game.snapshot().score+1
  for (let i=0;i<25 && game.snapshot().score<goal;i++) {
    const s=game.snapshot()
    const d=(s.recommended-s.selected+4)%4
    if(!d && s.selected===0 && s.regrow>0) {
      for (let n=0;n<120;n++) game.step(1/60,{})
    }
    press(game,!d?'action':d===3?'left':'right')
  }
  assert.equal(game.snapshot().score,goal)
}
test('开局独立，模拟只读快照，重置完全复现',()=>{
  const game=createRules(config),before=game.snapshot()
  const view=game.frame()
  view.coins=1234; view.order.reward=1234; view.pads[0]=1234; view.names[0]='错误'
  assert.deepEqual(game.snapshot(),before)
  assert.equal(game.frame().pads[0],130)
  press(game,'action')
  assert.equal(game.snapshot().raw,2)
  assert.deepEqual(createRules(config).snapshot(),before)
  game.reset()
  assert.deepEqual(game.snapshot(),before)
})
test('库存不足不能凭空交单，首瓶需采果和加工',()=>{
  const game=createRules(config)
  for (const key of ['right','right','action']) press(game,key)
  assert.equal(game.snapshot().event,'blocked')
  assert.equal(game.snapshot().coins,5)
  sell(game)
  const s=game.snapshot()
  assert.deepEqual([s.score,s.shipped,s.revenue,s.coins,s.raw,s.goods],[1,1,5,10,0,0])
})
test('第 3 单的差异来自目标配置，5 单和 7 单也可结算',()=>{
  for(const [target,seconds,coins] of [[3,63,20],[5,89,30],[7,115,38]]) {
    const game=createRules({...config,target})
    assert.equal(game.snapshot().seconds,seconds)
    for (let i=1;i<=target;i++) {
      sell(game)
      assert.equal(game.snapshot().status,i===target?'won':'playing')
      if(i===3) assert.equal(game.snapshot().coins,20)
    }
    const end=game.snapshot()
    assert.equal(end.coins,coins)
    press(game,'action')
    assert.deepEqual(game.snapshot(),end)
  }
})
test('时间耗尽失败，非法目标拒绝',()=>{
  const game=createRules(config)
  game.step(game.snapshot().seconds,{action:true})
  assert.equal(game.snapshot().status,'lost')
  assert.equal(game.snapshot().score,0)
  for(const target of [0,4,'3',null])assert.throws(()=>createRules({...config,target}),TypeError)
})
