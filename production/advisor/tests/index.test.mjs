import assert from 'node:assert/strict'
import test from 'node:test'
import { available, suggest } from '../index.mjs'

const env = { ZAOCHANG_OPENAI_KEY: 'test-only-key', ZAOCHANG_OPENAI_MODEL: 'test-model' }
const profiles = [
  { id: 'drive', title: 'Drive', engine: 'drive', play: 'steer and dodge', art: 'warm terrain', touch: 'weighty', limit: '', world: '', feel: '', pattern: '' },
  { id: 'jump', title: 'Jump', engine: 'jump', play: 'jump gaps', art: 'neon ruins', touch: 'snappy', limit: '', world: '', feel: '', pattern: '' },
  { id: 'fly', title: 'Fly', engine: 'fly', play: 'glide', art: 'cloud sea', touch: 'floaty', limit: '', world: '', feel: '', pattern: '' },
]
const answer = JSON.stringify({ play_id: 'drive', art_id: 'jump', touch_id: 'fly', reason: 'covers the three axes', gaps: ['no shared camera'] })
const options = (client, extra = {}) => ({ env, enabled: true, authorInitiated: true, client, ...extra })

test('available requires both explicitly named environment variables', () => {
  assert.equal(available({ env: {} }), false)
  assert.equal(available({ env }), true)
})

test('suggest sends a structured Responses request and returns ordered references', async () => {
  let request
  const result = await suggest({ text: 'make a traversal prototype', profiles }, options({ responses: { create: async (body) => { request = body; return { output_text: answer } } } }))
  assert.deepEqual(result, { ids: ['drive', 'jump', 'fly'], reason: 'covers the three axes', gaps: ['no shared camera'] })
  assert.equal(request.store, false)
  assert.equal(request.text.format.type, 'json_schema')
  assert.equal(request.model, 'test-model')
})

test('suggest rejects non-author initiated calls before contacting a client', async () => {
  let called = false
  await assert.rejects(() => suggest({ text: 'x', profiles }, { env, enabled: true, client: { responses: { create: async () => { called = true } } } }), { code: 'DISABLED' })
  assert.equal(called, false)
})

test('suggest rejects missing configuration before contacting a client', async () => {
  let called = false
  await assert.rejects(() => suggest({ text: 'x', profiles }, { enabled: true, authorInitiated: true, env: {}, client: { responses: { create: async () => { called = true } } } }), { code: 'UNAVAILABLE' })
  assert.equal(called, false)
})

test('suggest converts an aborted model call into TIMEOUT', async () => {
  const client = { responses: { create: async (_body, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })) } }
  await assert.rejects(() => suggest({ text: 'x', profiles }, options(client, { timeoutMs: 5 })), { code: 'TIMEOUT' })
})

test('suggest rejects duplicate or non-playable model choices', async () => {
  const bad = JSON.stringify({ play_id: 'jump', art_id: 'jump', touch_id: 'fly', reason: 'bad', gaps: [] })
  const client = { responses: { create: async () => ({ output_text: bad }) } }
  await assert.rejects(() => suggest({ text: 'x', profiles }, options(client)), { code: 'MODEL_REJECTED' })
})
