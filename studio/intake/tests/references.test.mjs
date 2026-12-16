import test from 'node:test'
import assert from 'node:assert/strict'
import {examples} from '../../../production/deck/tests/delivery-cases.mjs'
import {revise} from '../../../production/deck/compiler.mjs'
import {empty,getPick,preview,setPick,payload,samples,categories} from '../guide.mjs'
import {candidateHint,selectedHint,startsDeck,findReferences,selectionSummary,exclusions} from '../references.mjs'

const {draft,initial,patch,forbidden}=examples.find(sample=>sample.name==='B')
const [cards,color,rule]=draft.picks
const apply=(s,p,priority=p.priority)=>setPick(s,p.gameId,p.momentId,priority)
const full=()=>draft.picks.reduce((s,p)=>apply(s,p),{...empty(),idea:draft.text})
test('样本 B 逐项搜索，单独验证组牌动作，不能扩大到同作其他标签',()=>{
  assert.equal(samples.length,4)
  assert.deepEqual(categories.slice(0,4).map(c=>c[0]),['route','garden','grid','deck'])
  const s={...empty(),idea:draft.text}
  for(const p of draft.picks){
    const {game}=getPick(p)
    assert.equal(findReferences(game.title,true)[0].id,p.gameId)
  }
  const {game,moment}=getPick(cards)
  assert.equal(moment.tag,'unsupported')
  assert.equal(startsDeck(game,moment),true)
  assert.match(candidateHint(game,moment),/可开启组牌送货/)
  const other=game.moments.find(m=>m.id==='D5-play-av4vbb')
  assert.equal(startsDeck(game,other),false)
  assert.match(candidateHint(game,other),/仅记录/)
  assert.deepEqual(s.picks,[])
  assert.equal(preview(s).playable,false)
  assert.equal(preview(apply(s,cards)).engine,'deck')
  const unsupported=apply(full(),{...cards,momentId:other.id})
  assert.equal(preview(unsupported).playable,false)
  assert.match(selectionSummary(preview(unsupported)),/卡组构筑与卡牌对战/)
})
test('样本 B 组牌、薄荷、风阻与严格失误逐项可核实，偏好可改，锁定和排除不可改',()=>{
  const s=full(),p=preview(s)
  assert.deepEqual(payload(s),draft)
  assert.deepEqual(p.params,initial)
  assert.deepEqual(p.sources.map(r=>r.field),['deck','palette','forgiving'])
  assert.match(selectedHint(cards,p),/必须保留.*组牌送货/)
  assert.match(selectedHint(color,p),/已采用.*薄荷绿.*可改版/)
  assert.match(selectedHint(rule,p),/已锁定.*失误即结束/)
  assert.deepEqual(exclusions(p),['暮色配色'])
  assert.deepEqual(revise(p,patch).params,{...initial,...patch})
  assert.throws(()=>revise(p,forbidden),/锁定|排除/)
  assert.throws(()=>revise(p,{palette:'dusk'}),/锁定|排除/)
})
test('排除、冲突和移除实时改变判定，不把原话给出的默认颜色归因于已移除的参考',()=>{
  const s=full()
  const noCards=preview(apply(s,cards,'exclude'))
  assert.notEqual(noCards.engine,'deck')
  assert.match(selectedHint({...cards,priority:'exclude'},noCards),/已排除/)
  const notMint=preview(apply(s,color,'exclude'))
  assert.equal(notMint.params.palette,'ink')
  assert.match(selectedHint({...color,priority:'exclude'},notMint),/已排除薄荷绿.*墨线/)
  assert.deepEqual(exclusions(notMint),['暮色配色','薄荷绿配色'])
  const noStrict=preview(apply(s,rule,'exclude'))
  assert.equal(noStrict.params.forgiving,true)
  assert.match(selectedHint({...rule,priority:'exclude'},noStrict),/已排除失误即结束.*允许重选/)
  const conflict=preview({...s,notes:'必须允许重选。'})
  assert.equal(conflict.playable,false)
  assert.match(selectionSummary(conflict),/冲突/)
  assert.match(selectedHint(rule,conflict),/待解决冲突/)
  const removed=preview(apply(s,color,null))
  assert.equal(removed.params.palette,'mint')
  assert.equal(removed.sources.some(r=>r.gameId===color.gameId),false)
  assert.deepEqual(payload(s),draft)
})
