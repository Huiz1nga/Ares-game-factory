import test from 'node:test'
import assert from 'node:assert/strict'
import {createGame,normalize} from '../rules.mjs'

const traces={
  route:{pair:['left',5100,'right','fast',3400],miss:['right',3400],again:['right',3400]},
  garden:{pair:['berry','pear','ship','pear','grape','grape','ship'],miss:['ship'],again:['ship']},
  grid:{pair:['up','up','right','right','up','up'],miss:['left','down'],again:['down']}
}
function play(game,actions) {
  let event
  for(const action of actions) event=typeof action==='number' ? game.tick(action) : game.input(action)
  return event
}

test('只有顶层布尔值 true 启用连胜，默认方案和快照保持原字段',()=>{
  const base={engine:'grid'}
  const initial=createGame(base).snapshot()
  for(const key of ['chain','streak','shield']) assert.equal(Object.hasOwn(initial,key),false)
  for(const chain of [undefined,false,1,'true',null]) {
    const plan={...base,chain,params:{chain:true}}
    assert.deepEqual(normalize(plan),normalize(base))
    assert.deepEqual(createGame(plan).snapshot(),initial)
  }
  const plan=normalize({...base,chain:true})
  assert.deepEqual(plan,{...normalize(base),chain:true})
  const game=createGame(plan)
  play(game,traces.grid.pair)
  const copy=game.snapshot()
  copy.shield=0
  assert.equal(game.state.shield,1)
  assert.deepEqual(createGame(plan).snapshot(),{...initial,chain:true,shield:0,streak:0})
})

for(const [engine,{pair,miss,again}] of Object.entries(traces)) {
  test(engine+' · 相同操作下只有连胜护盾能救回严格模式，宽松模式先消耗护盾',()=>{
    for(const forgiving of [false,true]) {
      const plan={engine,params:{forgiving}}
      const base=createGame(plan), game=createGame({...plan,chain:true})
      for(const g of [base,game]) {
        assert.equal(play(g,pair),'score')
        assert.equal(g.state.score,2)
      }
      assert.equal(game.state.shield,1)
      assert.equal(game.state.streak,2)
      assert.equal(play(base,miss),forgiving?'retry':'lost')
      assert.equal(play(game,miss),'retry')
      assert.equal(game.state.retries,forgiving?2:0)
      assert.equal(game.state.streak,0)
      assert.equal(game.state.shield,0)
      assert.equal(game.state.mistakes,1)
      assert.match(game.state.message,/护盾抵消/)
      assert.equal(play(game,again),forgiving?'retry':'lost')
      assert.equal(game.state.retries,forgiving?1:0)
      assert.equal(game.state.mistakes,2)
    }
  })
}

test('走格 · 撤回得分同步退回进度，重复拾取不累加，已消耗的护盾不能撤回',()=>{
  const game=createGame({engine:'grid',chain:true})
  const s=game.state
  play(game,traces.grid.pair)
  for(let i=0;i<3;i++) {
    game.input('undo')
    assert.deepEqual([s.score,s.streak,s.shield],[1,1,0])
    game.input('up')
    assert.deepEqual([s.score,s.streak,s.shield],[2,2,1])
  }
  play(game,['left','down','undo','undo','up'])
  assert.deepEqual([s.score,s.streak,s.shield,s.retries],[2,1,0,2])
  play(game,['left','down'])
  assert.deepEqual([s.streak,s.shield,s.retries],[0,0,1])
})

test('发货 · 四连仍只有一层，超时消耗护盾，再连两单可再次获得',()=>{
  const game=createGame({engine:'garden',chain:true,params:{target:7}})
  const s=game.state
  play(game,traces.garden.pair)
  play(game,['berry','berry','grape','ship','berry','pear','grape','ship'])
  assert.deepEqual([s.streak,s.shield],[4,1])
  play(game,['berry','undo',18000])
  assert.deepEqual([s.streak,s.shield,s.retries,s.remainingMs],[0,0,2,18000])
  play(game,['pear','pear','grape','grape','ship','berry','berry','pear','grape','ship'])
  assert.deepEqual([s.streak,s.shield,s.retries],[2,1,2])
})

test('步数耗尽 · 护盾允许严格模式续走四步，且不能退回耗尽前',()=>{
  const game=createGame({engine:'grid',chain:true,params:{forgiving:false}})
  play(game,traces.grid.pair)
  const s=game.state
  const remaining=s.steps
  for(let i=0;i<remaining;i++) game.input(i%2?'right':'left')
  assert.deepEqual([s.status,s.steps,s.shield,s.retries],['playing',4,0,0])
  assert.equal(game.input('undo'),null)
})
