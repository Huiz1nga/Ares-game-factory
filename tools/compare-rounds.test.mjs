import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { compareRounds, gateStatus, readRound, selectedEvidence } from './compare-rounds.mjs'

const row = (n, { ids = ['a', 'b', 'c'], config = { engine: 'route', world: 'dusk' }, tape = [[1, 3]], events = [[0, 0], [3, 5]], end = 'end', score = 5, extra = {} } = {}) => ({
  n, ids, recipe: { ids, options: { seed: 42 }, title: 'ignored title' }, config,
  input: { tape, events, frames: 3, elapsedMs: 50, hash: 'digest-only', end, status: 'won', score, target: 5, reset: true }, ...extra
})
function fixture(rowsByRound) {
  const base = mkdtempSync(join(tmpdir(), 'ares-rounds-'))
  for (const [round, rows] of Object.entries(rowsByRound)) {
    const dir = join(base, `round${round}`); mkdirSync(dir)
    writeFileSync(join(dir, 'as-chosen.jsonl'), rows.map(JSON.stringify).join('\n') + '\n')
    writeFileSync(join(dir, 'strict.json'), '{}\n')
  }
  return base
}
const compare = (base, rounds = [1, 2]) => compareRounds(rounds, new Map(rounds.map(n => [n, readRound(base, n)])))

test('unchanged evidence is stasis and fails the latest-pair gate', () => {
  const base = fixture({ 1: [row(1), row(2)], 2: [row(1), row(2)] })
  try { const result = compare(base); assert.equal(result.unchangedPairs, 1); assert.deepEqual(gateStatus(result), { code: 2, reason: 'latest pair has no material evidence change' }) } finally { rmSync(base, { recursive: true, force: true }) }
})
test('terminal result and score-event changes are material evidence', () => {
  const base = fixture({ 1: [row(1)], 2: [row(1, { end: 'different', score: 4, events: [[0, 0], [2, 4]] })] })
  try { const result = compare(base); assert.deepEqual(result.pairs[0].changed.scoreEvents, [1]); assert.deepEqual(result.pairs[0].changed.terminal, [1]); assert.equal(gateStatus(result).code, 0) } finally { rmSync(base, { recursive: true, force: true }) }
})
test('elapsed milliseconds, input hash, title and labels are ignored', () => {
  const first = row(1), second = row(1, { extra: { played: false, primary: true, status: 'label-only' } })
  second.recipe.title = 'a different title'; second.input.elapsedMs = 999; second.input.hash = 'new-digest'
  const base = fixture({ 1: [first], 2: [second] })
  try { assert.equal(compare(base).unchangedPairs, 1) } finally { rmSync(base, { recursive: true, force: true }) }
})
test('changed rules are listed separately from presentation configuration', () => {
  const base = fixture({ 1: [row(1)], 2: [row(1, { config: { engine: 'route', world: 'neon', target: 7 } })] })
  try { const pair = compare(base).pairs[0]; assert.deepEqual(pair.changed.ruleConfig, [1]); assert.deepEqual(pair.changed.presentationConfig, [1]) } finally { rmSync(base, { recursive: true, force: true }) }
})
test('changed fixed references or a missing row refuse a comparable claim', () => {
  let base = fixture({ 1: [row(1)], 2: [row(1, { ids: ['x', 'b', 'c'] })] })
  try { assert.throws(() => compare(base), /selected references changed/) } finally { rmSync(base, { recursive: true, force: true }) }
  base = fixture({ 1: [row(1), row(2)], 2: [row(1)] })
  try { assert.throws(() => compare(base), /row count changed/) } finally { rmSync(base, { recursive: true, force: true }) }
})
test('missing replay evidence makes the latest-pair gate invalid', () => {
  const base = fixture({ 1: [row(1)], 2: [{ ...row(1), input: undefined }] })
  try { const result = compare(base); assert.equal(result.pairs[0].complete, false); assert.equal(gateStatus(result).code, 3) } finally { rmSync(base, { recursive: true, force: true }) }
})
test('strict real mode requires exactly 100 rows and three distinct references', () => {
  const base = fixture({ 1: [row(1, { ids: ['a', 'a', 'c'] })] })
  try { assert.throws(() => readRound(base, 1, { strict: true }), /expected exactly 100 rows/) } finally { rmSync(base, { recursive: true, force: true }) }
})
test('visual-only changes and input-only changes cannot pass the gameplay gate', () => {
  for (const edits of [{config:{engine:'route',world:'neon'}},{tape:[[0,3]]},{config:{engine:'different'}}]) {
    const base = fixture({ 1: [row(1)], 2: [row(1,edits)] })
    try { assert.equal(gateStatus(compare(base)).code,2) } finally { rmSync(base,{recursive:true,force:true}) }
  }
})
test('invalid replay data is rejected', () => {
  assert.throws(() => selectedEvidence({ n: 1, ids: [], input: { tape: [[1, 2]], events: [[0, 0]], frames: 3 } }), /tape length/)
})
