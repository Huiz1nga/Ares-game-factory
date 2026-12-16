import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { profiles } from './index.mjs'
import { profiles as original } from '../dna/index.mjs'
import { records } from '../live-catalog.mjs'
import { games } from '../database.mjs'

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8')
const review = JSON.parse(read('review.json'))
const audit = new Map(review.records.map(o => [o.id, o]))
const catalog = new Map(records.map(r => [r.id, r]))
const database = new Map(games.map(r => [r.id, r]))
const added = new Map(profiles.map(p => [p.id, p]))
const norm = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
function unique(values, label) {
  const seen = new Set()
  for (const value of values) {
    assert.ok(value && !seen.has(value), label + ' / ' + value)
    seen.add(value)
  }
}
const counts = rows => rows.reduce((o, k) => {
  o[k] = (o[k] || 0) + 1
  return o
}, {})
const effects = rows => new Set(rows.filter(p => p.engine !== null)
  .map(p => [p.engine, p.world, p.feel, p.pattern].join('/')))

test('入口仅含静态数据，脱离目录也可加载，形状与上批一致', async () => {
  const code = read('index.mjs')
  const plain = code.slice(code.indexOf('['), code.lastIndexOf(']') + 1)
  assert.deepEqual(JSON.parse(plain), profiles)
  const mod = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
  assert.deepEqual(Object.keys(mod), ['profiles'])
  assert.deepEqual(mod.profiles, profiles)
  assert.equal(profiles.length, 120)
  assert.equal(original.length, 200)
  const keys = Object.keys(original[0]).sort()
  for (const row of profiles) assert.deepEqual(Object.keys(row).sort(), keys, row.id)
})

test('120 款与两套百科逐项匹配，含旧档案共 320 款无重号或重名', () => {
  for (const p of profiles) {
    const item = catalog.get(p.id)
    assert.equal(item?.title, p.title, p.id)
    assert.equal(database.get(p.id)?.title, p.title, p.id)
    assert.equal(database.get(p.id)?.steamId, item.steamId, p.id)
    assert.ok(Number.isSafeInteger(item.steamId) && item.steamId > 0)
  }
  const all = [...original, ...profiles]
  unique(all.map(p => p.id), 'ID')
  unique(all.map(p => norm(p.title)), '标题')
  unique(all.map(p => norm(catalog.get(p.id).en)), '英文名')
  unique(all.map(p => catalog.get(p.id).steamId).filter(Boolean), 'Steam 编号')
  unique(all.map(p => p.source), '商品页')
})

test('逐句检查特征、限制、模板重复与未交付承诺', () => {
  const lines = []
  for (const p of [...original, ...profiles]) {
    for (const key of ['play','art','touch','limit']) {
      const v = p[key]
      assert.equal(v.trim(), v)
      assert.doesNotMatch(v, /\uFFFD|[\n\r]|待填|TODO|已经可玩|已实现|已上线/u)
      if (key === 'limit') assert.match(v, /^(?=.{10,}。$).*(?:无|缺|未|没|不|只|仅|丢失)/u)
      else assert.ok([...v].length >= 10 && [...v].length <= 32, p.id + key)
      lines.push(norm(v.replaceAll(p.title, '')))
    }
  }
  unique(lines, '四列去标题后查重')
})

test('来源逐条关联官方商店、核对层级、两次取证批次和资料定位词', () => {
  assert.equal(audit.size, 120)
  assert.equal(review.records.length, audit.size)
  assert.equal(review.steam.endpoint, 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/')
  for (const kind of ['basic', 'detail']) {
    const { batches } = review.steam[kind]
    unique(batches.flatMap(b => b.ids), '查证批次内的商品编号')
    assert.ok(batches.every(b => b.status === 200))
  }
  for (const p of profiles) {
    const row = audit.get(p.id)
    const appId = catalog.get(p.id).steamId
    assert.equal(p.source, 'https://store.steampowered.com/app/' + appId + '/')
    assert.equal(row.source, p.source)
    assert.equal(row.appId, appId)
    assert.ok(row.productPath.startsWith('app/' + appId + '/'))
    assert.ok(review.steam.basic.batches[row.basicBatch - 1].ids.includes(appId))
    assert.ok(review.steam.detail.batches[row.batch - 1].ids.includes(appId))
    assert.ok(row.product.trim().length > 1 && !row.product.includes('\uFFFD'))
    assert.match(row.fullDigest, /^[0-9a-f]{64}$/)
    assert.equal(row.field, row.level === 'C' ? 'short_description' : 'full_description_bbcode')
    assert.ok(row.locator.trim() && row.locator.split(/\s+/).length <= 6)
    assert.ok(row.fact.length >= 6)
    for (const cue of row.catalogCues ?? []) assert.ok(catalog.get(p.id).play.includes(cue))
  }
  assert.deepEqual(counts(review.records.map(r => r.level)), {A:81, B:37, C:2})
  assert.deepEqual(review.records.filter(r => r.level === 'C').map(r => r.appId).sort(), [534380,866140])
  assert.ok(profiles.filter(p => p.engine && audit.get(p.id).level === 'A').length >= 40)
})

test('六个候选类别均有实例，自动经营和群体管理保留空玩法', () => {
  for (const [app, engine] of [[1201230,'harvest'], [1942280,'survive'], [1332010,'traverse'],
    [1262540,'drive'], [746850,'fly'], [261570,'jump'],
    [2060160,null], [2066520,null], [1509510,null], [323190,null]]) {
    const id = review.records.find(r => r.appId === app).id
    const p = added.get(id)
    assert.equal(p.engine, engine, p.title)
    if (engine === null) assert.ok(p.limit.startsWith('玩法留空'))
  }
  assert.equal(profiles.filter(p => p.engine === null).length, 4)
})

test('分布与单条档案的四参数组合，排除空玩法', t => {
  assert.deepEqual(counts(profiles.map(p => p.engine)),
    {harvest:26,survive:22,traverse:28,drive:13,fly:11,jump:16,null:4})
  assert.deepEqual(counts(profiles.map(p => p.world)), {alpine:21,dusk:33,neon:35,ink:31})
  assert.deepEqual(counts(profiles.map(p => p.feel)), {flow:47,snap:36,weight:37})
  assert.deepEqual(counts(profiles.map(p => p.pattern)), {sweep:43,switch:38,pulse:39})
  const prev = effects(original)
  const batch = effects(profiles)
  const combined = effects([...original, ...profiles])
  assert.deepEqual([prev.size, batch.size, combined.size], [65, 76, 115])
  const rows = {}
  for (const k of new Set(profiles.map(p => p.engine))) {
    const group = profiles.filter(p => p.engine === k)
    const combinations = effects(group)
    rows[k] = {count:group.length, levels:counts(group.map(p => audit.get(p.id).level)),
      combinations:combinations.size, newCombinations:[...combinations].filter(x => !prev.has(x)).length}
  }
  t.diagnostic(JSON.stringify(rows))
})
