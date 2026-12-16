import { test } from 'node:test'
import assert from 'node:assert/strict'
import { prepare, readPairs, newSide, closeTrial, choices, summarize, exportRecord, seal,
  ablate, assess, median, logEvent, playable } from '../core.mjs'
import { evidence, connect } from '../trial.mjs'
import { canRecover, openVault } from '../vault.mjs'

// 以下全为合成夹具，仅用来校验导入协议和判读分支，不写入实际研究数据。
const plan = (engine = 'grid', palette = 'mint') => ({
  title: '禁止展示的标题', engine, params: { palette, pace: 'calm', forgiving: true, target: 3, leak: '隐藏' },
  summary: '路径', applied: ['制作方署名']
})
const compile = ({ picks }) => plan(picks.some(p => p.gameId === 'x') ? 'garden' : 'route',
  picks.some(p => p.gameId === 'z') ? 'ink' : 'mint')
const pick = (gameId, momentId) => ({ gameId, momentId, priority: 'prefer' })
const row = (i = 0) => ({ id: 'p' + i, text: '合成原话' + i, picks: [pick('x','a'), pick('x','b'), pick('z','c')] })
const cost = () => ({ model: 'M', base: 'v1', followupSec: 15, capFen: 100,
  feeFen: 10, selectSec: 0, operateSec: 42, waitSec: 30, failures: 0, manualSec: 5 })
const input = (n = 12) => ({
  schema: 'zc-audit/1', kind: 'consented',
  pairs: Array.from({length:n}, (_, i) => ({
    ...row(i), consent: true, author: '演示代号' + i, independent: true,
    anchor: '动作', avoid:'限制', selection:'入选与排除说明', device:'手机', expression:'动作',
    spontaneous: [], prompted:['x','z'], order:i%2 ? 'oral' : 'reference',
    oral:{ maker:'T', plan:plan('grid'), cost:cost() },
    reference:{ maker:'V', plan:plan('garden'), cost:{ ...cost(), operateSec:102, selectSec:22, feeFen:25 } }
  }))
})
const side = extra => ({ ...newSide(), endedAt:Date.now(), actions:1, ...extra })
const ready = r => { r.startedAt = Date.now(); r.sides = { A:side(), B:side() }; return r }
const group = (n, synthetic = false) => prepare(readPairs(synthetic ? input(n).pairs : input(n), synthetic), synthetic, compile)
const mark = (b, wins = 8) => b.trials.forEach((r,i) => {
  ready(r)
  closeTrial(r, i >= wins ? 'neither' : r.map.A === 'reference' ? 'A' : 'B')
})

test('每批打乱题序，12 对两条路径各先试 6 次，提交稿覆盖而完整保留两次自动编译', () => {
  const rows = readPairs(input().pairs, true), calls = []
  const b = prepare(rows, true, x => { calls.push(x); return compile(x) }, () => 0)
  assert.equal(calls.length, 24)
  assert.deepEqual(calls.slice(0,2).map(x => x.picks.length), [0,3])
  assert.equal(calls[0].text, calls[1].text)
  assert.equal(b.trials.filter(x => x.map.A === 'oral').length, 6)
  assert.notDeepEqual(rows.map(x => x.id), b.trials.map(x => x.id))
  for (const r of b.trials) {
    assert.notEqual(r.map.A, r.map.B)
    assert.equal(r.versions.oral.plan.engine, 'grid')
    assert.equal(r.auto.oral.plan.engine, 'route')
    assert.equal(r.versions.reference.submitted, true)
    assert.equal(r.checks.comparable, false)
    assert.equal(r.oral.maker, 'T')
  }
})
test('演练无提交稿或缺一稿时按侧回退，编辑题目不会污染实机', () => {
  const a = row(), b = row(1)
  b.reference = { plan: plan('route') }
  const result = prepare(readPairs([a,b],true),true,compile)
  assert.equal(result.trials.find(r => r.id === 'p0').versions.reference.plan.engine,'garden')
  assert.equal(result.trials.find(r => r.id === 'p1').versions.reference.plan.engine,'route')
  const safe = JSON.stringify(playable(plan()))
  assert.doesNotMatch(safe, /隐藏|标题|署名|路径/)
  assert.equal(playable(plan('other')),null)
  assert.equal(playable(plan('grid','url(https:)')),null)
})
test('逐款移除同一作品所有时刻，每次从原始输入独立重算', () => {
  const r = group(1,true).trials[0]
  const [x,z] = ablate(r, compile)
  assert.deepEqual(x.remaining,[pick('z','c')])
  assert.deepEqual(z.remaining,[pick('x','a'),pick('x','b')])
  assert.deepEqual(x.changes,[{ key:'engine', from:'garden', to:'route' }])
  assert.deepEqual(z.changes,[{ key:'palette', from:'ink', to:'mint' }])
  assert.deepEqual(r.picks,row().picks)
  assert.equal(ablate(r, () => { throw Error() })[0].changes, null)
})
test('拒绝缺同意、演练重用、重复作者或题号、无效提交稿、过量参考、无效费用', () => {
  for (const mutate of [
    x => delete x.consent, x => x.synthetic = true, x => x.author = '演示代号1', x => x.id = 'p1',
    x => x.oral.plan.params.target = 9, x => x.oral.cost.feeFen = -5, x => x.reference.cost.selectSec = 1200,
    x => x.picks.push(pick('u','a'),pick('v','b')), x => x.picks[0].momentId = '<tag>',
    x => x.picks[0].priority = 'guess', x => x.id = 'a/b'
  ]) {
    const d = input(2)
    mutate(d.pairs[0])
    assert.throws(() => readPairs(d,false))
  }
  assert.throws(() => readPairs(input(1), false, [row()]))
  assert.throws(() => readPairs(input(13), false))
  assert.throws(() => readPairs([row()],false))
  assert.throws(() => readPairs({ ...input(), kind:'synthetic' },false))
})
test('实际步数、可信输入和计时分离，重置、空点、失败不能冒充操作', () => {
  assert.equal(evidence({ moves:0 },{ moves:1 },'key'),true)
  assert.equal(evidence({ moves:0 },{ moves:1 },'reset'),false)
  assert.equal(evidence({ moves:1 },{ moves:0 },'click'),false)
  assert.equal(evidence({ moves:0 },{ moves:0, distance:.9 },'touch'),false)
  const r = ready(group(1).trials[0])
  assert.deepEqual(choices(r),['A','B','tie','neither'])
  r.sides.B.actions = 0
  assert.throws(() => closeTrial(r,'A'))
  r.sides.B.failure = 'controls'
  assert.deepEqual(choices(r),['A','neither'])
  assert.throws(() => closeTrial(r,'tie'))
  closeTrial(r,'neither')
  assert.throws(() => closeTrial(r,'A'))
  for (let i=0;i<130;i++) logEvent(r.sides.A,'key')
  assert.equal(r.sides.A.events.length,120)
  assert.equal(r.sides.A.omitted,10)
})
test('不可玩、异常、两版失败和退出单计，未开始不冒充完成', () => {
  const data = [row(),row(1),row(2)]
  const b = prepare(readPairs(data,true),true,({picks}) => {
    if (picks.length) throw Error('禁止显示的异常')
    return {engine:null}
  })
  const [r,s] = b.trials
  assert.equal(r.versions.oral.problem,'unsupported')
  assert.equal(r.versions.reference.problem,'compile')
  r.sides = { A:side({failure:'compile'}), B:side({failure:'unsupported'}) }
  closeTrial(r,'bothFailed')
  closeTrial(s,'exit','time')
  const report = summarize(b)
  assert.equal(report.tally.exit,1)
  assert.equal(report.bothFailed,1)
  assert.equal(report.failedSides,2)
  assert.equal(report.unplayed,1)
  assert.equal(report.tally.reference,0)
  assert.equal(report.play,0)
})
test('挂载或读取状态异常时安全销毁，不输出底层错误', () => {
  for (const code of ['mount','state']) {
    let failed = 0, destroyed = 0
    const s = newSide()
    const fake = () => {
      if (code === 'mount') throw Error('禁止显示的异常')
      return { reset(){}, destroy(){destroyed++}, getState:() => ({ status:'unknown' }) }
    }
    connect({replaceChildren(){}},fake,plan(),s,{failed(){failed++}})
    assert.equal(failed,1)
    assert.equal(destroyed,code === 'mount' ? 0 : 1)
    assert.equal(s.failure,code)
    assert.doesNotMatch(JSON.stringify(s),/禁止显示/)
  }
})
test('只在两位独立交稿、相同条件且费用可比时满足控制条件', () => {
  const r = readPairs(input(1),false)[0]
  assert.equal(assess(r).comparable,true)
  assert.equal(assess(r).extraFen,15)
  for (const mutation of [
    x => x.oral.maker = 'V', x => x.independent = false, x => delete x.reference.plan,
    x => x.oral.cost.capFen++, x => x.oral.cost.model = 'v', x => x.oral.cost.base = 'test',
    x => x.oral.cost.followupSec++, x => x.oral.cost.feeFen = 101, x => delete x.oral.cost.operateSec
  ]) {
    const copy = structuredClone(r)
    mutation(copy)
    assert.equal(assess(copy).comparable,false)
  }
})
test('8/12 和 60 秒含边界，不能把试玩、合成题、缺项或小批次算成达标', () => {
  assert.equal(median([1,9,4,2]),3)
  assert.equal(median([]),null)
  const b = group(12)
  mark(b)
  assert.equal(summarize(b).tally.reference,8)
  assert.equal(summarize(b).extraSec,60)
  assert.match(summarize(b).interpretation,/^达到/)
  for (const r of b.trials) r.checks.extraSec++
  assert.match(summarize(b).interpretation,/^未达到/)
  const c = group(12); mark(c,7)
  assert.match(summarize(c).interpretation,/^未达到/)
  const d = group(11); mark(d)
  assert.match(summarize(d).interpretation,/探索性/)
  const e = group(12,true); mark(e,12)
  assert.equal(summarize(e).comparable,0)
  assert.match(summarize(e).interpretation,/仅检查流程/)
})
test('封存才可导出，省略原话、未开始题目和作者代号，拒绝直接回灌', () => {
  const b = group(2)
  assert.throws(() => exportRecord(b))
  const r = ready(b.trials[0])
  assert.throws(() => seal(b,compile))
  closeTrial(r,'tie')
  seal(b,compile)
  const data = exportRecord(b)
  assert.equal(data.records.length,1)
  assert.equal(data.records[0].autoRemovals.length,2)
  assert.doesNotMatch(JSON.stringify(data),/合成原话|演示代号|制作方署名|禁止展示/)
  assert.throws(() => readPairs(data,false))
  assert.throws(() => seal(b,compile))
})
test('刷新恢复只留密文，错误口令不可恢复，清除后无残留', async () => {
  const saved = new Map()
  globalThis.sessionStorage = { setItem:(k,v)=>saved.set(k,v), getItem:k=>saved.get(k), removeItem:k=>saved.delete(k) }
  try {
    const b = group(1), v = await openVault('fixture-only')
    await v.save(b)
    assert.equal(canRecover(), true)
    assert.doesNotMatch([...saved.values()][0],/合成原话|fixture-only|演示代号/)
    assert.equal(await v.matches('wrong'),false)
    assert.equal(await v.matches('fixture-only'),true)
    await assert.rejects(openVault('wrong',true))
    const copy = await openVault('fixture-only',true)
    assert.deepEqual(copy.previous,b)
    copy.clear()
    assert.equal(canRecover(),false)
  } finally { delete globalThis.sessionStorage }
})
