import {test} from 'node:test'
import assert from 'node:assert/strict'
import {flight,neon,deck,garden,grid} from './cases.mjs'
import {describeRules} from '../index.mjs'
import {createGame,options} from '../../../production/rules.mjs'
import {createGame as createDeck,routes} from '../../../production/deck/rules.mjs'

test('phase4c 原件两份只变节奏，从真实状态读取两档耗时，非沿用初版参考文案',()=>{
  const [v1,v2]=flight
  assert.deepEqual(v2,{...v1,params:{...v1.params,pace:'calm'}})
  for(const [plan,pace,slow,fast] of [[v1,'明快',3200,2050],[v2,'舒缓',5100,3400]]) {
    const game=createGame(plan)
    assert.equal(describeRules(plan),'穿过 3 个光环，墨线配色，节奏'+pace+'，每段全程慢行需 '+slow/1000+' 秒、全程快行需 '+fast/1000+' 秒，全局可重试 2 次。')
    game.input('left')
    assert.equal(game.tick(slow-1),null)
    assert.equal(game.tick(1),'score')
    game.input('right')
    game.input('fast')
    assert.equal(game.tick(fast-1),null)
    assert.equal(game.tick(1),'score')
    assert.equal(game.state.score,2)
  }
})

test('review-06 当前版换目标，不能沿用初版的 5 环',()=>{
  assert.match(describeRules(neon[0]),/^穿过 5 个光环，霓虹配色，节奏明快/)
  assert.match(describeRules({...neon[0],params:neon[1].params}),/^穿过 3 个光环，霓虹配色，节奏明快/)
})

test('四种玩法 × 四色 × 两档节奏 × 三档目标 × 两档容错，192 组都取自实际引擎',()=>{
  let n=0
  for(const engine of ['route','garden','grid','deck'])
  for(const palette of options.palette)for(const pace of options.pace)
  for(const target of options.target)for(const forgiving of options.forgiving) {
    const params=Object.freeze({palette,pace,target,forgiving})
    const plan=Object.freeze({engine,params})
    const text=describeRules(plan)
    assert.match(text,/^[^。！？\n]+。$/)
    assert.ok(text.includes(({dusk:'暮色',ink:'墨线',neon:'霓虹',mint:'薄荷'})[palette]+'配色'))
    assert.ok(text.includes('节奏'+(pace==='calm'?'舒缓':engine==='deck'?'紧凑':'明快')))
    const s=engine==='deck'?createDeck(params).snapshot():createGame(plan).snapshot()
    assert.ok(text.includes(' '+s.target+' '))
    assert.ok(text.includes(!s.retries?'失误即失败':engine==='deck'?'重选 '+s.retries+' 次':'重试 '+s.retries+' 次'))
    if(engine==='grid')assert.ok(text.includes('开局有 '+s.steps+' 步'))
    if(engine==='garden')assert.ok(text.includes(s.limitMs/1000+' 秒'))
    if(engine==='route')for(const ms of [s.fastMs,s.slowMs])assert.ok(text.includes(ms/1000+' 秒'))
    if(engine==='deck') {
      assert.ok(text.includes(s.goal+' 枚金币') && text.includes('没有倒计时'))
      for(const {name,need} of routes(s))assert.ok(text.includes(name+'需 '+need+' 点'))
    }
    n++
  }
  assert.equal(n,192)
})

test('组牌已编译，配货限时从摘果开始，方格初始步数按最短路调整',()=>{
  assert.equal(deck.status,'ready')
  assert.match(describeRules(deck),/投递 5 单并赚到至少 20 枚金币.*紧凑.*首站近岸需 3 点风力、跨岭需 6 点.*重选 1 次/)
  const game=createGame(garden)
  assert.equal(game.tick(9000),null)
  game.input('berry')
  assert.equal(game.tick(8499),null)
  assert.equal(game.tick(1),'lost')
  const a=createGame(grid).state.steps,b=createGame({...grid,params:{...grid.params,pace:'brisk'}}).state.steps
  assert.equal(a-b,3)
  assert.ok(describeRules(grid).includes('开局有 '+a+' 步'))
})

test('连续得分护盾不计作基础重试，拒绝将无方案、冲突或非法值画成默认作品',()=>{
  assert.match(describeRules({...flight[0],chain:true}),/重试 2 次，连续得分两次后护盾可抵消一次失误/)
  for(const bad of [null,{}, {engine:'route'}, {...grid,playable:false}, {...garden,conflicts:['待选']},
    {...deck,status:'unsupported'}, {...deck,params:{...deck.params,cost:1}},
    {...grid,engine:'unknown'}, {...grid,params:{...grid.params,target:4}}])assert.match(describeRules(bad),/还不能试玩/)
})
