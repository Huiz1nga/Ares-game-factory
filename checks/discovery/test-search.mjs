import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'

const casesFile = new URL('./queries.json', import.meta.url)
const realReport = new URL('./search-report.json', import.meta.url)
const roman = ['','i','ii','iii','iv','v','vi','vii','viii','ix','x','xi','xii']
const isText = x => typeof x === 'string' && !!x.trim()

// 只规范返回标题和预期子串。原始检索词逐字传给 search，不替引擎改错或翻译。
export function normalizeTitle(s) {
  if (typeof s !== 'string') return ''
  return s.replace(/[™®©]/gu, '').normalize('NFKC').toLowerCase()
    .replace(/(?<![a-z])[ivx]+(?![a-z])/gu, m => roman.includes(m) ? String(roman.indexOf(m)) : m)
    .replace(/(?<=\d),(?=\d{3}(?!\d))/gu, '')
    // 防止把 2 (2009) 拼成 22009。40,000 先按千位分隔符合并。
    .replace(/(?<=\d)[^\p{L}\p{N}]+(?=\d)/gu, ' ')
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .replace(/(?<!\d) | (?!\d)/gu, '')
}
function contains(title, term) {
  if (!term) return false
  let start = 0
  while ((start = title.indexOf(term, start)) !== -1) {
    const before = title[start - 1] ?? '', after = title[start + term.length] ?? ''
    if (!(/\d/.test(before) && /^\d/.test(term)) && !(/\d/.test(after) && /\d$/.test(term))) return true
    start++
  }
  return false
}
export function validateCases(rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('题集须是非空 JSON 数组')
  const seen = new Set()
  for (const [i, r] of rows.entries()) {
    const fail = message => { throw new Error('第 ' + (i+1) + ' 题，' + message) }
    if (!r || Object.keys(r).sort().join(',') !== 'accept,note,query,reject') fail('字段与约定不符')
    if (!isText(r.query) || !isText(r.note)) fail('缺少原始检索词或出题说明')
    const key = r.query.trim().normalize('NFKC').toLowerCase()
    if (seen.has(key)) fail('检索词重复')
    seen.add(key)
    for (const field of ['accept','reject']) {
      if (!Array.isArray(r[field]) || !r[field].every(s => isText(s) && normalizeTitle(s))) fail('标题子串无效')
      if (new Set(r[field]).size !== r[field].length) fail('标题子串重复')
    }
    const rejected = new Set(r.reject.map(normalizeTitle))
    if (r.accept.some(t => rejected.has(normalizeTitle(t)))) fail('同一标题既允许又禁止')
  }
  return rows
}

export async function loadCases() {
  const raw = await readFile(casesFile)
  if (raw.subarray(0, 3).equals(Buffer.from([239,187,191]))) throw new Error('题集不能有 BOM')
  const rows = validateCases(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)))
  const sha256 = createHash('sha256').update(raw).digest('hex')
  return { rows, sha256 }
}
function needles(list) { return list.map(raw => ({ raw, key: normalizeTitle(raw) })) }
const match = (titles, list) => list.find(t => titles.some(s => contains(s, t.key)))?.raw ?? null
function yearIn(query) {
  const year = query.normalize('NFKC').match(/(?<!\d)((?:19|20)\d{2})\s*(?:年|版)/u)
  return year ? Number(year[1]) : null
}
const kind = r => r.accept.length ? 'positive' : r.reject.length ? 'guard' : 'empty'

// 只读取标题、首发年和追溯编号。系列、别名、介绍、标签均不可替代标题命中。
function snapshot(game) {
  if (!game || (!isText(game.title) && !isText(game.en))) throw new Error('结果项缺少有效标题')
  return {
    id: isText(game.id) || Number.isFinite(game.id) ? game.id : null,
    title: isText(game.title) ? game.title : null,
    en: isText(game.en) ? game.en : null,
    year: Number.isInteger(game.year) ? game.year : null
  }
}

export function score(row, games, number = 1) {
  if (!Array.isArray(games)) {
    if (games instanceof Promise) games.catch(() => {})
    throw new Error('search(query) 必须同步返回数组')
  }
  const group = kind(row), expectedYear = yearIn(row.query)
  const yes = needles(row.accept), no = needles(row.reject)
  let rank = null, rejectedFirst = null, wrongYear = false, firstMatch = null
  const top5 = []
  for (let i = 0; i < games.length; i++) {
    const g = snapshot(games[i])
    if (i < 5) top5.push(g)
    if (i && (rank !== null || group !== 'positive')) continue
    const titles = [g.title, g.en].map(normalizeTitle)
    const accepted = match(titles, yes), rejected = match(titles, no)
    const yearOK = expectedYear === null || expectedYear === g.year
    if (i === 0) {
      rejectedFirst = rejected
      wrongYear = !!accepted && !yearOK
    }
    // 即使英文字段看似命中，也不能把中文已明确排除的续作当作正解。
    if (accepted && !rejected && yearOK) {
      rank = i + 1
      firstMatch = { ...g, matched:accepted }
    }
  }
  let issue = null
  if (group === 'empty' && games.length) issue = '无目标输入却返回作品'
  if (rejectedFirst) issue = '首位命中禁排标题'
  if (group === 'positive' && rank !== 1 && !issue) {
    issue = !games.length ? '正向题无结果' : wrongYear ? '同名作品首发年不符或缺失' :
      rank === null ? '返回列表中没有目标' : rank <= 5 ? '目标在第二至第五位' : '目标在第五位之后'
  }
  return { number, group, ...row, expectedYear, count:games.length, rank, firstMatch,
    rejectedFirst, wrongYear, top5, issue }
}

function stats(results) {
  const total = results.length
  const n = predicate => results.filter(predicate).length
  const rate = count => total ? Math.round(10000 * count / total) / 100 : null
  const first = n(x => x.rank === 1)
  const top5 = n(x => x.rank !== null && x.rank <= 5)
  return {
    total, first, top5, firstPct:rate(first), top5Pct:rate(top5),
    noResults:n(x => x.count === 0), wrongFirst:n(x => x.count > 0 && x.rank !== 1),
    rejectedFirst:n(x => x.rejectedFirst), wrongYear:n(x => x.wrongYear),
    beyondFive:n(x => x.rank > 5), errors:n(x => x.error)
  }
}

export function evaluate(rows, search) {
  validateCases(rows)
  if (typeof search !== 'function') throw new Error('缺少命名导出 search')
  const results = rows.map((row, i) => {
    try { return score(row, search(row.query), i + 1) }
    catch (err) {
      return { number:i+1, group:kind(row), ...row, count:null, rank:null, top5:[],
        issue:'调用异常或返回格式不符', error:String(err?.message ?? err).slice(0,180) || '未知异常' }
    }
  })
  const by = name => results.filter(x => x.group === name)
  const positive = stats(by('positive')), guard = by('guard'), empty = by('empty')
  const failures = results.filter(x => x.issue)
  const summary = {
    total:results.length, positive,
    guard: {
      total:guard.length, rejectedFirst:guard.filter(x => x.rejectedFirst).length,
      otherFirst:guard.filter(x => x.count > 0 && !x.rejectedFirst).length,
      noResults:guard.filter(x => x.count === 0).length, errors:guard.filter(x => x.error).length
    },
    empty: {
      total:empty.length, correctlyEmpty:empty.filter(x => x.count === 0).length,
      falseHit:empty.filter(x => x.count > 0).length, errors:empty.filter(x => x.error).length
    },
    noResults:results.filter(x => x.count === 0).length,
    rejectedFirst:results.filter(x => x.rejectedFirst).length,
    falseHit:failures.filter(x => x.count > 0).length,
    errors:results.filter(x => x.error).length, failureCount:failures.length
  }
  // 反混淆题未撞禁排也可能无结果或给出别的错误答案，保留首位供人核查。
  const guardReview = guard.map(r => ({ number:r.number, query:r.query, first:r.top5[0] ?? null,
    count:r.count, rejectedFirst:r.rejectedFirst ?? null, issue:r.issue }))
  return { summary, failures, guardReview, positiveGroups:byGroup(results) }
}

function print(report) {
  const {summary:s} = report
  const p = s.positive, g = s.guard, e = s.empty
  console.log(report.mode === 'mock' ? '模拟库自检，不能当作平台检索结果' : '造场检索验收')
  console.log('正向 '+p.total+' 题，首位 '+p.first+'（'+p.firstPct+'%），前五 '+p.top5+'（'+p.top5Pct+'%），无结果 '+p.noResults+'，首位错误 '+p.wrongFirst+'，异常 '+p.errors)
  console.log('反混淆 '+g.total+' 题，首位禁排 '+g.rejectedFirst+'，其他首位 '+g.otherFirst+'，无结果 '+g.noResults+'，异常 '+g.errors)
  console.log('应为空 '+e.total+' 题，正确留空 '+e.correctlyEmpty+'，误返回 '+e.falseHit+'，异常 '+e.errors)
  console.log('全部 '+s.total+' 题，无结果 '+s.noResults+'，误命中 '+s.falseHit+'（含首位禁排 '+s.rejectedFirst+'），异常 '+s.errors+'，需复核 '+s.failureCount)
}

// 这些段号只对应随附的固定题集。新增、删题或改顺序时应一起调整段号。
const groups = [
  ['使命召唤',1,11], ['地平线赛车',12,16], ['西之绝境与相关作品',17,22],
  ['战锤',23,30], ['无人深空',31,34], ['其他热门作品',35,100]
]
function byGroup(results) {
  if (results.length !== 120 || results.slice(0,100).some(r => r.group !== 'positive')) return []
  return groups.map(([name,from,to]) => ({ name, from, to, ...stats(results.slice(from-1,to)) }))
}

async function main(args) {
  const flags = new Set(args)
  if (flags.has('--help')) {
    console.log('node checks/discovery/test-search.mjs [--mock] [--no-write] [--json] [--strict]')
    console.log('默认调用共用搜索并写本组 search-report.json。模拟库仅自检，不写正式报告。')
    return
  }
  for (const flag of flags) if (!['--mock','--no-write','--json','--strict'].includes(flag)) throw new Error('未知参数 '+flag)
  const {rows,sha256} = await loadCases()
  const mock = flags.has('--mock')
  let search
  if (mock) ({ search } = await import('./mock-search.mjs'))
  else {
    try { ({ search } = await import('../../library/explore.mjs')) }
    catch (error) {
      throw new Error('共用搜索模块未就绪或载入失败，未生成正式报告。可单独使用 --mock 自检。\n'+error.message)
    }
  }
  const report = { mode:mock ? 'mock':'library', schema:'discovery/1', queriesSha256:sha256,
    evaluatedAt:new Date().toISOString(), ...evaluate(rows, search) }
  const write = !mock && !flags.has('--no-write')
  const json = JSON.stringify(report, null, 2)
  if (write) await writeFile(realReport, json + '\n', 'utf8')
  if (flags.has('--json')) console.log(json)
  else {
    print(report)
    if (write) console.log('本次报告已写入 checks/discovery/search-report.json')
  }
  if (report.summary.errors || (flags.has('--strict') && report.summary.failureCount)) process.exitCode = 1
}

if (!process.env.NODE_TEST_CONTEXT && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).catch(err => { console.error(err.message); process.exitCode = 2 })
}
