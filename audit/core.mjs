// 仅供独立盲测台。所有进入实机的字段重新构造，不把题目和来源交给挂载器。
const paths = ['oral', 'reference']
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const validText = (x, n) => typeof x === 'string' && x.trim().length > 0 && x.length <= n
const token = x => validText(x, 64) && /^[\p{L}\p{N}_.:-]+$/u.test(x)
const check = (ok, why) => { if (!ok) throw new Error(why) }
const number = x => Number.isSafeInteger(x) && x >= 0 && x <= 1e9
export const failureLabels = {
  compile: '编译异常', unsupported: '未生成可玩版本', malformed: '参数无效',
  mount: '启动失败', state: '运行状态异常', reset: '重置失败',
  stuck: '画面卡住', controls: '操作无反应', broken: '显示或功能异常',
}
export const exitLabels = {
  voluntary: '主动结束', time: '时间不够', unclear: '不知如何操作',
  discomfort: '不适合继续', interrupt: '页面中断', other: '其他或未说明',
}
export const choiceLabels = { A: '甲版', B: '乙版', tie: '没区别', neither: '都不要' }
export const sideLabel = k => k === 'A' ? '甲' : '乙'
export const pathLabel = k => k === 'oral' ? '口述版' : '参考版'
const keys = ['palette', 'pace', 'forgiving', 'target']
const fields = ['engine', ...keys]
export const fieldLabels = { engine: '玩法', pace: '节奏', palette: '色调', forgiving: '允许重试', target: '目标数' }
export const display = v => ({
  route: '航线', garden: '采收', grid: '解谜', dusk: '暮色', mint: '薄荷',
  neon: '霓虹', ink: '水墨', calm: '舒缓', brisk: '明快', true: '是', false: '否', null: '无'
})[v] ?? String(v)

export function playable(p) {
  if (!record(p) || ![null, 'route', 'garden', 'grid'].includes(p.engine)) return null
  if (p.engine === null) return { engine: null }
  const q = p.params
  if (!record(q) || !['mint', 'ink', 'neon', 'dusk'].includes(q.palette) ||
      !['calm', 'brisk'].includes(q.pace) || typeof q.forgiving !== 'boolean' ||
      ![3, 5, 7].includes(q.target)) return null
  return {
    title: '匿名试玩', summary: '', applied: [], gaps: [], conflicts: [], questions: [],
    engine: p.engine, params: Object.fromEntries(keys.map(k => [k, q[k]]))
  }
}

function compileOne(compile, text, picks) {
  try {
    const p = compile({ text, picks: structuredClone(picks) })
    const plan = playable(p)
    return { plan, problem: !plan ? 'malformed' : !plan.engine ? 'unsupported' : null,
      gaps: p?.gaps?.length || 0, conflicts: p?.conflicts?.length || 0 }
  } catch { return { plan: null, problem: 'compile' } }
}

export function diff(full, less) {
  const a = full.plan, b = less.plan
  if (!a || !b || (!a.engine && !b.engine)) return null
  const changes = []
  for (const key of fields) {
    if (key !== 'engine' && (!a.params || !b.params)) continue
    const from = key === 'engine' ? a.engine : a.params[key]
    const to = key === 'engine' ? b.engine : b.params[key]
    if (from !== to) changes.push({ key, from, to })
  }
  return changes
}

export function ablate(row, compile) {
  // 同款所有时刻一起移除。每次都从完整输入重算，独立提交稿不冒充重编结果。
  return [...new Set(row.picks.map(x => x.gameId))].map(gameId => {
    const remaining = row.picks.filter(x => x.gameId !== gameId)
    const less = compileOne(compile, row.text, remaining)
    return { gameId, remaining, less, changes: diff(row.auto.reference, less) }
  })
}

const amounts = ['followupSec', 'capFen', 'feeFen', 'selectSec', 'operateSec', 'waitSec', 'failures', 'manualSec']
function readSide(raw, fail) {
  if (raw === undefined) return {}
  fail(record(raw), '制作记录格式不对')
  const side = {}
  if (raw.plan !== undefined) {
    side.plan = playable(raw.plan)
    fail(side.plan, '提交方案的玩法或参数无效')
  }
  if (raw.maker !== undefined) {
    fail(token(raw.maker), '请用制作者代号')
    side.maker = raw.maker
  }
  if (raw.cost !== undefined) {
    fail(record(raw.cost), '请检查费用记录')
    side.cost = {}
    for (const k of [...amounts, 'model', 'base']) if (raw.cost[k] !== undefined) {
      fail(amounts.includes(k) ? number(raw.cost[k]) : validText(raw.cost[k], 100), '费用、时间或制作条件格式不对')
      side.cost[k] = raw.cost[k]
    }
    const c = side.cost
    fail(!(c.selectSec > c.operateSec), '选参考时间不能超过总操作时间')
  }
  return side
}

export function assess(r) {
  const a = r.oral, b = r.reference, x = a.cost, y = b.cost
  const reasons = []
  const bothSubmitted = !!(a.plan && b.plan)
  const distinctMakers = !!(a.maker && b.maker && a.maker !== b.maker)
  const independent = !!(bothSubmitted && distinctMakers && r.independent)
  if (!independent) reasons.push('两份独立提交未确认')
  const complete = [x, y].every(c => c && [...amounts, 'model', 'base'].every(k => c[k] !== undefined))
  if (!complete) reasons.push('时间、费用或制作条件有缺项')
  if (x && y) {
    if (x.capFen !== y.capFen) reasons.push('费用上限不同')
    if (x.model !== y.model || x.base !== y.base) reasons.push('模型或起点不同')
    if (x.followupSec !== y.followupSec) reasons.push('追问时间不同')
    if (x.feeFen > x.capFen || y.feeFen > y.capFen) reasons.push('有版本超出预算')
    if (x.selectSec > 0) reasons.push('口述版记录了选参考时间')
  }
  const comparable = !reasons.length
  if (!r.picks.length) reasons.push('未选参考')
  if (!r.anchor || !r.avoid || !r.selection || !r.device || !r.expression ||
      !r.order || !r.spontaneous || !r.prompted) reasons.push('原意、选题或追问记录不全')
  return {
    bothSubmitted, distinctMakers, independent, comparable, reasons,
    extraFen: number(x?.feeFen) && number(y?.feeFen) ? y.feeFen - x.feeFen : null,
    extraSec: number(x?.operateSec) && number(y?.operateSec) ? y.operateSec - x.operateSec : null
  }
}

const normalizeText = x => x.normalize('NFKC').replace(/\s+/gu, '')
const unmarked = x => (x.synthetic === undefined || x.synthetic === false) &&
  x.source !== 'synthetic' && x.kind !== 'synthetic' && x.simulated !== true

export function readPairs(input, synthetic, lab = [], catalog) {
  if (!synthetic) check(record(input) && unmarked(input) && input.kind === 'consented' && input.schema === 'zc-audit/1',
    '仅接受标有同意来源的第 1 版计划，不能导入演练或结果文件。')
  const rows = synthetic ? input : input.pairs
  check(Array.isArray(rows) && rows.length > 0 && rows.length <= 12, '每批需有 1 至 12 对。')
  const ids = new Set(), authors = new Set()
  const practiceTexts = new Set(lab.flatMap(t => [t.text, t.raw]).filter(Boolean).map(normalizeText))
  return rows.map((raw, i) => {
    const fail = (ok, why) => check(ok, '第 ' + (i + 1) + ' 对，' + why + '。')
    fail(record(raw), '计划应为对象')
    const id = synthetic && typeof raw.id === 'number' ? String(raw.id) : raw.id
    fail(token(id) && !ids.has(id), '编号无效或重复')
    ids.add(id)
    fail(validText(raw.text, 3000), '缺少原话或超过 3000 字')
    fail(Array.isArray(raw.picks) && raw.picks.length <= 60, '请检查参考列表')
    const picks = raw.picks.map(p => {
      fail(record(p) && token(p.gameId) && token(p.momentId) &&
        ['must', 'prefer', 'exclude'].includes(p.priority), '参考时刻或优先级无效')
      return { gameId: p.gameId, momentId: p.momentId, priority: p.priority }
    })
    fail(new Set(picks.map(x => x.gameId)).size <= 3, '最多三款参考')
    const r = { id, text: raw.text, picks, oral: {}, reference: {} }
    if (synthetic) {
      for (const k of paths) r[k] = readSide(raw[k], fail)
      return r
    }
    fail(raw.consent === true && unmarked(raw) && token(raw.author) && !authors.has(raw.author),
      '需要逐题同意和不重复的作者代号，禁止混入合成样本')
    if (catalog) for (const p of picks) {
      fail(catalog.some(g => g.id === p.gameId && g.moments.some(m => m.id === p.momentId)),
        '存在未收录的作品或时刻，请核对代号')
    }
    if (raw.raw !== undefined) {
      fail(validText(raw.raw, 3000), '封存原话格式不对')
      r.raw = raw.raw
    }
    fail(![raw.text, raw.raw].filter(Boolean).some(t => practiceTexts.has(normalizeText(t))), '原话与合成演练相同')
    authors.add(raw.author)
    Object.assign(r, { consent: true, author: raw.author, independent: raw.independent === true })
    for (const key of ['anchor', 'avoid', 'selection', 'device', 'expression', 'followup', 'excluded']) {
      if (raw[key] === undefined) continue
      fail(validText(raw[key], 500), '请检查原意和选题记录')
      r[key] = raw[key]
    }
    if (raw.order !== undefined) {
      fail(paths.includes(raw.order), '追问顺序须填先问的一方')
      r.order = raw.order
    }
    for (const key of ['prompted', 'spontaneous']) {
      if (raw[key] === undefined) continue
      fail(Array.isArray(raw[key]) && raw[key].length <= 60 && raw[key].every(token), '请用作品代号列表')
      r[key] = [...raw[key]]
    }
    for (const k of paths) r[k] = readSide(raw[k], fail)
    return r
  })
}

function shuffle(items, random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

export function prepare(rows, synthetic, compile, random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) {
  const offset = random() < 0.5 ? 1 : 0
  const order = shuffle(rows.map((_, i) => paths[(i + offset) % 2]), random)
  const trials = shuffle([...rows], random).map((r, i) => {
    const auto = {}, versions = {}
    for (const k of paths) {
      auto[k] = compileOne(compile, r.text, k === 'oral' ? [] : r.picks)
      const plan = r[k].plan
      versions[k] = plan ? { plan, problem: plan.engine ? null : 'unsupported', submitted: true } : auto[k]
    }
    const checks = assess(r)
    if (synthetic) Object.assign(checks, { comparable: false, reasons: ['合成演练，不判断成本可比性'] })
    const map = { A: order[i], B: order[i] === 'oral' ? 'reference' : 'oral' }
    return { ...r, auto, versions, checks, map, sides: {}, result: null, startedAt: null }
  })
  return { synthetic, openedAt: Date.now(), sealedAt: null, trials }
}

export function newSide() {
  return { startedAt: Date.now(), visibleMs: 0, mountMs: 0, actions: 0, resets: 0, firstActionMs: null,
    status: null, failure: null, events: [], omitted: 0, hidden: 0 }
}
export function logEvent(side, type, changed = false) {
  if (side.events.length < 120) side.events.push({ type, atMs: side.visibleMs, status: side.status, changed })
  else side.omitted++
}
export function choices(r) {
  const { A, B } = r.sides
  if (![A, B].every(s => s?.endedAt && (s.actions || s.failure))) return []
  if (A.failure && B.failure) return []
  if (A.failure) return ['B', 'neither']
  if (B.failure) return ['A', 'neither']
  return Object.keys(choiceLabels)
}
export function closeTrial(r, value, reason = null) {
  check(!r.result, '该题已封存。')
  if (value === 'exit') check(Object.hasOwn(exitLabels, reason), '未选择退出原因。')
  else if (value === 'bothFailed') check(r.sides.A?.failure && r.sides.B?.failure, '尚有可用版本。')
  else check(choices(r).includes(value), '尚未完成两版操作或所选版本无效。')
  r.result = { value, reason, chosen: r.map[value] ?? null, at: Date.now() }
}

export function median(list) {
  if (!list.length) return null
  const a = [...list].sort((x, y) => x - y), n = a.length
  return (a[Math.floor(n / 2)] + a[Math.floor((n - 1) / 2)]) / 2
}
export function summarize(batch) {
  const finished = batch.trials.filter(r => r.result)
  const tally = { oral: 0, reference: 0, tie: 0, neither: 0, exit: 0, bothFailed: 0 }
  const operations = [], play = [], issues = new Set()
  let failedSides = 0, comparable = 0, bothFailed = 0, sameParams = 0, noAutoComparison = 0
  for (const r of finished) {
    tally[r.result.chosen ?? r.result.value]++
    const a = r.sides.A, b = r.sides.B
    failedSides += Number(!!a?.failure) + Number(!!b?.failure)
    if (a?.failure && b?.failure) bothFailed++
    if (r.checks.comparable) comparable++
    if (diff(r.versions.oral, r.versions.reference)?.length === 0) sameParams++
    if (r.auto.reference.problem || r.auto.oral.problem) noAutoComparison++
    if (r.checks.extraSec !== null) operations.push(r.checks.extraSec)
    if (a?.actions && b?.actions && !a.failure && !b.failure && a.endedAt && b.endedAt)
      play.push((a.visibleMs - b.visibleMs) * (r.map.A === 'reference' ? 1 : -1) / 1000)
    for (const why of r.checks.reasons) issues.add(why)
  }
  if (batch.synthetic) issues.add('合成演练不计真人')
  if (finished.length !== 12) issues.add('不足 12 对已封存记录')
  if (!finished.some(r => r.spontaneous?.length === 0)) issues.add('未记录自发点名零款的案例')
  if (finished.filter(r => r.order === 'reference').length !== 6) issues.add('追问顺序未各半')
  const extraSec = median(operations)
  const interpretation = batch.synthetic ? '仅检查流程，不判断参考增益。' : issues.size ?
    '条件不完整，仅作探索性记录。' : tally.reference >= 8 && extraSec <= 60 ?
      '达到候选门槛，值得换题复测。' : '未达到换题复测的候选门槛。'
  return { synthetic: batch.synthetic, total: batch.trials.length, completed: finished.length,
    unplayed: batch.trials.length - finished.length, tally, failedSides, bothFailed, comparable,
    sameParams, noAutoComparison, operations: operations.length, extraSec, play: play.length, playExtraSec: median(play),
    issues: [...issues], interpretation }
}

export function seal(batch, compile) {
  check(!batch.sealedAt, '该批已封存。')
  check(!batch.trials.some(r => r.startedAt && !r.result), '有未结束的试玩。')
  for (const r of batch.trials) if (r.result) r.removals = ablate(r, compile)
  batch.sealedAt = Date.now()
}

// 导出不带原话、作者、制作者、访谈文本、完整计划书或未开始的题目。
export function exportRecord(batch) {
  check(batch.sealedAt, '请先封存。')
  return {
    schema: 'zc-audit-result/1', kind: batch.synthetic ? 'synthetic' : 'consented',
    openedAt: batch.openedAt, sealedAt: batch.sealedAt, summary: summarize(batch),
    scope: '逐对计算参考减口述的作者操作秒数中位数，不含等待和实机试玩。失败、拒选和退出保留。身份、同意与独立性由主持人线下确认。不能推算交付率、市场需求或显著性。',
    records: batch.trials.filter(r => r.result).map(r => ({
      id: r.id, consent: !!r.consent, startedAt: r.startedAt, order: r.order,
      spontaneous: r.spontaneous, prompted: r.prompted, picks: r.picks, map: r.map, sides: r.sides,
      result: r.result, checks: r.checks, oralCost: r.oral.cost, referenceCost: r.reference.cost,
      versions: r.versions, auto: r.auto, autoRemovals: r.removals
    }))
  }
}
