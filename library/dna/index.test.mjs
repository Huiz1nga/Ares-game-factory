import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {games} from '../database.mjs'
import {profiles} from './index.mjs'

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8')
const {records, steam} = JSON.parse(read('review.json'))
const byId = new Map(profiles.map(p => [p.id, p]))
const catalog = new Map(games.map(g => [g.id, g]))
const audit = new Map(records.map(r => [r.id, r]))
const counts = (items, key) => items.reduce((out, row) => {
  const label = String(row[key])
  out[label] = (out[label] || 0) + 1
  return out
}, {})
const unique = (values, key) => assert.equal(new Set(values).size, values.length, key)
const official = new Set([
  'store.steampowered.com', 'www.thatskygame.com', 'www.rockstargames.com',
  'www.xbox.com', 'www.playstation.com', 'www.nintendo.com', 'popkart.tiancity.com',
  'speed.qq.com', 'speedm.qq.com', 'subwaysurfers.com', 'www.fallguys.com',
  'www.cookierun.com', 'ys.mihoyo.com', 'www.king.com', 'www.candycrush.com',
  'play2048.co', 'www.ea.com', 'infinitynikki.infoldgames.com', 'www.leagueoflegends.com',
  'www.minecraft.net', 'pvp.qq.com'
])
function checkUrl(value) {
  const url = new URL(value)
  assert.equal(url.protocol, 'https:', value)
  assert.ok(official.has(url.hostname), value)
  assert.equal(url.username + url.password + url.port + url.search + url.hash, '', value)
  return url
}

test('独立模块脱离项目路径加载，只有 profiles 导出', async () => {
  const src = read('index.mjs')
  const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'))
  assert.deepEqual(Object.keys(mod), ['profiles'])
  assert.deepEqual(mod.profiles, profiles)
})

test('200 个唯一 ID、标题、来源，逐条与目录比对', () => {
  assert.equal(profiles.length, 200)
  for (const key of ['id', 'title', 'source']) unique(profiles.map(p => p[key]), key)
  const keys = 'id title engine world feel pattern play art touch limit source'.split(' ').sort()
  for (const p of profiles) {
    assert.deepEqual(Object.keys(p).sort(), keys, p.id)
    assert.equal(catalog.get(p.id)?.title, p.title, p.id)
    assert.ok(p.engine === null || ['drive', 'jump', 'fly'].includes(p.engine), p.id)
  }
})

test('玩法、画面、操控和限制没有重复句，去掉本作标题再检查', () => {
  const lines = []
  for (const p of profiles) {
    for (const key of ['play', 'art', 'touch', 'limit']) {
      const value = p[key]
      assert.equal(value, value.trim(), p.id)
      assert.doesNotMatch(value, /[\r\n\uFFFD]|占位|待填|TODO/u)
      if (key === 'limit') assert.match(value, /^(?=.{10,}。$).*[无没不未缺仅只]/u, p.id)
      else assert.ok([...value].length >= 10 && [...value].length <= 32, p.id)
      lines.push(value.replaceAll(p.title, '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''))
    }
  }
  unique(lines, '四栏共 800 句')
})

test('保留三槽次序与玩法留空，兼顾驾驶、飞行和跑跳', () => {
  const readSlots = (a, b, c) => [byId.get(a).engine, byId.get(b).world, byId.get(c).feel]
  assert.deepEqual(readSlots('F2', 'west-cyberpunk-2077', 'steam-2193540'), ['drive', 'neon', 'snap'])
  assert.deepEqual(readSlots('steam-2193540', 'F2', 'SKY'), [null, 'dusk', 'flow'])
  assert.deepEqual(readSlots('SKY', 'GTA', 'lore-no-mans-sky'), ['fly', 'neon', 'flow'])
  assert.deepEqual(readSlots('A1', 'SKY', 'GTA'), ['jump', 'alpine', 'weight'])
  assert.equal(byId.get('GTA').engine, 'drive')
  assert.equal(byId.get('west-cyberpunk-2077').engine, null)
  assert.equal(byId.get('lore-no-mans-sky').engine, 'fly')
})

test('四种参数的分布与首批精校深度', () => {
  assert.deepEqual(counts(profiles, 'engine'), {drive:53, jump:69, fly:32, null:46})
  assert.deepEqual(counts(profiles, 'world'), {dusk:69, neon:57, alpine:40, ink:34})
  assert.deepEqual(counts(profiles, 'feel'), {flow:66, snap:75, weight:59})
  assert.deepEqual(counts(profiles, 'pattern'), {sweep:54, switch:48, pulse:98})
  assert.equal(audit.size, 200)
  assert.deepEqual(counts(records, 'level'), {'精校':30, '待复核':170})
  const checked = profiles.filter(p => audit.get(p.id).level === '精校')
  assert.deepEqual(checked, profiles.slice(0, 30))
  assert.deepEqual(counts(checked, 'engine'), {drive:9, jump:8, fly:11, null:2})
  for (const key of ['sourceScope', 'interpretation']) {
    const notes = checked.map(p => audit.get(p.id)[key])
    assert.ok(notes.every(n => n?.length >= 8))
    unique(notes, key)
  }
})

test('154 个可借鉴动作片段共用 65 种参数组合，统计不把空映射当作玩法', () => {
  const mapped = profiles.filter(p => p.engine !== null)
  assert.equal(mapped.length, 154)
  for (const [engine, size] of Object.entries({drive:21, jump:25, fly:19})) {
    const group = mapped.filter(p => p.engine === engine)
    const variants = new Set(group.map(p => [p.world, p.feel, p.pattern].join('/')))
    assert.equal(variants.size, size, engine)
  }
})

test('来源白名单与已记录的 74 个直访页、126 项 Steam 商品身份逐条对齐', () => {
  assert.deepEqual(counts(records, 'method'), {page:74, 'steam-item':126})
  assert.equal(steam.endpoint, 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/')
  const ids = steam.requests.flatMap(batch => batch.ids)
  assert.equal(ids.length, 126)
  unique(ids, '接口批次商品号')
  const steamIds = []
  for (const p of profiles) {
    const r = audit.get(p.id)
    assert.equal(r.source, p.source)
    assert.ok(r.sourceTitle.trim().length > 0 && !/captcha|access denied|\uFFFD/i.test(r.sourceTitle), p.id)
    const url = checkUrl(p.source)
    if (url.hostname === 'store.steampowered.com') {
      const appId = Number(/^\/app\/(\d+)\//.exec(url.pathname)?.[1])
      assert.equal(appId, Number(catalog.get(p.id).steamId), p.id)
      assert.equal(appId, r.appId)
      steamIds.push(appId)
    } else assert.equal(r.method, 'page')
    if (r.method === 'page') {
      assert.equal(r.status, 200)
      const final = checkUrl(r.final)
      if (r.appId) assert.ok(final.pathname.startsWith('/app/' + r.appId + '/'), p.id)
    } else {
      assert.equal(r.level, '待复核')
      assert.equal(r.itemType, 0)
      const batch = steam.requests[r.batch - 1]
      assert.equal(batch.status, 200)
      assert.ok(batch.ids.includes(r.appId), p.id)
    }
  }
  assert.equal(steamIds.length, 154)
  unique(steamIds, 'Steam 商品号')
})
