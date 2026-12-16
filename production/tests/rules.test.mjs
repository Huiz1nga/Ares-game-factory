import test from 'node:test'
import assert from 'node:assert/strict'
import {mount,engines,options} from '../index.mjs'
import {normalize,createGame,shortestPath,neighbor} from '../rules.mjs'
import {tile,tileAt} from '../grid.mjs'
import {palettes} from '../scenery.mjs'
const choices=['berry','pear','grape']

function advance(game) {
  const s=game.state
  if(s.engine==='route') {
    game.input(s.gate.lane)
    game.input(s.gate.speed)
    return game.tick(s.gate.speed==='slow'?s.slowMs:s.fastMs)
  }
  if(s.engine==='garden') {
    s.order.forEach((n,i)=>{for(let j=0;j<n;j++) game.input(choices[i])})
    return game.input('ship')
  }
  throw new Error('只用于航线或订单')
}

test('共用接口仅接受声明的玩法，非法参数回到默认值',()=>{
  assert.equal(typeof mount,'function')
  assert.throws(()=>normalize({engine:null}))
  assert.throws(()=>normalize({engine:'constructor'}))
  assert.deepEqual(normalize({engine:'grid',params:{pace:'quick',forgiving:'false',palette:null,target:'7',extra:{}}}),
    {engine:'grid',params:{pace:'calm',forgiving:true,palette:'dusk',target:5}})
  const game=createGame({engine:'garden'})
  const copy=game.snapshot()
  copy.order[0]=99
  copy.params.target=7
  assert.equal(game.state.order[0],1)
  assert.equal(game.state.params.target,5)
  assert.equal(game.input('__proto__'),null)
  assert.equal(game.input('won'),null)
  assert.equal(game.state.moves,0)
  assert.equal(new Set(options.palette.map(k=>palettes[k].sky[0])).size,4)
})

for (const engine of engines) {
  test(engine+' · 48 种组合全部可通关，没有提前结算',()=>{
    let count=0
    for(const palette of options.palette)
      for(const pace of options.pace)
        for(const forgiving of options.forgiving)
          for(const target of options.target) {
            const params={palette,pace,forgiving,target}
            const game=createGame({engine,params})
            const s=game.state
            assert.deepEqual(s.params,params)
            assert.equal(s.retries,forgiving?2:0)
            assert.equal(s.status,'playing')
            assert.equal(game.tick(60000),null)
            if(engine==='grid') {
              const path=shortestPath(target)
              for (const action of path) {
                assert.equal(s.status,'playing')
                assert.ok(s.score<target)
                game.input(action)
              }
              assert.equal(s.steps,pace==='calm'?4:1)
              assert.equal(s.crystals.length,0)
            } else {
              for(let i=0;i<target;i++) {
                assert.equal(s.score,i)
                assert.equal(s.status,'playing')
                assert.equal(advance(game),i===target-1?'won':'score')
              }
            }
            assert.equal(s.score,target)
            assert.equal(s.status,'won')
            assert.equal(s.mistakes,0)
            const final=game.snapshot()
            assert.equal(game.input('left'),null)
            assert.equal(game.tick(9000),null)
            assert.deepEqual(game.snapshot(),final)
            count++
          }
    assert.equal(count,48)
  })

  test(engine+' · 严格模式一次即败，宽松模式可重试两次',()=>{
    for(const forgiving of [true,false]) {
      const game=createGame({engine,params:{forgiving}})
      const s=game.state
      if(engine==='grid') game.input('right')
      for(let i=0;i<=(forgiving?2:0);i++) {
        let type
        if(engine==='route') {
          game.input('right')
          type=game.tick(s.slowMs)
        } else if(engine==='garden') type=game.input('ship')
        else type=game.input('up')
        assert.equal(type,i===(forgiving?2:0)?'lost':'retry')
        assert.equal(s.score,0)
        assert.equal(s.mistakes,i+1)
      }
      assert.equal(s.retries,0)
      assert.equal(s.status,'lost')
      assert.equal(game.input('undo'),null)
    }
  })
}

test('航道与速度分别判定，中途变速确实改变飞行距离',()=>{
  const game=createGame({engine:'route'})
  game.input('left')
  game.tick(1000)
  const first=game.state.distance
  game.input('fast')
  game.tick(1000)
  assert.ok(game.state.distance-first>first)
  assert.equal(game.tick(5000),'retry')
  assert.equal(game.state.reason,'速度不符')
  assert.equal(game.state.distance,0)
  assert.equal(advance(game),'score')
  const fast=createGame({engine:'route',params:{pace:'brisk'}})
  fast.input('left')
  fast.tick(1000)
  assert.ok(fast.state.distance>first)
})

test('订单计时从采收开始，放回不重置，库存和金币按交货结算',()=>{
  const game=createGame({engine:'garden',params:{pace:'brisk'}})
  const s=game.state
  game.tick(9000)
  assert.equal(s.remainingMs,8500)
  game.input('grape')
  game.tick(2000)
  game.input('undo')
  assert.deepEqual(s.basket,[0,0,0])
  assert.equal(s.remainingMs,6500)
  game.input('pear')
  assert.equal(game.tick(6500),'retry')
  assert.equal(s.coins,0)
  assert.equal(advance(game),'score')
  assert.equal(s.coins,7)
  assert.equal(s.remainingMs,8500)
  assert.equal(s.running,false)
  assert.deepEqual(s.basket,[0,0,0])
  for(let j=0;j<4;j++) game.input('berry')
  assert.equal(game.input('pear'),'full')
  assert.deepEqual(s.basket,[4,0,0])
  assert.equal(createGame({engine:'garden'}).state.limitMs,18000)
})

test('走格边界不消耗，撤销退还晶石与步数，耗尽时可以失败或续步',()=>{
  for(const forgiving of [true,false]) {
    const game=createGame({engine:'grid',params:{target:3,forgiving,pace:'brisk'}})
    const s=game.state,steps=s.steps
    assert.equal(neighbor(20,'left'),null)
    assert.equal(game.input('down'),null)
    assert.equal(s.steps,steps)
    game.input('up')
    game.input('up')
    assert.equal(s.score,1)
    game.input('undo')
    assert.equal(s.score,0)
    assert.ok(s.crystals.includes(10))
    assert.equal(s.steps,steps-1)
    game.input('down')
    while(!s.mistakes) game.input(s.cell===20?'right':'left')
    assert.equal(s.status,forgiving?'playing':'lost')
    assert.equal(s.steps,forgiving?4:0)
  }
})

test('小屏和宽屏上的 25 个格心和点击判定一致',()=>{
  for(const [w,h] of [[320,268],[1100,464],[455,335]]) {
    for(let i=0;i<25;i++) {
      const [x,y,k]=tile(w,h,i)
      assert.equal(tileAt(w,h,x,y),i)
      assert.ok(x-k/2>=0 && y-k/2>=0 && x+k/2<=w && y+k/2<=h)
    }
    assert.equal(tileAt(w,h,0,0),null)
  }
})
