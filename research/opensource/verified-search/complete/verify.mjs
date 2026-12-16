import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Script} from 'node:vm'
import {search,evidenceFor,createSearch} from './index.mjs'
import {key,sha,read,compose} from './merge.mjs'

const json=name=>JSON.parse(read(name))
const old=json('../combined/catalog.json').entries
const af=json('../../coop-cooking/records.json')
const controls=json('../../play-controls/records.json')
const rows=json('catalog.json').entries
const inventory=json('inventory.json')
const {catalog,grid,totals}=compose()
const count=a=>new Set(a).size
const names=entries=>new Set(entries.map(e=>e.repo.toLowerCase()))
const ids=entries=>entries.map(e=>e.id)
const cards=f=>search({...f,limit:500}).items.flatMap(r=>r.entries)
const all=cards({})
const refs=entries=>new Set(entries.flatMap(e=>e.refs))
const urls=refs(rows)
const raw=rows.flatMap(e=>[e,...e.also])
assert.equal(sha(read('catalog.json')),inventory.output.catalogSha256)
assert.ok(JSON.stringify(catalog.entries)===JSON.stringify(rows))
for(const k of Object.keys(totals))assert.deepEqual(inventory[k],totals[k])
assert.equal(names(old).size,457)
assert.equal(names(af.records).size,8)
assert.equal(names(old).intersection(names(af.records)).size,0)
assert.equal(names(rows).size,465)
assert.equal(count(rows.map(key)),500)
assert.equal(count(ids(rows)),500)
assert.equal(count(ids(raw)),513)
assert.equal(raw.length,513)
assert.equal(all.length,500)
assert.equal(urls.size,1196)
assert.equal([...urls].filter(u=>u.includes('/tree/')).length,1)
assert.equal(rows.filter(e=>e.status==='fixed').length,483)
assert.equal(rows.filter(e=>e.also.length).length,13)
assert.equal(count(rows.filter(e=>e.status==='fixed').map(e=>e.source)),480)
assert.equal(Object.values(totals.repositoryRoles).reduce((a,b)=>a+b),465)
assert.deepEqual(createSearch().summary,{repos:465,entries:500,fixed:450,leadOnly:15,lead:17,external:0,pending:2,review:20})
for(const e of all){
  assert.ok(e.risk&&e.observation&&e.parameter&&e.principle,e.id)
  assert.ok(e.refs.includes(e.source),e.id)
  for(const url of [...e.refs,e.licenseUrl].filter(Boolean)){
    const u=new URL(url)
    assert.equal(u.origin,'https://github.com')
    assert.ok(u.pathname.toLowerCase().startsWith('/'+e.repo.toLowerCase()+'/'))
    assert.equal(u.pathname.split('/')[4],e.commit)
  }
}
for(const e of raw){
  const canonical=evidenceFor(e.id)
  assert.equal(key(canonical),key(e))
  assert.ok(canonical.refs.includes(e.source))
  assert.ok(ids(cards({q:e.id})).includes(canonical.id),'编号 '+e.id)
  assert.ok(ids(cards({topic:e.topic})).includes(canonical.id),'方向 '+e.id)
}
assert.equal(evidenceFor('no/entry'),null)
for(const e of old){
  const a=evidenceFor(e.id),detail=[a,...a.also].find(x=>x.id===e.id)
  for(const field of ['repo','commit','license','licenseStatus','licenseUrl','scope','status','risk','parameter','observation','principle','source','digest','check','topic']){
    assert.equal(detail[field],e[field],e.id+' '+field)
  }
  for(const url of e.refs)assert.ok(a.refs.includes(url),e.id)
}
const afLinks=[]
for(const r of af.records)for(const a of r.lessons){
  const e=evidenceFor('coop-cooking/'+a.id)
  assert.equal(e.repo,r.repo)
  assert.equal(e.commit,r.commit)
  assert.equal(e.observation,a.parameter)
  assert.equal(e.parameter,a.experiment)
  assert.equal(e.risk,a.risk)
  assert.equal(e.scope,r.licenseScope)
  assert.equal(e.licenseUrl,r.licenseProof.url)
  assert.equal(e.licenseDigest,r.licenseProof.sha256)
  assert.deepEqual(e.refs,a.files.flatMap(f=>f.links))
  afLinks.push(...e.refs)
}
assert.deepEqual(new Set([...refs(old),...afLinks]),urls)
const cases=[
  [{mechanism:'coop'},8,10],
  [{mechanism:'本批核验'},8,11],
  [{mechanism:'coop',engine:'Unity'},1,2],
  [{mechanism:'coop',engine:'Web'},3,3],
  [{mechanism:'coop',engine:'Godot'},4,5],
  [{mechanism:'coop',device:'pointer'},2,2],
  [{mechanism:'coop',device:'logic'},6,8],
  [{mechanism:'coop',device:'touch'},0,0],
  [{q:'新手提示',literal:true},0,0],
  [{q:'合成',licenseStatus:'pending'},0,0],
  [{q:'authoring/order'},1,1],
  [{q:'mix_manager.gd#L15-L22'},1,1],
  [{status:'fixed'},450,483],
  [{status:'leadOnly'},15,15],
  [{status:'lead'},17,17],
  [{licenseStatus:'pending'},2,2],
  [{licenseStatus:'pending',status:'fixed'},0,0]
]
for(const [f,n,m] of cases){
  const t=search({...f,limit:0})
  assert.deepEqual([t.summary.repos,t.summary.entries,t.items.length],[n,m,0],JSON.stringify(f))
}
for(const [s,n] of [['proof',443],['review',20],['pending',2]]){
  assert.equal(search({licenseStatus:s}).summary.repos,n)
}
const pending=cards({licenseStatus:'pending'})
assert.ok(pending.every(e=>e.licenseUrl===null&&e.status==='lead'))
const examples=[]
for(const [q,id] of Object.entries({
  '新手提示':'teach','同屏轮流':'turn','交接':'invite','厨师选择原材料':'bag',
  '配方组合':'mix','步骤反馈':'pace','订单节奏':'queue','缺料':'explain','出餐':'ready','回合结算':'commit',
  '合成':'mix','引导':'teach','备料':'bag'
})){
  const r=search(q)
  assert.equal(r.items[0]?.entries[0].id,'coop-cooking/'+id,q)
  examples.push({q,repos:r.summary.repos,first:r.items[0].entries[0].id})
}
for(const q of ['手动移动防误触','换手轮流','资源经营交单','双人做饭']){
  const r=search(q)
  assert.ok(r.summary.repos>0)
  examples.push({q,repos:r.summary.repos,first:r.items[0].entries[0].id})
}
for(const q of ['','合成','换手轮流','订单节奏','双人做饭']){
  const full=search({q,limit:500})
  const pages=[]
  for(let offset=0;offset<full.summary.repos;offset+=6)pages.push(...search({q,limit:6,offset}).items)
  assert.equal(names(pages).size,full.summary.repos)
  assert.deepEqual(ids(pages.flatMap(e=>e.entries)),ids(full.items.flatMap(e=>e.entries)))
}
for(const patch of [controls,af])assert.deepEqual(createSearch(patch).summary,createSearch().summary)
const other=structuredClone(af.records[0])
other.lessons[0].parameter='内部扩展去重检查'
const local=createSearch({version:1,records:[other,other]})
assert.equal(local.summary.repos,465)
assert.equal(local.summary.entries,501)
assert.equal(local.search({licenseStatus:'reported'}).summary.entries,1)
assert.equal(local.search({q:other.lessons[0].parameter,status:'fixed'}).summary.entries,0)
other.lessons[0].url='file:///invalid'
assert.throws(()=>createSearch({version:1,records:[other]}))
assert.equal(search({status:'external'}).summary.repos,0)
assert.deepEqual(grid.map(x=>[x.sliceDue,x.freshFrom,x.wins]),[[9,5,9],[9,9,3],[8,5,6],[8,9,0]])
assert.ok(grid.every(x=>x.wins===x.early+x.late))
const html=read('index.html')
assert.equal(sha(html),inventory.output.pageSha256)
assert.doesNotMatch(html,/<script\s+src|<iframe|<img\s|\bfetch\(|\bXMLHttpRequest\b|\beval\(|localStorage|@import\s|url\(/i)
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
assert.equal(scripts.length,1)
new Script(scripts[0][1])
const embedded=JSON.parse(scripts[0][1].split('const catalog=')[1].split('\nconst historyGrid=')[0])
assert.ok(JSON.stringify(embedded.entries)===JSON.stringify(rows))
const report={
  checks:'仅核对本地索引、历史公开快照与链接结构，本次未发起网络请求。',
  repos:465,originalIds:raw.length,uniqueCards:rows.length,aliases:totals.rolledUp,
  originalRefs:refs(old).size,newRefs:count(afLinks),distinctRefs:urls.size,
  licenseLinks:count(rows.map(e=>e.licenseUrl).filter(Boolean)),pending:pending.map(e=>e.repo),
  mechanismQueries:examples,filterCases:cases.length,schedule:grid,output:inventory.output
}
const output=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--save'))writeFileSync(new URL('verification.json',import.meta.url),output)
else assert.ok(output===read('verification.json'),'验证快照发生变化')
console.log('核对通过',report.repos,'仓、',report.uniqueCards,'张卡、',report.originalIds,'个原始编号、',report.distinctRefs,'个依据链接、',report.licenseLinks,'个许可链接')
