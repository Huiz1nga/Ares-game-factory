import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { evaluate, loadCases, score, validateCases } from './test-search.mjs'
import { search } from './mock-search.mjs'

const {rows, sha256} = await loadCases()
const row = q => {
  const r = rows.find(x => x.query === q)
  assert.ok(r, '找不到测试输入 '+q)
  return r
}
const single = (q, title, en, year) => score(row(q), [{title,en,year}])
const base = await realpath(fileURLToPath(new URL('.',import.meta.url)))

test('固定题集为 100 条正向、12 条反混淆、8 条应留空，每行一个对象',async () => {
  const raw = await readFile(join(base,'queries.json'),'utf8')
  const lines = raw.trim().split(/\r?\n/).slice(1,-1)
  assert.equal(lines.length,120)
  assert.deepEqual(lines.map(line => JSON.parse(line.replace(/,$/,''))),rows)
  assert.equal(rows.filter(r=>r.accept.length).length,100)
  assert.equal(rows.filter(r=>!r.accept.length && r.reject.length).length,12)
  assert.equal(rows.filter(r=>!r.accept.length && !r.reject.length).length,8)
  assert.match(sha256,/^[0-9a-f]{64}$/)
  assert.deepEqual([0,11,16,22,30,34,100,106,112].map(i=>rows[i].query),
    ['使命召唤4 2007年原版','地平线5','地平线 西之绝境','全战战锤3','无人深空','黑猴','COD 战区手游 Warzone Mobile','CS2 城市建设 天际线','北纬九十七度的柠檬邮局'])
})

test('每条允许标题独立可命中，所有禁排标题独立会报错', () => {
  for (const r of rows) {
    const year = score(r,[]).expectedYear ?? 2024
    for (const title of r.accept) assert.equal(score(r,[{title,year}]).rank,1,r.query+' / '+title)
    for (const en of r.reject) {
      const hit = score(r,[{en,year}])
      assert.equal(hit.rank,null)
      assert.ok(hit.rejectedFirst,r.query+' / '+en)
    }
  }
})

test('题集拒绝重复、空子串、误拼字段和归一化后自相矛盾的答案', () => {
  assert.throws(() => validateCases([rows[0],rows[0]]))
  for (const overrides of [{query:' '},{note:''},{accept:'ABC'},{reject:['？']},
    {id:5},{accept:['Cities II'],reject:['Cities 2']}]) {
    assert.throws(()=>validateCases([{...rows[0],...overrides}]))
  }
})

test('原样传入每条检索词且只调用一次，不以系列、别名、标签或编号冒充标题', () => {
  const seen = []
  evaluate(rows,q=>{seen.push(q);return []})
  assert.deepEqual(seen,rows.map(r=>r.query))
  const bad = {title:'其他作品',en:'Unrelated',id:'无人深空',series:'无人深空',aliases:["No Man's Sky"]}
  assert.equal(score(row('无人深空'),[bad]).rank,null)
  assert.equal(score(row('无人深空'),[{title:'无人',en:'深空'}]).rank,null)
})

test('中文或英文可独立命中，忽略商标、空格、标点、全半角及常用罗马代数', () => {
  assert.equal(single('NMS',null,'NO MAN’S SKY™').rank,1)
  assert.equal(single('地平线5','极限竞速：地平线 ５').rank,1)
  assert.equal(single('黑魂三','黑暗之魂Ⅲ').rank,1)
  assert.equal(single('战锤40k 星际战士2',null,'Warhammer 40,000: Space Marine 2').rank,1)
  assert.equal(single('文明VI',null,"Sid Meier's Civilization VI").rank,1)
  assert.equal(single('ｇｔａ５',null,'Grand Theft Auto V').rank,1)
})

test('不混淆数字、罗马代数和同名前缀，禁排字段优先', () => {
  assert.equal(single('全战战锤3',null,'Total War: WARHAMMER II').rank,null)
  assert.equal(single('战锤2全面战争',null,'Total War: WARHAMMER III').rank,null)
  assert.equal(single('地平线5','极限竞速 地平线50').rank,null)
  assert.equal(single('黑魂三','黑暗之魂30').rank,null)
  assert.equal(single('空洞骑士','空洞骑士','Hollow Knight: Silksong').rank,null)
  assert.equal(single('蔚蓝 celeste','蔚蓝档案','Blue Archive').rank,null)
  assert.equal(single('LOL','英雄联盟','League of Legends: Wild Rift').rank,null)
  assert.equal(single('杀戮尖塔','杀戮尖塔 2').rank,null)
})

test('显式首发年需要 year 字段一致，普通标题中的数字不充当年份', () => {
  const a = single('现代战争2 2009版',null,'Call of Duty: Modern Warfare II',2022)
  assert.equal(a.wrongYear,true)
  assert.equal(a.rank,null)
  assert.equal(single('现代战争2 2009版',null,'Modern Warfare 2 (2009)',2009).rank,1)
  assert.equal(single('现代战争2 2009版',null,'Modern Warfare 2 (2009)').rank,null)
  assert.equal(single('赛博朋客2077',null,'Cyberpunk 2077',2020).rank,1)
})

test('模拟返回精确统计首位、第二到第五位、第六位、无结果、误排和分组', () => {
  const {summary:s,failures,guardReview,positiveGroups} = evaluate(rows,search)
  assert.deepEqual(s.positive,{total:100,first:5,top5:10,firstPct:5,top5Pct:10,noResults:86,
    wrongFirst:9,rejectedFirst:6,wrongYear:1,beyondFive:1,errors:0})
  assert.deepEqual(s.guard,{total:12,rejectedFirst:2,otherFirst:2,noResults:8,errors:0})
  assert.deepEqual(s.empty,{total:8,correctlyEmpty:7,falseHit:1,errors:0})
  assert.equal(s.noResults,101)
  assert.equal(s.falseHit,12)
  assert.equal(s.rejectedFirst,8)
  assert.equal(s.failureCount,98)
  assert.equal(guardReview.length,12)
  assert.deepEqual(positiveGroups.map(x=>x.total),[11,5,6,8,4,66])
  for (const metric of ['first','top5','wrongFirst','noResults','errors','beyondFive','wrongYear'])
    assert.equal(positiveGroups.reduce((sum,g)=>sum+g[metric],0),s.positive[metric])
  const fifth = failures.find(x=>x.query==='战锤40k 星际战士2')
  const sixth = failures.find(x=>x.query==='地平线2 埃洛伊')
  assert.equal(fifth.rank,5)
  assert.equal(sixth.rank,6)
  assert.equal(sixth.top5.length,5)
  assert.equal(sixth.firstMatch.id,'mock-west')
  assert.equal(sixth.rejectedFirst,'极限竞速')
})

test('空库不能抬高命中率，反混淆无结果单独列出', () => {
  const {summary:s} = evaluate(rows,()=>[])
  assert.equal(s.positive.first,0)
  assert.equal(s.positive.top5,0)
  assert.equal(s.positive.noResults,100)
  assert.equal(s.guard.noResults,12)
  assert.equal(s.empty.correctlyEmpty,8)
  assert.equal(s.failureCount,100)
})

test('检索抛错、异步返回、损坏的列表项都单计，继续后续题目', () => {
  let i=0
  const results = evaluate(rows.slice(0,5),()=>{
    const pos=i++
    if (pos===0) throw new Error('模拟异常')
    if (pos===1) return Promise.resolve([])
    if (pos===2) return [null]
    if (pos===3) return {items:[]}
    return [{en:'Modern Warfare 3',year:2011}]
  })
  assert.equal(results.summary.errors,4)
  assert.equal(results.summary.positive.first,1)
  assert.equal(results.summary.positive.firstPct,20)
  assert.equal(results.summary.noResults,0)
  assert.equal(results.summary.falseHit,0)
  assert.equal(results.failures.length,4)
  assert.ok(results.failures.every(r=>r.error && r.count===null))
})

test('隔离目录验证相对导入、正式报告、严格退出码、无写入模式和模拟隔离', async () => {
  const temp = await mkdtemp(join(base,'.probe-'))
  const local = join(temp,'checks','discovery')
  const lib = join(temp,'library')
  const output = join(local,'search-report.json')
  const run = (...args) => {
    const env = {...process.env}
    delete env.NODE_TEST_CONTEXT
    return spawnSync(process.execPath,[join(local,'test-search.mjs'),...args],
      {cwd:temp,encoding:'utf8',windowsHide:true,env,timeout:10000})
  }
  try {
    await mkdir(local,{recursive:true})
    await mkdir(lib)
    for (const name of ['queries.json','test-search.mjs','mock-search.mjs'])
      await copyFile(join(base,name),join(local,name))
    const missing=run()
    assert.equal(missing.status,2)
    assert.match(missing.stderr,/未生成正式报告/)
    await assert.rejects(readFile(output),{code:'ENOENT'})
    await copyFile(join(base,'mock-search.mjs'),join(lib,'explore.mjs'))
    assert.equal(run('--no-write').status,0)
    await assert.rejects(readFile(output),{code:'ENOENT'})
    const strict=run('--strict')
    assert.equal(strict.status,1,strict.stderr)
    const raw=await readFile(output,'utf8')
    const report=JSON.parse(raw)
    assert.equal(report.mode,'library')
    assert.equal(report.queriesSha256,sha256)
    assert.equal(report.failures.length,98)
    const mock=run('--mock','--json')
    assert.equal(mock.status,0,mock.stderr)
    assert.equal(JSON.parse(mock.stdout).mode,'mock')
    assert.equal(await readFile(output,'utf8'),raw)
  } finally {
    const actual=await realpath(temp)
    assert.equal(dirname(actual),base)
    assert.match(basename(actual),/^\.probe-[A-Za-z0-9]+$/)
    await rm(actual,{recursive:true,force:true,maxRetries:3})
  }
})
