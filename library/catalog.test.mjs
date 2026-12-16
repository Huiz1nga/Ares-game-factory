import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { games } from './catalog.mjs'

const read = name => readFile(new URL(name, import.meta.url), 'utf8')
const original = JSON.parse(await read('../brief/genres.json'))
const byId = new Map(games.map(game => [game.id, game]))
const deepIds = 'A1 B3 C1 C3 D3 E1 E2 F1 F3 G2 G3 G7 SKY GTA BAL'.split(' ')
const momentKinds = {
  play: ['route', 'garden', 'grid'],
  art: ['dusk', 'mint', 'neon', 'ink'],
  feel: ['calm', 'brisk', 'forgiving', 'strict'],
  rule: ['forgiving', 'strict', 'short', 'long']
}
const tags = id => byId.get(id).moments.map(moment => moment.tag)
function unique(values, message) {
  assert.equal(new Set(values).size, values.length, message)
}
function checkText(value, where) {
  assert.equal(typeof value, 'string', where)
  assert.ok(value.length && value.trim() === value, where)
  assert.doesNotMatch(value, /[\p{Cc}<>�]/u, where)
}

test('原清单逐项对应，追加三款，保留编号、分组和旧检索名', () => {
  assert.equal(original.length, 56)
  assert.equal(games.length, 59)
  assert.equal(byId.size, games.length)
  assert.deepEqual(new Set(byId.keys()), new Set([...original.map(row => row.id), 'SKY', 'GTA', 'BAL']))
  assert.equal(new Set(games.map(game => game.group)).size, 8)
  for (const row of original) {
    const current = byId.get(row.id)
    assert.equal(current.group, row.group, row.id)
    assert.equal(current.genre, row.genre, row.id)
    assert.ok([current.title, current.en, ...current.aliases].includes(row.title), row.id)
  }
  unique(games.map(g => g.en), '英文身份重复')
  unique(games.map(g => g.url), '作品主链接重复')
  assert.deepEqual(JSON.parse(JSON.stringify(games)), games)
})

test('每个作品均有年份、出处、中文简介、独立提问、平台与渠道', () => {
  unique(games.map(g => g.summary), '简介重复')
  unique(games.map(g => g.question), '提问重复')
  const devices = new Set(['Windows', 'macOS', 'Linux', 'iOS', 'Android', 'Xbox', 'PlayStation', 'Switch', '浏览器'])
  for (const g of games) {
    for (const key of ['id', 'title', 'en', 'genre', 'group', 'summary', 'question', 'url']) {
      checkText(g[key], g.id + '.' + key)
    }
    assert.match(g.en, /[a-z0-9]/i, g.id)
    assert.match(g.summary, /\p{Script=Han}/u, g.id)
    assert.match(g.question, /\p{Script=Han}.*？$/u, g.id)
    assert.ok(Number.isInteger(g.year) && g.year >= 1970 && g.year <= 2026, g.id)
    const source = new URL(g.url)
    assert.equal(source.protocol, 'https:', g.id)
    assert.equal(source.username + source.password, '', g.id)
    for (const list of [g.aliases, g.platforms, g.stores]) {
      assert.ok(Array.isArray(list) && list.length > 0, g.id)
      list.forEach(value => checkText(value, g.id))
      unique(list, g.id)
    }
    assert.ok(g.platforms.every(v => devices.has(v)), g.id)
    assert.ok(g.stores.every(v => !devices.has(v)), g.id)
    assert.equal(g.stores.includes('网页'), g.platforms.includes('浏览器'), g.id)
    if (g.stores.includes('App Store')) assert.ok(g.platforms.includes('iOS'), g.id)
    if (g.stores.includes('Google Play')) assert.ok(g.platforms.includes('Android'), g.id)
  }
})

test('具体版本、移植年份和渠道更名不得混淆', () => {
  for (const [id, name, year] of [
    ['A5', 'Overwatch', 2022], ['B3', 'Borderlands 3', 2019],
    ['C7', 'Scribblenauts Unlimited', 2012], ['D2', 'Age of Empires II: Definitive Edition', 2019],
    ['E1', 'Good Pizza, Great Pizza', 2014], ['F1', 'Need for Speed Heat', 2019],
    ['F3', 'Riders Republic', 2021], ['F4', 'Microsoft Flight Simulator (2020)', 2020],
    ['F5', 'EA SPORTS FC 26', 2025], ['F6', 'Football Manager 26', 2025],
    ['G4', 'Cookie Clicker', 2013], ['G5', 'Peggle Deluxe', 2007],
    ['SKY', 'Sky: Children of the Light', 2019], ['GTA', 'Grand Theft Auto V', 2013],
    ['BAL', 'Balatro', 2024]
  ]) {
    const g = byId.get(id)
    assert.deepEqual([g.en, g.year], [name, year], id)
  }
  for (const g of games) {
    assert.ok(!g.stores.some(name => /origin/i.test(name)), g.id)
    assert.equal(g.aliases.includes('Origin'), g.stores.includes('EA app'), g.id)
  }
  const racing = byId.get('F1')
  for (const channel of ['EA app', 'Steam']) assert.ok(racing.stores.includes(channel))
  assert.ok(!racing.stores.includes('Epic'))
  assert.match(racing.summary, /夜晚/)
  assert.ok(byId.get('H4').stores.includes('Epic'))
  assert.ok(!byId.get('H4').stores.includes('Steam'))
  for (const alias of ['GTA', 'GTA5', 'GTA V', '给他爱']) assert.ok(byId.get('GTA').aliases.includes(alias))
})

test('时刻在全库可唯一定位，指定的十五款均有一至三个时刻', () => {
  const moments = games.flatMap(g => g.moments)
  unique(moments.map(m => m.id), '时刻编号重复')
  for (const g of games) {
    assert.ok(Array.isArray(g.moments) && g.moments.length <= 3, g.id)
    if (deepIds.includes(g.id)) assert.ok(g.moments.length > 0, g.id)
    for (const m of g.moments) {
      for (const key of ['id', 'kind', 'label', 'description', 'tag']) checkText(m[key], g.id + '.' + key)
      assert.ok(Object.hasOwn(momentKinds, m.kind), m.id)
      if (m.tag === 'unsupported') assert.match(m.description, /需要另/, m.id)
      else assert.ok(momentKinds[m.kind].includes(m.tag), m.id)
    }
  }
  assert.ok(games.some(g => !g.moments.length), '保留仅查阅的词条')
})

test('协议指定的体验与标签齐备', () => {
  for (const [id, tag] of [
    ['F1','neon'], ['F1','brisk'], ['SKY','calm'], ['B3','ink'],
    ['E2','garden'], ['E2','mint'], ['C1','grid']
  ]) assert.ok(tags(id).includes(tag), id + ' ' + tag)
  for (const [id, ...choices] of [
    ['D3','grid','strict'], ['F3','route','brisk'], ['G7','short','forgiving']
  ]) assert.ok(choices.some(t => tags(id).includes(t)), id)
})

test('核心玩法边界明确，整盘合并、联机、开放城市和牌型结算只供研究', () => {
  const allowed = { route: ['F1', 'F2', 'F3', 'E6', 'GTA'], garden: ['E1', 'E2', 'H1'], grid: ['C1', 'D3'] }
  for (const [engine, ids] of Object.entries(allowed)) {
    const matches = games.filter(g => tags(g.id).includes(engine))
    assert.ok(matches.length)
    for (const g of matches) assert.ok(ids.includes(g.id), g.id + ' ' + engine)
  }
  for (const [id, text] of [
    ['A1','冲刺'], ['C3','合并'], ['C1','原木'], ['D3','预告'], ['E2','明天'],
    ['H1','两个人'], ['GTA','城市'], ['SKY','牵手'], ['BAL','加分']
  ]) {
    const m = byId.get(id).moments.find(m => m.label.includes(text))
    assert.equal(m?.tag, 'unsupported', id)
  }
})

test('忽略空格和标点后，只有渠道旧称允许跨作重名', () => {
  const owners = new Map()
  for (const g of games) {
    for (const term of [g.title, g.en, ...g.aliases]) {
      const key = term.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu, '')
      if (key === 'origin') continue
      assert.ok(key.length > 0, g.id)
      assert.ok(!owners.has(key) || owners.get(key) === g.id, term)
      owners.set(key, g.id)
    }
  }
})

test('原商店应用编号一致，系列入口和历史页能追溯', async () => {
  const rows = (await read('./SOURCES.md')).split('\n')
  for (const source of original) {
    const g = byId.get(source.id)
    const row = rows.find(line => line.startsWith('| ' + source.id + ' |'))
    assert.ok(row.includes('](' + source.url + ')'), source.id)
    if (source.url.includes('store.steampowered.com') && source.id !== 'H4') {
      assert.equal(new URL(g.url).pathname.split('/')[2], new URL(source.url).pathname.split('/')[2], source.id)
      assert.ok(g.stores.includes('Steam'), source.id)
    }
  }
})

test('每条主链接均可在独立来源表中按编号追回', async () => {
  const lines = (await read('./SOURCES.md')).split('\n')
  for (const g of games) {
    const rows = lines.filter(line => line.startsWith('| ' + g.id + ' |'))
    assert.equal(rows.length, 1, g.id)
    assert.ok(rows[0].includes('| [' + g.en + '](' + g.url + ') | ' + g.year + ' |'), g.id)
    for (const [,url] of rows[0].matchAll(/\]\(([^)]+)\)/g)) {
      assert.equal(new URL(url).protocol, 'https:', g.id)
    }
  }
})
