// 只用明示的合成短句调用公开模块，不依赖研究样本与留出题。
import test from 'node:test'
import assert from 'node:assert/strict'
import {compile} from '../../fusion/index.mjs'
import {createGame} from '../rules.mjs'

const examples=[
  ['航线闯关，霓虹，快节奏，严格，3 道光环','route','neon','brisk',false,3],
  ['采收配货，薄荷，慢节奏，允许重试，7 笔订单','garden','mint','calm',true,7],
  ['方格解谜收集，水墨，快节奏，严格，3 颗晶石','grid','ink','brisk',false,3]
]
for(const [text,engine,palette,pace,forgiving,target] of examples) {
  test('合成演练 · 方案编译后直接传给 '+engine,()=>{
    const plan=compile({text,picks:[]})
    assert.equal(plan.engine,engine)
    assert.deepEqual(plan.params,{palette,pace,forgiving,target})
    const original=structuredClone(plan)
    const game=createGame(plan)
    assert.deepEqual(game.state.params,plan.params)
    assert.equal(game.state.target,target)
    assert.equal(game.state.status,'playing')
    const first={route:'left',grid:'up',garden:'berry'}[engine]
    assert.ok(game.input(first))
    assert.equal(game.state.moves,1)
    assert.deepEqual(plan,original)
  })
}
