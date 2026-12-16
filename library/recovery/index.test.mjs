import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { records } from '../live-catalog.mjs'
import { profiles } from '../dna/index.mjs'
import { suggestions } from './index.mjs'

const catalog = new Map(records.map(row => [row.id, row]))
const pool = new Map(profiles.map(row => [row.id, row]))
const slots = [0, 1, 2]
const fields = ['engine', 'world', 'feel']
const features = ['play', 'art', 'touch']
const sample = (id, slot, excluded = []) => {
  const record = catalog.get(id)
  assert.ok(record, id)
  return suggestions(record, slot, profiles, excluded)
}
const synthetic = data => ({id: 'internal-example', title: '内部样本', ...data})

test('无目录依赖的模块只有 suggestions 一个命名导出', async () => {
  const code = readFileSync(new URL('index.mjs', import.meta.url))
  const mod = await import('data:text/javascript;base64,' + code.toString('base64'))
  assert.deepEqual(Object.keys(mod), ['suggestions'])
  const row = catalog.get('console-forza-horizon-6')
  assert.equal(mod.suggestions(row, 0, profiles)[0].id, 'F2')
})

test('原始目录的强线索分别限定玩法、画面、手感', () => {
  for (const [id, slot, expected, fact] of [
    ['console-forza-horizon-6', 0, 'drive', '日本开放世界公路竞速'],
    ['west-ac-2', 0, 'jump', '屋顶跑酷'],
    ['east-blade-and-soul', 0, 'fly', '轻功滑翔'],
    ['steam-223750', 0, 'fly', '飞行'],
    ['steam-3058630', 0, 'drive', '汽车模拟'],
    ['steam-3288210', 0, 'jump', '精确平台'],
    ['cod-mw2-2009', 1, 'alpine', '冰雪山地'],
    ['east-my-time-at-sandrock', 1, 'dusk', '暖色沙漠'],
    ['east-tale-of-immortal', 1, 'ink', '水墨山川'],
    ['cod-bocw', 1, 'neon', '霓虹街景'],
    ['east-blade-and-soul', 2, 'flow', '轻功滑翔'],
    ['east-honkai-impact-3rd', 2, 'snap', '极限闪避'],
    ['west-nfs-2015', 2, 'weight', '街头漂移']
  ]) {
    const result = sample(id, slot)
    assert.ok(result.length, id)
    for (const option of result) {
      assert.equal(pool.get(option.id)[fields[slot]], expected, id)
      assert.ok(option.reason.includes('「' + fact + '」'), id)
    }
  }
})

test('每次只取请求的行，玩法留空的候选仍可给画面或操控', () => {
  const r = synthetic({genre: '赛车竞速', art: ['霓虹街景'], play: ['极限闪避']})
  assert.ok(suggestions(r, 0, profiles).every(x => pool.get(x.id).engine === 'drive'))
  assert.equal(suggestions(r, 1, profiles)[0].id, 'west-cyberpunk-2077')
  assert.equal(suggestions(r, 2, profiles)[0].id, 'steam-2193540')
  assert.deepEqual(sample('west-fallout-new-vegas', 1).map(x => pool.get(x.id).world), ['dusk', 'neon'])
  assert.deepEqual(sample('west-fallout-new-vegas', 0), [])
  assert.deepEqual(sample('console-forza-horizon-6', 2), [])
  assert.deepEqual(suggestions(synthetic({play: ['雪山'], art: ['山地滑翔']}), 1, profiles), [])
  assert.deepEqual(suggestions(synthetic({art: ['山地滑翔']}), 0, profiles), [])
  assert.deepEqual(suggestions(synthetic({art: ['极限闪避']}), 2, profiles), [])
})

test('已具备档案时不提供替换，包含玩法本就留空的作品', () => {
  for (const {id} of profiles) {
    const r = catalog.get(id)
    assert.ok(r)
    for (const slot of slots) assert.deepEqual(suggestions(r, slot, profiles), [], id)
  }
})

test('标题、系列、提问、概述、大类与非完整词都不能单独触发', () => {
  const r = synthetic({
    title: '霓虹街景 赛车竞速 极限闪避',
    aliases: ['赛车', '平台跳跃'], en: 'Flying Cars Racing', series: '极限竞速 地平线',
    group: catalog.get('F2').group, genre: '开放世界', art: ['3D', '写实', '像素图形', '水墨界面'],
    play: ['跨平台对战', '游戏', '动作', '快节奏', '驾驶说明', '竞速挑战', '赛车<script>'],
    summary: '街头漂移、墙间连跳、轻功滑翔', question: '是飞行还是转向？'
  })
  for (const slot of slots) assert.deepEqual(suggestions(r, slot, profiles), [])
  for (const play of [['竞速'], ['驾驶'], ['2D 平台'], ['3D 平台'], ['飞行'], ['节奏'], ['跑酷推理']]) {
    assert.deepEqual(suggestions(synthetic({genre:'探索', play}), 0, profiles), [])
  }
})

test('真实冲突样本不推荐玩法，不能将局部 UI 当作水墨世界', () => {
  for (const id of [
    'steam-4678800',       // 火车，同时有驾驶与汽车模拟
    'steam-2591280',       // 车队经理
    'steam-2404880',       // 汽车经销商
    'steam-2740170',       // 赛马管理
    'steam-3328490',       // 机场管制
    'steam-4284560',       // 足球与竞速
    'steam-3132930',       // 纪念碑谷的孤立精确平台标签
    'steam-4745080',       // 围棋教学与 3D 平台
    'steam-3362990',       // 回合战术与 2D 平台
    'steam-291550',        // 平台格斗
    'steam-2000770',       // 滚球物理解谜
    'steam-3504700',       // 物理竞速与平台跑酷混标
    'jp-sonic-murder',     // 推理视觉小说
    'east-eggy-party',     // 翻滚竞速
    'lore-tw-warhammer-ii' // 仪式竞赛
  ]) assert.deepEqual(sample(id, 0), [], id)
  assert.deepEqual(sample('east-tale-of-wuxia', 1), [])
  assert.deepEqual(sample('steam-3132930', 2), [])
  assert.deepEqual(sample('phase4d-vault-of-the-void', 2), [])
})

test('排除已选 ID、去重、候选缺失或失去对应能力时不泛化', () => {
  const r = catalog.get('console-forza-horizon-6')
  const three = sample(r.id, 0)
  assert.equal(three.length, 3)
  const ids = three.map(x => x.id)
  assert.deepEqual(sample(r.id, 0, ids.slice(0, 2)), three.slice(2))
  assert.deepEqual(sample(r.id, 0, ids), [])
  assert.deepEqual(suggestions(r, 0, [pool.get('GTA')]), [])
  assert.deepEqual(suggestions(r, 0, [{...pool.get('F2'), engine:null}]), [])
  assert.deepEqual(suggestions(r, 0, [{...pool.get('F2'), pattern:'toString'}]), [])
  assert.deepEqual(suggestions(r, 0, [{...pool.get('F2'), play:''}]), [])
  assert.deepEqual(suggestions(r, 0, [pool.get('F2'), pool.get('F2')]), three.slice(0, 1))
  assert.deepEqual(suggestions(r, 0, [...profiles].reverse()), three)
  const alt = sample('cod-bocw', 1, ['west-cyberpunk-2077'])
  assert.deepEqual(alt.map(x => x.id), ['steam-1139900'])
  assert.deepEqual(sample('cod-bocw', 1, ['west-cyberpunk-2077','steam-1139900','F1']), [])
})

test('输入只读、结果互不影响，非法参数安全返回空数组', () => {
  const freeze = data => {
    if (data && typeof data === 'object') {
      for (const item of Object.values(data)) freeze(item)
      Object.freeze(data)
    }
    return data
  }
  const r = freeze(structuredClone(catalog.get('west-nfs-2015')))
  const ps = freeze(structuredClone(profiles))
  const skip = freeze(['F1', 'SKY'])
  for (const slot of slots) {
    const result = suggestions(r, slot, ps, skip)
    assert.ok(result.length)
    assert.ok(result.every(x => !skip.includes(x.id)))
    result[0].reason = '测试修改'
    assert.notEqual(suggestions(r, slot, ps, skip)[0].reason, '测试修改')
  }
  for (const item of [null, {}, 5, {id:' ', genre:'飞行'}, {id:'test', play:'平台跳跃'}]) {
    assert.deepEqual(suggestions(item, 0, ps), [])
  }
  for (const bad of [undefined, -1, 3, '0', 0.5, null, NaN]) assert.deepEqual(suggestions(r, bad, ps), [])
  assert.deepEqual(suggestions(r, 0, null), [])
  assert.deepEqual(suggestions(r, 0, ps, 'F1'), [])
  assert.deepEqual(suggestions(r, 0, [null, {}, 'F2']), [])
})

test('逐条核验缺档记录的证据、候选与覆盖数，分母仅为缺档作品', t => {
  const missing = records.filter(r => !pool.has(r.id))
  const reviewed = JSON.parse(readFileSync(new URL('../dna/review.json', import.meta.url), 'utf8'))
  const levels = new Map(reviewed.records.map(row => [row.id, row.level]))
  const used = new Set()
  const report = {
    catalog: records.length, profiles: profiles.length, missing: missing.length,
    rows: slots.map(slot => ({slot, offered: 0, candidates: 0, first: {}, distinct: new Set()})),
    any: 0, none: 0, origin: {}, uniqueByLevel: {}, firstByLevel: {}
  }
  const patterns = {sweep:'长弧顺行', switch:'交替折返', pulse:'疏密交替'}
  for (const r of missing) {
    let any = false
    for (const slot of slots) {
      const result = suggestions(r, slot, profiles)
      assert.ok(result.length <= 3)
      if (!result.length) continue
      any = true
      const stats = report.rows[slot]
      const field = fields[slot]
      const first = pool.get(result[0].id)[field]
      const level = levels.get(result[0].id) ?? '未标注'
      report.firstByLevel[level] = (report.firstByLevel[level] ?? 0) + 1
      stats.offered++
      stats.candidates += result.length
      stats.first[first] = (stats.first[first] ?? 0) + 1
      const allowed = new Set(slot === 0 ? [r.genre, ...r.play] : slot === 1 ? r.art : r.play)
      const effects = new Set()
      assert.equal(new Set(result.map(x => x.id)).size, result.length)
      for (const item of result) {
        assert.deepEqual(Object.keys(item).sort(), ['id','reason'])
        const p = pool.get(item.id)
        assert.ok(p && p.id !== r.id && p[field], r.id)
        used.add(item.id)
        stats.distinct.add(item.id)
        const effect = slot === 0 ? p.engine + '/' + p.pattern : p[field]
        assert.ok(!effects.has(effect), r.id)
        effects.add(effect)
        if (slot === 0) assert.ok(item.reason.includes(patterns[p.pattern]))
        const evidence = item.reason.split('，仅建议借用')
        assert.equal(evidence.length, 2)
        const facts = [...evidence[0].matchAll(/「([^」]+)」/gu)].map(match => match[1])
        assert.ok(facts.length && facts.every(fact => allowed.has(fact)), r.id)
        assert.ok(evidence[1].includes(p[features[slot]]), item.id)
      }
      const skip = result.slice(0, 2).map(x => x.id)
      assert.ok(suggestions(r, slot, profiles, skip).every(o => !skip.includes(o.id)))
    }
    if (any) {
      report.any++
      report.origin[r.origin] = (report.origin[r.origin] ?? 0) + 1
    } else report.none++
  }
  for (const id of used) {
    const level = levels.get(id) ?? '未标注'
    report.uniqueByLevel[level] = (report.uniqueByLevel[level] ?? 0) + 1
  }
  for (const row of report.rows) row.distinct = row.distinct.size
  assert.equal(report.any + report.none, missing.length)
  t.diagnostic(JSON.stringify(report))
})
