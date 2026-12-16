import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { advanceClock, padInput } from '../../studio/forge/runtime.mjs'
import { plan, readRecipe } from '../../studio/forge/recipe.mjs'
import { assemble } from '../../studio/forge/export.mjs'

const root = new URL('../../', import.meta.url)
const trio = ['F2', 'west-cyberpunk-2077', 'F1']
const recipe = { version: 1, ids: trio, options: { seed: 42, target: 5, difficulty: 'normal' } }
const readLocal = url => readFile(url, 'utf8')

test('fixed clock is 60 Hz, bounds a hitch to six frames, and carries no negative debt', () => {
  const steps = []
  const debt = advanceClock(0, 4, dt => steps.push(dt))
  assert.equal(steps.length, 6)
  assert.ok(steps.every(dt => dt === 1 / 60))
  assert.ok(debt >= 0 && debt < 1 / 60)
  assert.equal(advanceClock(.003, -1, () => assert.fail('negative elapsed must not step')), .003)
})

test('gamepad drift threshold is strict and hysteretic', () => {
  assert.equal(padInput({ axes: [.32, 0] }).right, false)
  assert.equal(padInput({ axes: [.321, 0] }).right, true)
  assert.equal(padInput({ axes: [.20, 0] }, { right: true }).right, false)
  assert.equal(padInput({ axes: [.201, 0] }, { right: true }).right, true)
})

test('a short gamepad action press is visible for exactly the sampled input', () => {
  const pressed = padInput({ axes: [], buttons: [{ pressed: true }] })
  const released = padInput({ axes: [], buttons: [{ pressed: false }] }, pressed)
  assert.equal(pressed.action, true)
  assert.equal(released.action, false)
})

test('three authoritative profile sources produce observable engine, world, and feel changes', () => {
  const base = plan(trio)
  const changedPlay = plan(['A1', 'west-cyberpunk-2077', 'F1'])
  const changedArt = plan(['F2', 'SKY', 'F1'])
  const changedFeel = plan(['F2', 'west-cyberpunk-2077', 'GTA'])
  assert.deepEqual(base.config, { engine: 'drive', world: 'neon', feel: 'snap', pattern: 'sweep', seed: 42, target: 5, difficulty: 'normal' })
  assert.notEqual(changedPlay.config.engine, base.config.engine)
  assert.notEqual(changedArt.config.world, base.config.world)
  assert.notEqual(changedFeel.config.feel, base.config.feel)
})

test('unknown and non-playable gameplay sources are rejected', () => {
  assert.throws(() => plan(['not-a-profile', 'SKY', 'F1']), /选满三款/)
  assert.throws(() => readRecipe({ ...recipe, ids: ['west-cyberpunk-2077', 'SKY', 'F1'] }), /尚无可执行玩法/)
})

test('forged recipe fields cannot override the authoritative profile configuration', () => {
  const forged = { ...recipe, config: { engine: 'fly', world: 'ink', feel: 'weight', pattern: 'pulse' }, title: 'PRIVATE_BRIEF' }
  const result = readRecipe(forged)
  assert.equal(result.config.engine, 'drive')
  assert.equal(result.config.world, 'neon')
  assert.equal(result.config.feel, 'snap')
  assert.notEqual(result.title, 'PRIVATE_BRIEF')
})

test('offline assembly is reproducible, self-contained, and excludes covers and caller prose', async () => {
  const request = { ...recipe, title: 'PRIVATE_BRIEF_DO_NOT_EXPORT', note: 'PRIVATE_BRIEF_DO_NOT_EXPORT' }
  const first = await assemble(request, readLocal)
  const second = await assemble(request, readLocal)
  assert.equal(first.html, second.html)
  assert.equal(first.recipe.sha256, second.recipe.sha256)
  assert.match(first.html, /^<!doctype html>/)
  assert.match(first.html, /data:text\/javascript;base64,/)
  assert.doesNotMatch(first.html, /https?:\/\//i)
  assert.doesNotMatch(first.html, /PRIVATE_BRIEF_DO_NOT_EXPORT|cover|\.png|\.jpg/i)
})

test('build CLI rejects an old recipe hash without writing an output', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'zaochang-forge-core-'))
  try {
    const input = join(dir, 'old.json')
    const output = join(dir, 'out')
    await writeFile(input, JSON.stringify({ ...recipe, sha256: '0'.repeat(64) }))
    const run = spawnSync(process.execPath, ['production/forge/build.mjs', input, output], { cwd: fileURLToPath(root), encoding: 'utf8' })
    assert.notEqual(run.status, 0)
    assert.match(run.stderr, /组件版本有变化/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
