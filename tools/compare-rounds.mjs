#!/usr/bin/env node
// Cross-round evidence audit. Status labels, elapsed wall time, and stored
// hashes are deliberately excluded: they cannot establish gameplay progress.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(process.cwd())
const evidence = resolve(root, 'docs/pm/evidence')
const expectedQuestions = 100
const presentationalConfig = new Set(['world', 'look', 'grade', 'tempo'])
const canonical = value => JSON.stringify(value, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(key => [key, v[key]]))
    : v)
const digest = value => createHash('sha256').update(canonical(value)).digest('hex')
const fail = message => { throw new Error(message) }

function validateReferenceIds(row, label, strict) {
  if (!Array.isArray(row.ids)) fail(`${label}: lacks selected references`)
  if (!strict) return
  if (row.ids.length !== 3 || row.ids.some(id => typeof id !== 'string' || !id.trim()) || new Set(row.ids).size !== 3) {
    fail(`${label}: expected three distinct stable reference IDs`)
  }
}
function validateReplay(input, label) {
  if (!input || !Array.isArray(input.tape) || !Array.isArray(input.events)) fail(`${label}: lacks replay evidence`)
  if (!Number.isInteger(input.frames) || input.frames < 0) fail(`${label}: invalid replay frame count`)
  if (!input.tape.length || !input.events.length) fail(`${label}: empty replay evidence`)
  let stepped = 0
  for (const item of input.tape) {
    if (!Array.isArray(item) || item.length !== 2 || !Number.isInteger(item[0]) || !Number.isInteger(item[1]) || item[1] < 1) fail(`${label}: invalid input tape`)
    stepped += item[1]
  }
  if (stepped !== input.frames) fail(`${label}: tape length does not equal frames`)
  let at = -1
  for (const event of input.events) {
    if (!Array.isArray(event) || event.length !== 2 || !Number.isInteger(event[0]) || !Number.isFinite(event[1]) || event[0] < at || event[0] > input.frames) fail(`${label}: invalid score events`)
    at = event[0]
  }
  if (typeof input.end !== 'string' || typeof input.status !== 'string' || !Number.isFinite(input.score) || !Number.isFinite(input.target) || typeof input.reset !== 'boolean') {
    fail(`${label}: lacks terminal state`)
  }
}
function recipeEvidence(recipe) {
  if (!recipe || typeof recipe !== 'object') return null
  const { title, name, label, ...stable } = recipe
  return stable
}
function configEvidence(config) {
  if (!config || typeof config !== 'object') return null
  const rules = {}, presentation = {}
  for (const [key, value] of Object.entries(config)) (presentationalConfig.has(key) ? presentation : rules)[key] = value
  return { rules, presentation }
}

export function selectedEvidence(row) {
  const label = `row ${row?.n}`
  if (!row || !Number.isInteger(row.n)) fail(`${label}: lacks n`)
  validateReferenceIds(row, label, false)
  validateReplay(row.input, label)
  const config = configEvidence(row.config)
  const recipe = recipeEvidence(row.recipe)
  if (!config || !recipe) fail(`${label}: lacks recipe or config`)
  const input = row.input
  return {
    ids: row.ids,
    recipe,
    ruleConfig: config.rules,
    presentationConfig: config.presentation,
    // elapsedMs and input.hash are intentionally omitted.
    input: { tape: input.tape, frames: input.frames },
    scoreEvents: input.events,
    terminal: { end: input.end, status: input.status, score: input.score, target: input.target, reset: input.reset }
  }
}

export function readRound(base, round, { strict = false } = {}) {
  const dir = resolve(base, `round${round}`)
  const file = resolve(dir, 'as-chosen.jsonl')
  if (!file.startsWith(resolve(base) + '/') && !file.startsWith(resolve(base) + '\\')) fail(`unsafe round ${round}`)
  if (!existsSync(file)) fail(`round ${round}: missing as-chosen.jsonl`)
  const lines = readFileSync(file, 'utf8').trim().split(/\r?\n/).filter(Boolean)
  if (!lines.length) fail(`round ${round}: empty as-chosen.jsonl`)
  if (strict && lines.length !== expectedQuestions) fail(`round ${round}: expected exactly ${expectedQuestions} rows, found ${lines.length}`)
  const rows = lines.map((line, index) => {
    let row
    try { row = JSON.parse(line) } catch { fail(`round ${round}: invalid JSON at line ${index + 1}`) }
    if (row.n !== index + 1) fail(`round ${round}: expected n=${index + 1}, found ${row.n}`)
    validateReferenceIds(row, `round ${round} row ${index + 1}`, strict)
    return row
  })
  const strictFile = resolve(dir, 'strict.json')
  if (!existsSync(strictFile)) fail(`round ${round}: missing strict.json`)
  try { JSON.parse(readFileSync(strictFile, 'utf8')) } catch { fail(`round ${round}: invalid strict.json`) }
  return rows
}

export function discoverRounds(base = evidence) {
  if (!existsSync(base)) fail(`missing evidence directory: ${base}`)
  return readdirSync(base, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && /^round\d+$/.test(entry.name))
    .map(entry => Number(entry.name.slice(5))).sort((a, b) => a - b)
}

export function compareRounds(rounds, records) {
  if (rounds.length < 2) fail('need at least two rounds')
  const baseline = records.get(rounds[0])
  if (!baseline?.length) fail('baseline has no rows')
  const width = baseline.length
  const pairs = []
  for (let p = 1; p < rounds.length; p++) {
    const before = records.get(rounds[p - 1]), after = records.get(rounds[p])
    if (!before || !after || before.length !== width || after.length !== width) fail(`round ${rounds[p]}: row count changed; cannot claim comparable progress`)
    const changed = { recipe: [], ruleConfig: [], presentationConfig: [], input: [], scoreEvents: [], terminal: [] }
    const unavailable = []
    for (let i = 0; i < width; i++) {
      const aRow = before[i], bRow = after[i]
      if (!Array.isArray(aRow.ids) || !Array.isArray(bRow.ids) || aRow.ids.length !== bRow.ids.length || aRow.ids.some((id, n) => id !== bRow.ids[n])) {
        fail(`round ${rounds[p]} row ${i + 1}: selected references changed; cannot treat as the same fixed test`)
      }
      let a, b
      try { a = selectedEvidence(aRow); b = selectedEvidence(bRow) } catch { unavailable.push(i + 1); continue }
      for (const key of Object.keys(changed)) if (digest(a[key]) !== digest(b[key])) changed[key].push(i + 1)
    }
    const compared = width - unavailable.length
    // Keep historical stasis visible even when a subset is unplayable. Gate
    // status below separately rejects that incomplete pair.
    const unchanged = compared > 0 && Object.values(changed).every(list => list.length === 0)
    pairs.push({ from: rounds[p - 1], to: rounds[p], changed, unavailable, compared, complete: unavailable.length === 0, unchanged })
  }
  return { rounds, questions: width, pairs, unchangedPairs: pairs.filter(pair => pair.unchanged).length }
}

function parseRounds(args, available) {
  const at = args.indexOf('--rounds')
  if (at === -1) return available
  const raw = args[at + 1]
  if (!raw) fail('--rounds needs comma-separated numbers')
  const selected = raw.split(',').map(Number)
  if (selected.some(n => !Number.isInteger(n)) || new Set(selected).size !== selected.length) fail('invalid --rounds list')
  return selected.sort((a, b) => a - b)
}

export function gateStatus(result) {
  const latest = result.pairs.at(-1)
  if (!latest || !latest.complete) return { code: 3, reason: 'latest pair is incomplete or lacks comparable gameplay evidence' }
  if (latest.unchanged) return { code: 2, reason: 'latest pair has no material evidence change' }
  if (!latest.changed.scoreEvents.length && !latest.changed.terminal.length) return { code: 2, reason: 'configuration or inputs changed without a scoring or outcome change' }
  return { code: 0, reason: 'latest pair is complete with a change in scoring or outcome; review quality separately' }
}
export function report(result) {
  const out = [`跨轮停滞复查`, `题库: ${result.questions} 题`, `轮次: ${result.rounds.join(' → ')}`]
  for (const pair of result.pairs) {
    const c = pair.changed
    out.push(`${pair.from} → ${pair.to}: 可比 ${pair.compared}/${result.questions}，缺实玩证据 ${pair.unavailable.length}，配方 ${c.recipe.length}，规则配置 ${c.ruleConfig.length}，画面配置 ${c.presentationConfig.length}，按键/步数 ${c.input.length}，计分时刻 ${c.scoreEvents.length}，终态 ${c.terminal.length}${pair.unchanged ? '。实质证据未变化' : ''}`)
  }
  out.push(`历史结论: ${result.unchangedPairs}/${result.pairs.length} 个相邻轮次的全部可比证据没有实质变化。`)
  return out.join('\n')
}
function main(args) {
  const gate = args.includes('--gate')
  const available = discoverRounds()
  const rounds = parseRounds(args, available)
  for (const round of rounds) if (!available.includes(round)) fail(`round ${round} is unavailable`)
  const records = new Map(rounds.map(round => [round, readRound(evidence, round, { strict: true })]))
  const result = compareRounds(rounds, records)
  console.log(report(result))
  if (gate) {
    const status = gateStatus(result)
    console.log(`门禁: ${status.reason}（退出码 ${status.code}）`)
    process.exitCode = status.code
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)) } catch (error) { console.error(`AUDIT FAILED: ${error.message}`); process.exitCode = 1 }
}
