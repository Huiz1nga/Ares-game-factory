import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../live-catalog.mjs'

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const {entries,pairs}=JSON.parse(read('./witnesses.json'))
const groups=Object.groupBy(entries,r=>r.batch)

test('原选九款与第十五轮公开交付的同规则玩法来源一致，不读取原题文件',()=>{
  // 只比较正式交付台的第一槽作品名，不用题号，不执行 HTML，也不回放旧测评。
  const page=read('../../output/交付/第15轮/造场-百题实机复审台.html')
  const board=JSON.parse(read('../../docs/pm/evidence/round15/board.json'))
  assert.equal(createHash('sha256').update(page).digest('hex'),board.sha256)
  const start=page.indexOf('{"books":')
  assert.ok(start>=0)
  const {books}=JSON.parse(page.slice(start,page.indexOf('</script>',start)))
  const names=books.find(b=>b.code==='as-chosen').cards
    .filter(c=>c.rule==='story.sweep').map(c=>c.original[0])
  assert.equal(names.length,9)
  assert.deepEqual(names.sort(),groups.review.map(w=>w.name).sort())
  assert.ok(groups.comparison.length>=6)
})

test('作品与公开目录一致，来源可定位，案例之间不重复',t=>{
  const apps=new Set(), urls=new Set()
  const hosts=['store.steampowered.com','blog.playstation.com','steamcommunity.com',
    'discoelysium.com','thqnordic.com','en.bandainamcoent.eu','baldursgate3.game','www.catan.com']
  for(const entry of entries){
    const rows=records.filter(g=>g.id===entry.id)
    assert.equal(rows.length,1)
    const g=rows[0]
    assert.equal(g.title,entry.name)
    assert.ok(g.steamId>0)
    apps.add(g.steamId)
    assert.ok(entry.urls.length)
    for(const link of entry.urls){
      const u=new URL(link)
      assert.equal(u.protocol,'https:')
      assert.ok(hosts.includes(u.hostname))
      if(hosts[0]===u.hostname||hosts[2]===u.hostname)assert.ok(u.pathname.startsWith('/app/'+g.steamId+'/'))
      urls.add(link)
    }
    for(const key of ['action','counter','question','at','limit'])assert.ok(entry[key]?.trim())
    for(const key of ['engine','rating','score','proof','decision','n'])assert.equal(Object.hasOwn(entry,key),false)
  }
  assert.equal(apps.size,entries.length)
  t.diagnostic(JSON.stringify({catalogue:records.length,identified:apps.size,links:urls.size}))
})

test('只对同一项输入与结果提出局部建议，缺条件时不指派分支',t=>{
  const supported=['story.sweep','deduce.switch','story.pulse','dispatch.sweep','tactics.switch']
  for(const [pair,[scope,branch,boundary]] of Object.entries(pairs)){
    assert.match(pair,/^[^→]+→[^→]+$/)
    assert.ok(boundary&&['part','ask','exclude'].includes(scope))
    assert.ok(scope==='part'?supported.includes(branch):branch===null)
    assert.ok(entries.some(e=>e.pairs.includes(pair)))
  }
  for(const [group,rows] of Object.entries(groups)){
    const counts={part:0,ask:0,exclude:0}
    for(const row of rows){
      assert.ok(row.pairs.length)
      const kinds=row.pairs.map(p=>pairs[p][0])
      counts[kinds.includes('part')?'part':kinds.includes('ask')?'ask':'exclude']++
    }
    t.diagnostic(JSON.stringify({group,...counts}))
  }
  // 语义对照，不能把分支关闭、条件重试、临时缺物、单人出门混作关系/派遣。
  for(const pair of ['增加能力或找新信息→重开检定','同时推进多人路线→失去支线资格',
    '挑选一人→夜间外出','分支抉择→人物存亡','调查现场→新增对话或动作',
    '明确拒绝→同伴永久离队','选择与秘密并列→因果未明'])assert.equal(pairs[pair][1],null)
  assert.equal(pairs['核对给定材料→按条件筛除'][1],'deduce.switch')
  assert.equal(pairs['查看多处任务→指派可用单位'][1],'dispatch.sweep')
  assert.equal(pairs['物资交易→改变持有资源'][1],'story.pulse')
  assert.equal(pairs['帮助一方→另一方失去支持'][1],'story.sweep')
})
