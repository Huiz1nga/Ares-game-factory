import test from 'node:test'
import assert from 'node:assert/strict'
import { pairs } from '../../lab/pairs.mjs'
import { games } from '../../library/catalog.mjs'
import { compile } from '../../fusion/index.mjs'
import { readPairs, prepare, ablate, diff, playable, exportRecord } from '../core.mjs'

test('共用 12 道合成题的独立提交优先，编译器基准完整保留，不能解读为真人', () => {
  const raw = structuredClone(pairs)
  const b = prepare(readPairs(pairs, true), true, compile)
  assert.equal(b.trials.length, 12)
  for (const r of b.trials) {
    const original = pairs.find(x => x.id === r.id)
    assert.equal(r.checks.comparable, false)
    assert.equal(r.result, null)
    for (const k of ['oral','reference']) {
      const auto = compile({text:r.text,picks:k === 'oral' ? [] : r.picks})
      assert.deepEqual(r.auto[k].plan, playable(auto))
      assert.ok(original[k].plan)
      assert.deepEqual(r.versions[k].plan, playable(original[k].plan))
      assert.equal(r.versions[k].submitted, true)
      assert.ok(r.versions[k].plan.engine)
    }
    const removed = ablate(r, compile)
    assert.equal(removed.length, new Set(r.picks.map(p => p.gameId)).size)
    for (const item of removed) {
      assert.ok(!item.remaining.some(x => x.gameId === item.gameId))
      if (!r.auto.reference.plan?.engine && !item.less.plan?.engine) assert.equal(item.changes,null)
    }
    assert.ok(r.picks.every(p => games.some(g => p.gameId === g.id && g.moments.some(m => m.id === p.momentId))))
  }
  assert.throws(() => exportRecord(b))
  assert.deepEqual(pairs,raw)
})

test('同意导入拒绝只改包装的合成题、合成原话、无效时刻和混入的模拟标记', () => {
  const candidate = { schema:'zc-audit/1',kind:'consented',pairs:[{...pairs[0],author:'fixture',consent:true}] }
  const run = () => readPairs(candidate,false,pairs,games)
  assert.throws(run,/合成/)
  candidate.pairs[0].text = '夹具 004'
  candidate.pairs[0].raw = '　' + pairs[0].raw + ' '
  assert.throws(run,/合成/)
  delete candidate.pairs[0].raw
  candidate.pairs[0].source = 'synthetic'
  assert.throws(run,/合成/)
  delete candidate.pairs[0].source
  assert.equal(run().length,1)
  candidate.pairs[0].picks = [{gameId:'E2',momentId:'无此时刻',priority:'prefer'}]
  assert.throws(run,/未收录/)
})
test('缺少两份可玩基准时不把无法比较写成没有变化', () => {
  const absent = {plan:{engine:null}}
  assert.equal(diff(absent,absent),null)
  assert.equal(diff({plan:null},absent),null)
})
