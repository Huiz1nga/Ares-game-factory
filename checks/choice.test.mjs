import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseGame} from '../production/choice.mjs'
import {compile} from '../library/explore.mjs'
import {either} from '../studio/intake/tests/choice-cases.mjs'

test('先尊重排除条件，不能将不要组牌解释为想要组牌',()=>{
 const input={text:'我想选航道，控制速度，穿过3个光环。不要组牌。',picks:[]}
 const decision=chooseGame(input)
 assert.equal(decision.kind,'standard')
 assert.equal(compile(decision.input).engine,'route')
 assert.deepEqual(decision.input,input)
})
test('共存或联机为必要条件时，不提前提供单玩法',()=>{
 for(const text of ['必须选航道控速度穿过三个光环，也要组牌送三件快递。两件事必须在同一局完成。',either+'必须和朋友一起在线玩。']){
  for(const choice of [null,'route','deck']){
   const result=chooseGame({text,picks:[]},choice)
   assert.equal(result.kind,'choice')
   assert.equal(result.canSelect,false)
   assert.match(result.reason,/同一局|联机/)
   assert.equal(result.choice,null)
  }
 }
})
test('组牌一次重选、航道两次重试，选择前后保留原稿',()=>{
 const draft={text:either,picks:[]}
 const both=chooseGame(draft),deck=chooseGame(draft,'deck'),route=chooseGame(draft,'route')
 assert.equal(both.canSelect,true)
 assert.equal(both.kind,'choice')
 assert.equal(deck.plan.params.forgiving,true)
 assert.equal(route.retryChange,true)
 assert.equal(compile(route.input).params.forgiving,true)
 assert.deepEqual(compile(route.input).gaps,[])
 assert.deepEqual(route.original,draft)
 assert.deepEqual(deck.original,draft)
 const mandatory=chooseGame({...draft,text:either.replace('允许重选一次','必须只允许重选一次')},'route')
 assert.equal(mandatory.retryChange,false)
 assert.match(mandatory.input.text,/必须只允许重选一次/)
})
