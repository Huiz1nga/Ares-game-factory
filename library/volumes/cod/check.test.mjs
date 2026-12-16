import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

async function read(name) {
  const bytes = await readFile(new URL(name, import.meta.url))
  assert.notEqual(bytes.subarray(0,3).toString('hex'), 'efbbbf', name)
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}
const games = JSON.parse(await read('games.json'))
const cod = games.filter(g => g.series === '使命召唤')
const ids = new Map(games.map(g => [g.id, g]))
const get = slug => ids.get('cod-' + slug)
const exact = name => cod.filter(g => [g.title,g.en,...g.aliases].includes(name))
const unique = (arr, label) => assert.equal(new Set(arr).size, arr.length, label)

test('每条作品满足第二轮字段规范，编号、标题、链接和商品号无重复', () => {
  for (const key of ['id','title','en','url','steamId']) unique(games.map(g=>g[key]).filter(Boolean), key)
  const stores = new Set(['Steam','Battle.net','PlayStation Store','Xbox Store','App Store','Google Play','Nintendo eShop','Microsoft Store','EA app','Epic'])
  for (const g of games) {
    assert.match(g.id, /^cod-[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.ok(['使命召唤','战地'].includes(g.series), g.id)
    assert.match(g.group, /^[A-H]$/, g.id)
    assert.ok(Number.isInteger(g.year) && g.year >= 2002 && g.year <= 2026, g.id)
    for (const key of ['title','en','series','genre','summary','url']) {
      assert.equal(typeof g[key], 'string')
      assert.ok(g[key].trim().length && g[key] === g[key].trim(), g.id + key)
    }
    assert.match(g.title, /[\u4e00-\u9fff]/u, g.id)
    assert.match(g.en, /[a-zA-Z]/, g.id)
    assert.ok(g.summary.length >= 20 && g.summary.length <= 65, g.id)
    for (const key of ['aliases','platforms','stores','art','play']) {
      const a = g[key]
      assert.ok(Array.isArray(a) && (a.length || key === 'stores'), g.id + key)
      assert.ok(a.every(v=>typeof v === 'string' && v && v.trim() === v), g.id)
      unique(a, g.id + key)
      if (key === 'art' || key === 'play') {
        assert.ok(a.length >= 2 && a.length <= 4, g.id + key)
        for (const v of a) assert.match(v, /^[\p{Script=Han}]{2,10}$/u, g.id + v)
      }
    }
    assert.ok(!g.art.some(tag=>g.play.includes(tag)),g.id)
    assert.ok(g.stores.every(store=>stores.has(store) && !g.platforms.includes(store)), g.id)
    const url = new URL(g.url)
    assert.equal(url.protocol, 'https:', g.id)
    if (url.hostname === 'store.steampowered.com') assert.equal(g.url, 'https://store.steampowered.com/app/' + g.steamId + '/')
    if (g.steamId) assert.ok(Number.isInteger(g.steamId) && g.steamId>0, g.id)
    if (g.stores.includes('Steam')) assert.ok(g.steamId, g.id)
  }
})

test('主系列逐年核对，玩家序号唯一，最近一作和重启前后各自定位', () => {
  const order = 'original 2 3 4-mw waw mw2-2009 bo mw3-2011 bo2 ghosts aw bo3 iw wwii bo4 mw-2019 bocw vanguard mwii-2022 mwiii-2023 bo6 bo7 mw4-2026'.split(' ')
  order.forEach((slug,i) => {
    const g = get(slug)
    assert.equal(g.year,i ? 2004 + i : 2003,slug)
    for (const term of ['COD'+(i+1),'使命召唤'+(i+1)]) assert.deepEqual(exact(term), [g])
  })
  assert.deepEqual(exact('现代战争2').map(g=>g.year).sort(), [2009,2020,2022])
  assert.deepEqual(exact('现代战争3').map(g=>g.year).sort(), [2011,2023])
  assert.deepEqual(exact('黑色行动'),[get('bo')])
  assert.deepEqual(exact('MW4'),[get('mw4-2026')])
  assert.deepEqual(exact('联合进攻'),[get('original')])
  assert.ok(!cod.some(g=>[2640,1938090].includes(g.steamId)))
  assert.equal(get('mwr').year,2016)
  assert.equal(get('mw2cr').year,2020)
})

test('两代战区、手游、国服、掌机和功能机分别可辨认', () => {
  assert.deepEqual(exact('战区').map(g=>g.year).sort(),[2020,2022])
  assert.deepEqual(exact('CODM').map(g=>g.year).sort(),[2019,2020])
  assert.deepEqual(exact('CODOL'),[get('online')])
  assert.deepEqual(exact('WZM'),[get('warzone-mobile')])
  for (const slug of ['warzone-2020','warzone-mobile','online','heroes','bo-zombies','siege','global-operations']) {
    const g = get(slug)
    assert.deepEqual(g.stores, [])
    assert.match(g.summary,/停运|停服|关闭|取消|停止/)
  }
  assert.equal(cod.filter(g=>g.platforms.includes('Nintendo DS')).length,5)
  assert.equal(cod.filter(g=>g.platforms.includes('Java 功能机')).length,7)
  for (const platform of ['N-Gage','Windows Mobile','PlayStation Vita','PSP','PlayStation VR']) {
    assert.ok(cod.some(g=>g.platforms.includes(platform)), platform)
  }
  assert.equal(cod.length,60)
})

test('逐条对应覆盖清单，核对年份、中文名和主来源', async () => {
  const lines = (await read('coverage.md')).split('\n')
  for (const g of games) {
    const rows = lines.filter(l=>l.includes(' | ' + g.id + ' | '))
    assert.equal(rows.length,1,g.id)
    assert.ok(rows[0].includes('| ' + g.year + ' | '), g.id)
    assert.ok(rows[0].includes('[' + g.title + '](' + g.url + ')'), g.id)
  }
})
