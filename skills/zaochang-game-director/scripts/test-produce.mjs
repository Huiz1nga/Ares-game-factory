import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { produce } from './produce.mjs'
import { read, fileHash } from './content.mjs'

const env = { ZAOCHANG_BUILD_MODEL: 'offline-mock', OPENAI_API_KEY: 'not-a-real-key' }
const brief = {
  target: 'web', private: true, title: '山路', request: '三人轮流走格子，守住山口。',
  plan: {
    schema: 'zc-brief/1', genre: '战棋', action: '轮流走格子', style: '剪纸', difficulty: '轻松上手',
    delivery: 'share', source: '新玩法', changes: ['守住六回合'], gaps: [], defaults: ['小地图'], checks: ['点格后只移动一人'],
  },
  values: { rounds: 6, extra: false },
}
const candidate = {
  html: '<!doctype html><html><body><canvas></canvas><p id="status">就绪</p><script>throw Error("Never run this mock")</script></body></html>',
  plan: {
    slug: 'mountain-pass', author: 'zc-model-candidate', brief: '点按格子守住山口，失败后可以重开。',
    reference: { title: '待人工选择参考', url: '', observe: '对照可行走范围和角色轮廓', checked: false },
    reject: ['点一次走两步', '无效格子耗掉行动'], scene: 'canvas', hud: '#status',
    desktop: { inputs: '! Space 250 !', expect: '目标抵达' }, phone: { inputs: '! 640,360 250 !', expect: '目标抵达' },
  },
}
const completed = (item = candidate) => ({
  status: 'completed', output: [{ type: 'reasoning' }, { type: 'message', role: 'assistant', status: 'completed',
    content: [{ type: 'output_text', text: JSON.stringify(item) }] }],
})

function fixture(t) {
  const parent = path.dirname(fileURLToPath(import.meta.url))
  const root = fs.mkdtempSync(path.join(parent, '.produce-test-'))
  t.after(() => {
    assert.equal(path.dirname(fs.realpathSync(root)), fs.realpathSync(parent))
    assert.match(path.basename(root), /^\.produce-test-[A-Za-z0-9]+$/)
    fs.rmSync(root, { recursive: true })
  })
  const source = path.join(root, 'brief.json')
  const dest = path.join(root, 'result')
  fs.writeFileSync(source, JSON.stringify(brief))
  return { source, dest, root }
}

test('default prepares one private task without consulting credentials or calling the provider', async t => {
  const { source, dest } = fixture(t)
  const blocked = { get ZAOCHANG_BUILD_MODEL() { throw Error('model read') }, get OPENAI_API_KEY() { throw Error('key read') } }
  const result = await produce([source, dest], { env: blocked, fetchImpl: () => assert.fail('network') })
  assert.equal(result, 'prepared')
  assert.deepEqual(fs.readdirSync(dest), ['task.json'])
  const task = read(path.join(dest, 'task.json'))
  assert.equal(task.sourceSha256, fileHash(source))
  assert.deepEqual(task.brief, brief)
  await assert.rejects(produce([source, dest], { env, fetchImpl: () => assert.fail('network') }))
  assert.deepEqual(read(path.join(dest, 'task.json')), task)
})

test('requires explicit --run and separate build model, refuses malformed/private mismatches and links', async t => {
  const { source, dest, root } = fixture(t)
  let calls = 0
  const fetchImpl = () => { calls++ }
  for (const config of [{}, { ...env, OPENAI_API_KEY: '' }, { OPENAI_API_KEY: 'mock', ZAOCHANG_INTENT_MODEL: 'intent' }]) {
    await assert.rejects(produce([source, dest, '--run'], { env: config, fetchImpl }))
  }
  for (const args of [[source, dest, '--publish'], [source, dest, '--run', 'more'], [source]]) {
    await assert.rejects(produce(args, { env, fetchImpl }))
  }
  const alias = path.join(root, 'alias')
  fs.symlinkSync(root, alias, 'junction')
  try {
    await assert.rejects(produce([source, path.join(alias, 'escape'), '--run'], { env, fetchImpl }))
  } finally {
    fs.unlinkSync(alias)
  }
  for (const patch of [
    { private: false }, { target: 'pc' }, { plan: { ...brief.plan, schema: 'other' } },
    { tokens: 'sensitive' }, { request: 'x'.repeat(70000) }, { values: { object: { nested: 1 } } },
  ]) {
    fs.writeFileSync(source, JSON.stringify({ ...brief, ...patch }))
    await assert.rejects(produce([source, dest, '--run'], { env, fetchImpl }))
  }
  assert.equal(calls, 0)
  assert.deepEqual(fs.readdirSync(root), ['brief.json'])
})

test('one strict, fixed-origin request, no tools, no executable files, manifest bound to input and candidate', async t => {
  const { source, dest, root } = fixture(t)
  const calls = []
  const fetchImpl = async (url, init) => {
    calls.push({ url, ...init, body: JSON.parse(init.body) })
    return Response.json(completed())
  }
  assert.equal(await produce([source, dest, '--run'], { env, fetchImpl }), 'pending-review')
  assert.equal(calls.length, 1)
  const [{ url, body, redirect }] = calls
  assert.equal(url, 'https://api.openai.com/v1/responses')
  assert.equal(redirect, 'error')
  assert.equal(body.store, false)
  assert.equal(body.tools, undefined)
  assert.equal(body.model, env.ZAOCHANG_BUILD_MODEL)
  assert.deepEqual(JSON.parse(body.input), brief)
  assert.equal(body.text.format.strict, true)
  const check = rule => {
    if (rule.type !== 'object') return
    assert.deepEqual(rule.required, Object.keys(rule.properties))
    assert.equal(rule.additionalProperties, false)
    Object.values(rule.properties).forEach(check)
  }
  check(body.text.format.schema)
  const dir = path.join(dest, 'quarantine')
  assert.deepEqual(fs.readdirSync(root).sort(), ['brief.json', 'result'])
  assert.deepEqual(fs.readdirSync(dest).sort(), ['quarantine', 'task.json'])
  assert.deepEqual(fs.readdirSync(dir).sort(), ['index.html.txt', 'manifest.json', 'plan.json'])
  assert.equal(fs.readFileSync(path.join(dir, 'index.html.txt'), 'utf8'), candidate.html)
  assert.deepEqual(read(path.join(dir, 'plan.json')), candidate.plan)
  assert.deepEqual(read(path.join(dir, 'manifest.json')), {
    state: 'pending-review', sourceSha256: fileHash(source),
    htmlSha256: fileHash(path.join(dir, 'index.html.txt')), planSha256: fileHash(path.join(dir, 'plan.json')),
  })
  assert.ok(!fs.readFileSync(path.join(dest, 'task.json'), 'utf8').includes(env.OPENAI_API_KEY))
})

test('refusal, truncation, forged approval, paths, external resources and untrusted test expressions cannot create candidates', async t => {
  const { source, dest } = fixture(t)
  const invalid = [
    { ...candidate, approval: 'accept' },
    { ...candidate, html: candidate.html.replace('<script>', '<script src="https://example.invalid/">') },
    ...[
      { slug: '../escape' }, { reference: { ...candidate.plan.reference, checked: true } },
      { phone: { ...candidate.plan.phone, inputs: '! Space !' } },
      { phone: { ...candidate.plan.phone, inputs: '! 1600,1000 !' } },
      { desktop: { ...candidate.plan.desktop, expect: '(a+)+$' } },
    ].map(change => ({ ...candidate, plan: { ...candidate.plan, ...change } })),
  ]
  const cases = [
    ...invalid.map(item => () => Response.json(completed(item))),
    () => Response.json({ ...completed(), status: 'incomplete' }),
    () => Response.json({ status: 'completed', output: [{ ...completed().output[1], content: [{ type: 'refusal', refusal: 'sensitive' }] }] }),
    () => new Response('sensitive', { status: 429 }), () => new Response('x'.repeat(524289)),
    () => { throw Error('sensitive') },
  ]
  for (const [n, fetchImpl] of cases.entries()) {
    const folder = dest + n
    await assert.rejects(produce([source, folder, '--run'], { env, fetchImpl }), e => !e.message.includes('sensitive'))
    assert.deepEqual(fs.readdirSync(folder), ['task.json'])
  }
})

test('timeout aborts once, no retry or generated files', async t => {
  const { source, dest } = fixture(t)
  let calls = 0
  const fetchImpl = (url, { signal }) => new Promise((resolve, reject) => {
    calls++
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
  const keepAlive = setTimeout(() => assert.fail('timeout missing'), 1000)
  try {
    await assert.rejects(produce([source, dest, '--run'], { env, fetchImpl, timeoutMs: 40 }), /超时/)
    assert.equal(calls, 1)
    assert.deepEqual(fs.readdirSync(dest), ['task.json'])
  } finally {
    clearTimeout(keepAlive)
  }
})
