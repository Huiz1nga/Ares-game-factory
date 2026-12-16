import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createGame,shortestPath,options,engines} from '../../../production/rules.mjs'
import {palettes} from '../../../production/scenery.mjs'
import {checkRuntime} from '../../../production/pipeline/decision.mjs'
import {games} from '../../database.mjs'
import {coverage,capabilities,tagMap,variants,listVariants,resolveTags,getCoverage,findCapabilities} from '../index.mjs'

test('条目取值不越过生产枚举，色板来自原创渲染器',()=>{
  assert.equal(capabilities.length,15)
  assert.equal(new Set(capabilities.map(c=>c.tag)).size,capabilities.length)
  for(const [key,values] of Object.entries({engine:engines,...options,chain:[true]})){
    const valuesHere=capabilities.filter(c=>c.field===key).map(c=>c.value)
    assert.deepEqual(new Set(valuesHere),new Set(values))
  }
  assert.deepEqual(Object.keys(palettes).sort(),[...options.palette].sort())
  assert.equal(new Set(Object.values(palettes).map(p=>JSON.stringify(p.sky))).size,4)
  for(const c of capabilities){
    assert.deepEqual(tagMap[c.tag],[c.field,c.value])
    assert.ok(c.condition && c.test && c.effect)
    assert.ok(Object.isFrozen(c.keywords))
    assert.ok(listVariants([c.tag]).length > 0)
  }
})

test('作品信息、未知名称与冲突不产生可运行配置',()=>{
  for (const input of ['unsupported','__proto__','toString','霓虹','飞船','route ','',null,{tag:'grid',sourceTag:true},{tag:'grid',priority:'exclude'}]) {
    assert.equal(getCoverage(input),null)
    assert.equal(resolveTags(['route',input]).plan,null)
    assert.deepEqual(listVariants([input]),[])
  }
  for(const tags of [['chain','strict','route'],['route','garden'],['grid','short','long'],['mint','neon','grid'],['grid','brisk','calm']]){
    assert.equal(resolveTags(tags).status,'conflict')
    assert.equal(listVariants(tags).length,0)
  }
  assert.equal(resolveTags(['chain']).status,'needs-engine')
  assert.equal(resolveTags(['garden','unsupported']).status,'unmapped')
  assert.deepEqual(resolveTags(['grid','mint','chain','mint']).plan,
    {engine:'grid',params:{palette:'mint',pace:'calm',forgiving:true,target:5},chain:true})
  assert.equal(listVariants(['chain']).length,72)
  assert.equal(listVariants(['strict']).length,72)
  assert.equal(listVariants(['neon','chain','route']).length,6)
})

test('逐项核对现有百科时刻，原始设计标签不能启用功能',()=>{
  let total=0, blocked=0
  for(const game of games) for(const m of game.moments){
    total++
    if(m.sourceTag||m.tag==='unsupported'){
      assert.equal(getCoverage(m),null)
      blocked++
    } else assert.equal(getCoverage(m)?.tag,m.tag,m.id)
  }
  assert.ok(total>blocked && blocked>0)
})

test('按需求检索返回候选，只有规范标签才能直接组装',()=>{
  for(const [q,tag] of [['我想按订单装篮','garden'],['护盾','chain'],['快节奏','brisk'],['走格子','grid'],['选道','route'],['3单','short'],['薄荷绿','mint'],['严 格','strict']]){
    assert.equal(findCapabilities(q)[0]?.tag,tag,q)
    assert.equal(getCoverage(q),null)
  }
  assert.deepEqual(findCapabilities('星际漫游'),[])
  assert.deepEqual(findCapabilities('','玩法').map(c=>c.tag),['route','garden','grid'])
})

const fruits=['berry','pear','grape']
function success(game) {
  const {state:s}=game
  if (s.engine==='garden') {
    for(const [i,n] of s.order.entries()) for(let k=0;k<n;k++) game.input(fruits[i])
    const before=s.score
    assert.equal(s.running,true)
    game.tick(10)
    assert.equal(s.score,before)
    game.input('ship')
  } else if(s.engine==='route'){
    game.input(s.gate.lane)
    game.input(s.gate.speed)
    game.tick(s.slowMs+1)
  }
}
function error(game) {
  const s=game.state
  if(s.engine==='garden') return game.input('ship')
  if(s.engine==='route'){
    game.input(s.gate.lane==='right'?'left':'right')
    return game.tick(s.slowMs+1)
  }
  if(s.cell===20)game.input('up')
  if(s.cell===14)game.input('left')
  if(s.cell===12)game.input('right')
  return game.input(s.cell===15?'right':'down')
}
test('216 个不同配置逐一经生产端校验，按动作获胜并核实节奏差异',()=>{
  assert.equal(variants.length,216)
  assert.equal(new Set(variants.map(v=>v.id)).size,216)
  assert.equal(new Set(variants.map(v=>JSON.stringify(v.plan))).size,216)
  for(const {id,plan,tags} of variants){
    checkRuntime(plan)
    assert.deepEqual(resolveTags(tags).plan,plan)
    const game=createGame(plan),s=game.state, brisk=s.params.pace==='brisk'
    assert.deepEqual(s.params,plan.params)
    assert.equal(s.retries,plan.params.forgiving?2:0)
    if(s.engine==='grid'){
      const path=shortestPath(s.target)
      assert.equal(s.steps,path.length+(brisk?1:4))
      for(const key of path){
        assert.equal(s.status,'playing',id)
        game.input(key)
      }
    } else {
      if(s.engine==='garden')assert.equal(s.limitMs,brisk?8500:18000)
      if(s.engine==='route')assert.deepEqual([s.slowMs,s.fastMs],brisk?[3200,2050]:[5100,3400])
      for(let i=0;i<s.target;i++){
        assert.equal(s.status,'playing',id)
        assert.equal(s.score,i,id)
        success(game)
      }
    }
    assert.equal(s.status,'won',id)
    assert.equal(s.score,plan.params.target,id)
    assert.equal(s.mistakes,0,id)
    assert.equal(s.shield,plan.chain?1:undefined,id)
  }
})

test('216 个配置逐一失败，另测 72 个连胜变体抵消失误且不能叠加',()=>{
  for(const {id,plan} of variants){
    const game=createGame(plan)
    const s=game.state
    if(plan.chain){
      if(s.engine==='grid'){
        for(const key of ['up','up','right','right','right','right']) {
          game.input(key)
          if(s.score===1) assert.equal(s.shield,0,id)
          if(s.score===2) break
        }
      } else {success(game);success(game)}
      assert.equal(s.score,2,id)
      assert.equal(s.shield,1,id)
      assert.equal(error(game),'retry',id)
      assert.deepEqual([s.score,s.shield,s.streak,s.retries],[2,0,0,2],id)
    }
    if(s.params.forgiving){
      assert.equal(error(game),'retry',id)
      assert.equal(error(game),'retry',id)
    }
    assert.equal(error(game),'lost',id)
    assert.equal(s.status,'lost',id)
  }
})

test('订单计时、撤销、方格回退与误触约束',()=>{
  const garden=createGame(resolveTags(['garden','strict']).plan)
  garden.tick(20000)
  assert.equal(garden.state.running,false)
  garden.input('berry')
  garden.input('pear')
  assert.equal(garden.state.score,0)
  assert.equal(garden.input('ship'),'score')
  assert.equal(garden.state.coins,7)
  garden.input('grape')
  assert.equal(garden.input('undo'),'undo')
  assert.equal(garden.tick(18000),'lost')
  const grid=createGame(resolveTags(['grid','chain']).plan)
  for(const k of ['up','up','right','right','right','right'])grid.input(k)
  assert.equal(grid.state.shield,1)
  grid.input('undo')
  assert.deepEqual([grid.state.shield,grid.state.score,grid.state.cell],[0,1,13])
  grid.input('right')
  error(grid)
  grid.input('undo')
  assert.equal(grid.state.shield,0)
  const route=createGame(resolveTags(['route']).plan)
  route.input('fast')
  route.tick(10000)
  assert.equal(route.state.distance,0)
})
