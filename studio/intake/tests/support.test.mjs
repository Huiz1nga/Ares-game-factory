import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startsDeck,readyGame} from '../../../library/support.mjs'
import {games} from '../../../library/database.mjs'
import {compile} from '../../../production/deck/compiler.mjs'
import {chooseGame} from '../../../production/choice.mjs'
import {empty,getPick,preview} from '../guide.mjs'
import {candidateHint,selectedHint,findReferences,roleOf} from '../references.mjs'

const cases=JSON.parse(readFileSync(new URL('../../../docs/pm/tools/cross-reference-cases.json',import.meta.url),'utf8'))
function sample({text,picks}){
  return {...empty(),idea:text,picks:picks.map(([,gameId,momentId,,priority])=>({gameId,momentId,priority}))}
}

test('全库逐项单独编译，比对共享判定与 64 个组牌动作、63 款作品',()=>{
  const baseline=JSON.parse(readFileSync(new URL('./deck-actions.json',import.meta.url),'utf8'))
  assert.equal(baseline.length,64)
  assert.equal(new Set(baseline.map(([id])=>id)).size,63)
  const ids=new Set(),actions=new Set()
  let negative=0
  for(const game of games){
    for(const m of game.moments){
      const input={text:'',picks:[{gameId:game.id,momentId:m.id,priority:'prefer'}]}
      const expected=compile(input,[game]).playable
      const actual=startsDeck(game,m)
      assert.equal(actual,expected,m.id)
      if(!expected){negative++;continue}
      assert.equal(chooseGame(input).plan.engine,'deck')
      assert.equal(roleOf(game,m),'玩法')
      assert.match(candidateHint(game,m),/组牌送货/)
      ids.add(game.id)
      actions.add(JSON.stringify([game.id,m.id]))
    }
    assert.equal(readyGame(game),!!game.ready||ids.has(game.id),game.id)
  }
  // 允许百科继续扩充，同时保证这批 64 条没有被别的新增条目替代。
  for(const pair of baseline)assert.ok(actions.has(JSON.stringify(pair)),pair.join('/'))
  assert.ok(negative>25000)
  const dual=games.find(g=>g.id==='east-yugioh-master-duel')
  assert.equal(dual.ready,false)
  assert.equal(readyGame(dual),true)
  assert.ok(findReferences(dual.title,true).includes(dual))
  const build=dual.moments.find(m=>m.label==='组建卡组')
  assert.equal(startsDeck(dual,build),true)
  assert.equal(startsDeck(games.find(g=>g.id==='D5'),build),false)
  assert.equal(startsDeck(dual,{id:'missing',label:'组建卡组'}),false)
  assert.equal(startsDeck(dual,build),true)
})
test('复审 A 分别提取组牌、墨线与失误处理，排除项限制后续改版',()=>{
  const state=sample(cases.deck),p=preview(state)
  assert.deepEqual(state.picks.map(pick=>{
    const {game,moment}=getPick(pick)
    return roleOf(game,moment)
  }),['玩法','画风','手感'])
  assert.deepEqual(p.params,{target:7,pace:'calm',forgiving:false,palette:'ink'})
  assert.match(selectedHint(state.picks[0],p,state),/组牌送货/)
  assert.match(selectedHint(state.picks[1],p,state),/墨线配色.*可改版/)
  assert.match(selectedHint(state.picks[2],p,state),/已排除允许重选一次.*失误即结束.*改版也不能选/)
  assert.equal(preview({...state,notes:cases.variations.online.suffix}).playable,false)
})
test('复审 B 已排除 7 颗，当前仍是 5 颗，锁定霓虹，探索房间仍仅记录',()=>{
  const state=sample(cases.grid),p=preview(state)
  assert.equal(p.engine,'grid')
  assert.match(selectedHint(state.picks[1],p,state),/已锁定.*霓虹/)
  assert.match(selectedHint(state.picks[2],p,state),/仍为5 颗晶石.*不能选7 颗晶石/)
  const plus=sample({...cases.grid,picks:[...cases.grid.picks,cases.variations.only.add]})
  assert.match(selectedHint(plus.picks[3],preview(plus),plus),/仅记录/)
  assert.equal(preview({...state,notes:cases.variations.conflict.suffix}).playable,false)
})
test('移除后数值相同，区分玩法默认值、原话导致的相同值和真实改动',()=>{
  const base=sample(cases.deck)
  const trial={...base,picks:[base.picks[0],{...base.picks[2],priority:'must'}]}
  const def=preview(trial)
  assert.match(selectedHint(trial.picks[1],def,trial),/已锁定.*默认值相同.*去掉此项仍不变/)
  const same={...base,idea:base.idea+'墨线。'}
  const hint=selectedHint(same.picks[1],preview(same),same)
  assert.match(hint,/去掉此项仍是墨线配色/)
  assert.doesNotMatch(hint,/默认值/)
  assert.doesNotMatch(selectedHint(base.picks[1],preview(base),base),/仍是|默认值/)
  const chain={...empty(),idea:'走方格。',picks:[{gameId:'BAL',momentId:'BAL-guard',priority:'must'}]}
  assert.match(selectedHint(chain.picks[0],preview(chain),chain),/抵消一次失误/)
})
