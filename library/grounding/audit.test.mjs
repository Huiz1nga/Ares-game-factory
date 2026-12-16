import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {data,sha,readText,originals} from './opinions.mjs'
import {summarize,usable} from './audit.mjs'

const ledger=data('ledger.json'),report=data('summary.json'),reg=data('preregister.json')
const lock=data('lock.json'),pre=data('precheck.json'),seal=data('opinions.json')
const current=ledger.filter(x=>x.period==='after')
const old=ledger.filter(x=>x.period==='before')

test('方案和登记指纹先于抽样、预检与原判锁定，保留动作接入前后时点',()=>{
  const sequence=[reg,lock,pre,seal].map(o=>Date.parse(o.at))
  for(let i=1;i<sequence.length;i++)assert.ok(sequence[i-1]<sequence[i])
  const files={design:'draw.mjs',axes:'frame.mjs',plan:'PLAN.md'}
  for(const [key,file] of Object.entries(files))assert.equal(createHash('sha256').update(readText(file)).digest('hex'),reg.protocol[key])
  assert.equal(sha(reg),lock.preregistration)
  assert.equal(sha(lock),seal.draw)
  assert.equal(sha(pre),seal.check)
  assert.equal(sha(originals()),seal.opinions)
  assert.equal(sha(ledger),report.digest)
  assert.equal(reg.protocol.baseline.source,lock.version.source)
  assert.equal(reg.protocol.baseline.matches,0)
  assert.ok(lock.version.firsts>0 && lock.version.matches>=lock.version.firsts)
})

test('每个位置首选恰好120，层内权重还原完整抽样框',()=>{
  assert.equal(reg.protocol.n,120)
  assert.equal(current.length,360)
  assert.equal(old.length,report.paired)
  assert.equal(report.main,current.length)
  assert.equal(ledger.length,pre.count)
  assert.equal(new Set(ledger.map(v=>v.ticket)).size,ledger.length)
  for(const slot of [0,1,2]){
    const group=current.filter(x=>x.slot===slot)
    const frame=lock.frames.filter(f=>f.i===slot)
    assert.equal(group.length,120)
    assert.equal(frame.reduce((s,f)=>s+f.N,0),lock.version.roles[slot].present)
    assert.equal(frame.reduce((s,f)=>s+f.n,0),120)
    for(const f of frame){
      const items=group.filter(x=>[x.source,x.risk,x.shift].join('/')===f.group)
      assert.equal(items.length,f.n)
      assert.ok(f.n>0 && f.n<=f.N && items.every(x=>x.weight===f.N/f.n))
    }
    assert.ok(Math.abs(group.filter(v=>v.product==='pass').reduce((a,b)=>a+b.weight,0)-lock.version.roles[slot].pass)<1e-7)
  }
})
test('阅读判词不受机器初检覆盖，公开表仅含匿名编号及简述理由',()=>{
  const opinions=originals()
  for(const row of ledger){
    const {ticket,grade,theme,reason}=row
    assert.deepEqual(opinions[ticket],{grade,theme,reason})
    assert.equal(ticket[0],'PVT'[row.slot])
    assert.ok(['archive','pixels','span','position'].includes(row.trace))
    assert.ok(['linked','review'].includes(row.precheck))
    assert.ok(['confirm','pass'].includes(row.product))
    assert.doesNotMatch(JSON.stringify(row),/https?:|"(?:appid|id|steamId|file|name|title|summary|description|digest|screenshot|image|text|url)"\s*:/i)
    if(row.source==='screen')assert.equal(grade,'B')
  }
  assert.ok(current.some(v=>v.product==='pass'&&!usable(v)))
  assert.ok(current.some(v=>v.product==='confirm'&&usable(v)))
})
test('旧首选只作成对比较，不重复计入本轮分母',()=>{
  for(const row of ledger) {
    if(row.shift!=='changed'){assert.equal(row.partner,null);continue}
    const other=ledger.find(x=>x.ticket===row.partner)
    assert.equal(other.partner,row.ticket)
    assert.equal(other.slot,row.slot)
    assert.notEqual(other.period,row.period)
    assert.notEqual(other.target,row.target)
  }
  assert.equal(current.filter(x=>x.shift==='changed').length,old.length)
  assert.deepEqual(summarize(ledger),report.roles)
})
test('候选增量、覆盖和通过数可分别核算',()=>{
  for (const i of [0,1,2]){
    const a=reg.protocol.baseline.roles[i],b=lock.version.roles[i],m=report.movement[i]
    assert.equal(b.candidates-a.candidates,m.addedCandidates)
    assert.equal(b.present-a.present,(m.changes.added||0)-(m.changes.removed||0))
    assert.equal(Object.values(m.changes).reduce((x,y)=>x+y),lock.version.population)
    assert.equal(Object.values(m.decisions).reduce((x,y)=>x+y),lock.version.population)
    assert.equal(b.pass,Object.entries(m.decisions).filter(([t])=>t.endsWith('-pass')).reduce((s,[,n])=>s+n,0))
    assert.ok(m.withMore>=m.withMoreSameTarget && m.withMoreSameTarget>=m.withMoreSameFirst)
  }
})
