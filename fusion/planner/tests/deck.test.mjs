import assert from 'node:assert/strict'
import test from 'node:test'
import {chooseGame} from '../../../production/choice.mjs'
import {examples} from '../../../production/deck/tests/delivery-cases.mjs'
import {createGame,routes} from '../../../production/deck/rules.mjs'
import {games,compile} from '../../../library/explore.mjs'
import {makePlan} from '../../../studio/model.mjs'
import {adjust,evaluate,settings,inspect,transfer,without,findGame,INTAKE} from '../planner.mjs'
import {explain,differences,overall} from '../effects.mjs'
import {catalogAction,isSplit,canSend} from '../decision.mjs'

const b=examples.find(e=>e.name==='B')
const draft=b.draft
const brief=(text,picks=[])=>({text,picks})
const effect=(input,i)=>{
  const p=input.picks[i], game=findGame(p.gameId)
  return explain(input,game,game.moments.find(m=>m.id===p.momentId))
}
const conflict=brief('组牌，必须霓虹，不要霓虹。')
const split=brief('选航道，控制速度，或是组牌，选路线，送三单，允许重选一次')
const previous=structuredClone(draft)

test('B 的三项来源与实机组牌参数一致，动作按来源识别',()=>{
  const plan=evaluate(draft), s=settings(plan), game=createGame(plan.params).snapshot()
  assert.deepEqual(plan,chooseGame(draft).plan)
  assert.deepEqual(plan.params,b.initial)
  assert.deepEqual(plan.sources.map(row=>row.field),['deck','palette','forgiving'])
  assert.equal(plan.status,'ready')
  assert.deepEqual([s.配色,s.风阻,s.失误后,s.投递目标],['薄荷','高风阻','失误即结束','5 单'])
  assert.deepEqual([+s.首站近岸风力,+s.首站跨岭风力],routes(game).map(x=>x.need))
  assert.equal(+s.重选次数,game.retries)
  assert.equal(+s.金币目标,game.goal)
  assert.equal(effect(draft,0).code,'enabled')
  assert.equal(effect(draft,1).code,'shared')
  assert.equal(effect(draft,2).code,'changed')
  assert.ok(inspect(draft).every(g=>g.entries.every(e=>e.status==='试玩采用')))
  assert.equal(overall(draft).label,'本玩法默认')
  assert.deepEqual(draft,previous)
})

test('移除 B 三个不同来源分别切回旧裁决、保留薄荷、恢复一次重选',()=>{
  const [core,palette,retry]=draft.picks.map(p=>without(draft,p.gameId))
  assert.equal(core.after.playable,false)
  assert.deepEqual(core.after,makePlan(core.next,games,compile))
  assert.ok(core.after.conflicts.length)
  assert.deepEqual(palette.after.params,b.initial)
  assert.deepEqual(palette.changes,['玩法和参数不变'])
  assert.equal(retry.after.params.forgiving,true)
  assert.ok(retry.changes.includes('重选次数 · 0 → 1'))
  assert.equal(overall(retry.next).changes.some(d=>d.key==='重选次数'),false)
  assert.deepEqual(draft,previous)
})

test('排除和锁定各自保留，固定组牌动作不能排除，不能把风阻显示成实时速度',()=>{
  const mintExcluded=adjust(draft,'G3','G3-mint','exclude')
  const plan=evaluate(mintExcluded)
  assert.equal(plan.params.palette,'ink')
  assert.deepEqual(plan.excluded.palette,['dusk','mint'])
  assert.deepEqual(plan.locks,{forgiving:false})
  assert.equal(effect(mintExcluded,1).detail,'配色 · 薄荷 → 墨线')
  assert.ok(!Object.hasOwn(settings(plan),'节奏'))
  const veto=adjust(brief('组牌，送五单'),'D5','D5-unsupported','exclude')
  assert.equal(canSend(evaluate(veto)),false)
  assert.equal(effect(veto,0).code,'conflict')
  assert.equal(canSend(evaluate(conflict)),false)
})

test('逐项识别 D5，不能把卡牌对战、快速决策、黑白画面当成可用组牌选项',()=>{
  const g=findGame('D5')
  assert.match(catalogAction(g,g.moments.find(m=>m.id==='D5-unsupported')),/选一张牌/)
  assert.equal(catalogAction(g,g.moments.find(m=>m.id==='D5-play-av4vbb')),null)
  for(const [id,mid] of [['D5','D5-play-av4vbb'],['C6','C6-ink'],['A2','A2-brisk']]){
    const input=adjust(brief('组牌，送三单'),id,mid,'prefer')
    assert.equal(evaluate(input).status,'unsupported')
    assert.equal(effect(input,0).code,'blocked')
    assert.throws(()=>transfer(input,null,{confirmed:true,accepted:true}),/取舍/)
  }
})

test('否定、二选一与必须同局的权限随创作室，未经确认不预选或裁剪原稿',()=>{
  const noDeck=brief('不要组牌，选航道，控制速度。')
  assert.equal(evaluate(noDeck).engine,'route')
  const same=brief('选航道，控制速度，组牌，两种必须同一局。')
  for (const input of [same,brief(split.text+'，必须联机')]) {
    assert.equal(isSplit(evaluate(input)),false)
    assert.equal(canSend(evaluate(input)),false)
    assert.match(evaluate(input).summary,/同一局|联机/)
    assert.throws(()=>transfer(input,null,{confirmed:true}),/取舍/)
  }
  const result=evaluate(split)
  assert.ok(isSplit(result))
  assert.equal(result.playable,false)
  assert.equal(result.engine,null)
  assert.deepEqual(result.branches.map(b=>[b.plan.engine,b.retryChange]),[['deck',false],['route',true]])
  let stored
  const session={getItem:()=>null,setItem:(key,value)=>{assert.equal(key,INTAKE);stored=JSON.parse(value)}}
  assert.throws(()=>transfer(split,session))
  assert.equal(stored,undefined)
  assert.equal(transfer(split,session,{confirmed:true}),'/studio/?intake=1')
  assert.deepEqual(stored,split)
})

test('旧三类与标准预览一致，跨玩法不报空参数，组牌单选与样例 A 一致',()=>{
  const a=examples.find(e=>e.name==='A')
  assert.deepEqual(evaluate(a.draft).params,a.initial)
  for (const text of ['选航道，控制速度','配货，目标 3 个','走方格，目标 7 个']) {
    const input=brief(text)
    assert.deepEqual(evaluate(input),makePlan(input,games,compile))
    const diff=differences(evaluate(draft),evaluate(input))
    assert.ok(diff.every(row=>row.from!==undefined&&row.to!==undefined))
  }
})
