import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createSearch,search,searchVerified,experiments,probe,topics,devices} from './index.mjs'
import catalog from './catalog.json' with {type:'json'}
import {selection} from './principles.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const idx=createSearch()
const all=search({limit:500})
assert.deepEqual(idx.summary,{repos:449,entries:492,fixed:434,leadOnly:15,lead:17,external:0,pending:2,review:20})
assert.deepEqual(idx.summary,all.summary)
assert.equal(new Set(all.items.map(i=>i.repo.toLowerCase())).size,449)
const entries=all.items.flatMap(item=>item.entries)
assert.equal(entries.length,492)
const fixed=entries.filter(e=>e.status==='fixed')
assert.equal(fixed.length,475)
for(const e of fixed){
  assert.match(e.digest,/^[a-f0-9]{64}$/)
  assert.ok(e.principle&&e.observation&&e.risk&&e.scope&&e.parameter)
  const prefix='https://github.com/'+e.repo.toLowerCase()+'/blob/'+e.commit+'/'
  assert.ok(e.licenseUrl.toLowerCase().startsWith(prefix))
  assert.ok(e.refs.includes(e.source))
  for(const ref of e.refs){
    assert.ok(ref.toLowerCase().startsWith(prefix))
    const h=ref.match(/#L([1-9]\d*)(?:-L([1-9]\d*))?$/)
    assert.ok(h&&(!h[2]||Number(h[2])>=Number(h[1])))
  }
}
assert.ok(Object.isFrozen(all.items[0].entries[0]))
assert.throws(()=>{all.items[0].entries[0].tags[0]='覆盖'},TypeError)
for(const id of Object.keys(selection))assert.ok(fixed.some(e=>e.id===id))
for(const [filter,n] of [[{status:'leadOnly'},15],[{status:'lead'},17],[{licenseStatus:'pending'},2],[{status:'fixed',licenseStatus:'pending'},0],[{status:'external'},0],[{q:'e308js/e308',engine:'未标明',device:'unknown'},0],[{q:'e308js/e308',engine:'未标明',device:'logic'},1],[{mechanism:'order',device:'keyboard'},1],[{q:'无这种玩法0123'},0],[{q:'手柄 死区',device:'touch',license:'MIT'},0]]){
  assert.equal(search(filter).summary.repos,n,JSON.stringify(filter))
}
const combos=[['手动移动防误触','move','touch','open-era/OpenGames'],['换手轮流','turn','logic','boardgameio/boardgame.io'],['资源经营交单','order','logic','e308js/e308']]
const tests=[]
for(const [q,k,device,repo] of combos){
  const result=searchVerified({q,device,status:'fixed',licenseStatus:'proof',license:'MIT'})
  const first=result.items[0].entries[0]
  assert.equal(first.repo,repo)
  assert.equal(first.id,experiments[k].source)
  assert.equal(result.summary.repos,search({mechanism:k,device,status:'fixed',licenseStatus:'proof',license:'MIT'}).summary.repos)
  const cases=experiments[k].values.map(value=>({value,...probe(k,value)}))
  tests.push({q,k,device,first:repo,source:first.source,cases,original:search(q).summary})
}
assert.deepEqual(probe('move',12).began,false)
assert.deepEqual([probe('move',13).began,probe('move',13).held,probe('move',13).cleared],[true,true,true])
assert.deepEqual([probe('turn',2).player,probe('turn',3).player,probe('turn',3).skipped,probe('turn',3).canPass],['乙','甲',2,true])
assert.deepEqual([4,5,6].map(v=>{const p=probe('order',v);return [p.stock,p.demand,p.coins]}),[[20,4,0],[0,0,40],[0,1,40]])
assert.throws(()=>probe('order',-1))
assert.equal(search('手机摇杆总误触').items[0].repo,'open-era/OpenGames')
assert.equal(search('我想两个人轮流走').items[0].repo,'boardgameio/boardgame.io')
assert.equal(search('如果货不够能交单吗').items[0].repo,'e308js/e308')
assert.equal(search({q:'手机摇杆总误触',literal:true}).summary.repos,0)
assert.equal(search('资源经营交单').items[0].entries.length,2)
assert.deepEqual(search({offset:6,limit:6}).items,all.items.slice(6,12))
assert.throws(()=>search({limit:-1}))
// 既有 AC 真实记录转换格式，作同仓合并测试。另造仅存内存的格式夹具，不计入任何证据。
const p=JSON.parse(read('../control-portability/records.json')).candidates[0]
const file=p.files[0],proof=p.license.evidence
const entry={repo:p.source,commit:p.version,engine:p.engine,license:p.license.code,
  licenseProof:{path:proof.path,url:proof.url,blob:proof.sha256},tags:['改版后复验'],
  lessons:[{principle:'保留按键事件次序',parameter:p.observed,risk:p.limit,path:file.path,url:file.links[0],blob:file.sha256}]}
const patch={version:1,records:[entry,entry]}
const added=createSearch(patch)
assert.equal(added.summary.repos,449)
assert.equal(added.summary.external,1)
assert.equal(added.summary.entries,493)
assert.equal(added.search({mechanism:'replay',status:'external'}).items[0].entries[0].licenseStatus,'reported')
assert.equal(added.search({status:'external',licenseStatus:'proof'}).items.length,0)
assert.equal(added.summary.fixed,434)
const shape=structuredClone(entry)
shape.repo='fixture-only/local-check'
shape.tags=['手动移动','触屏']
for(const target of [shape.licenseProof,...shape.lessons]){
  target.url=target.url.replace(entry.repo,shape.repo)
  target.blob='e'.repeat(40)
}
shape.lessons[0].principle='<b>格式检查</b>'
const synthetic={version:1,records:[shape]}
assert.equal(createSearch(synthetic).summary.repos,450)
assert.equal(search({q:'手机摇杆总误触',status:'external'},synthetic).summary.repos,1)
assert.equal(idx.summary.repos,449)
const bad=[
  v=>v.version=2,
  v=>v.records[0].commit='a'.repeat(40),
  v=>v.records[0].lessons[0].url='https://example.org/',
  v=>v.records[0].lessons[0].url=v.records[0].lessons[0].url.split('#')[0],
  v=>v.records[0].lessons[0].blob='broken',
  v=>v.records[0].lessons[0].path='other.js',
  v=>v.records[0].licenseProof.url=v.records[0].licenseProof.url.replace('/blob/','/tree/'),
  v=>v.records[0].lessons[0].risk=''
]
for(const mutate of bad){
  const temp=structuredClone(patch)
  mutate(temp)
  assert.throws(()=>createSearch(temp))
}
const html=read('index.html')
assert.equal((html.match(/<script>/g)||[]).length,1)
assert.doesNotMatch(html,/<(?:link|iframe|img)\b|<script [^>]*src=|\bfetch\s*\(|localStorage|XMLHttpRequest/i)
// 无浏览器窗口。给独立页面脚本提供最小节点替身，只验证事件、字符串与状态。
const elements={}
function element(dataset={}){
  return {dataset,value:'',innerHTML:'',textContent:'',hidden:false,checked:false,disabled:false,focus(){},scrollIntoView(){},
    setAttribute(k,v){this[k]=v},querySelector(){return this},querySelectorAll(){
      if(this===elements.tabs)return trackButtons
      this.buttons=[...this.innerHTML.matchAll(/data-value="(\d+)"/g)].map(m=>element({value:m[1]}))
      return this.buttons
    }}
}
const trackButtons=[...html.matchAll(/data-track="([a-z]+)"/g)].map(m=>element({track:m[1]}))
assert.equal(trackButtons.length,4)
for(const m of html.matchAll(/\bid="([A-Za-z]+)"/g))elements[m[1]]=element()
const document={getElementById:id=>elements[id]}
const code=html.split('<script>')[1].split('</script>')[0]
runInNewContext(code,{document,URLSearchParams,location:{search:'?q='+encodeURIComponent('换手轮流')}},{timeout:4000})
const el=elements
assert.match(el.results.innerHTML,/boardgameio\/boardgame.io/)
assert.match(el.probe.innerHTML,/甲可继续/)
el.probe.buttons[0].onclick();assert.match(el.probe.innerHTML,/自动交给乙/)
trackButtons[0].onclick();assert.match(el.probe.innerHTML,/未启动/)
el.probe.buttons[2].onclick();assert.match(el.probe.innerHTML,/乙松开后继续/)
trackButtons[2].onclick();assert.match(el.probe.innerHTML,/拒单/)
el.probe.buttons[1].onclick();assert.match(el.probe.innerHTML,/40 币/)
el.reset.onclick();assert.equal(el.position.textContent,'1 / 75')
el.next.onclick();assert.equal(el.position.textContent,'2 / 75')
el.prev.onclick()
el.licenseStatus.value='pending';el.licenseStatus.onchange();assert.equal(el.n.textContent,'2 仓 · 2 条依据')
el.status.value='fixed';el.status.onchange();assert.equal(el.empty.hidden,false)
el.reset.onclick();el.q.value='手机摇杆总误触';el.q.oninput();assert.match(el.results.innerHTML,/open-era\/OpenGames/)
el.literal.checked=true;el.literal.onchange();assert.equal(el.empty.hidden,false)
const load=async json=>{el.file.files=[{size:2048,text:async()=>JSON.stringify(json)}];await el.file.onchange()}
await load(synthetic)
assert.equal(el.n.textContent,'1 仓 · 1 条依据')
assert.match(el.results.innerHTML,/&lt;b&gt;格式检查&lt;\/b&gt;/)
await load({version:9})
assert.match(el.patchInfo.textContent,/未加载/)
assert.equal(el.n.textContent,'1 仓 · 1 条依据')
el.remove.onclick()
assert.equal(el.n.textContent,'449 仓 · 492 条依据')
const results={counts:idx.summary,fixedEntries:fixed.length,primaryHashChecked:fixed.length,byDevice:Object.fromEntries(Object.keys(devices).map(k=>[k,search({device:k}).summary.repos])),tests,patch:{sameRepoDedup:true,newRepoFixture:true,rejected:bad.length},ui:'Node 模拟 DOM 事件，没有启动浏览器或设备'}
const path=new URL('verification.json',import.meta.url)
if(process.argv.includes('--save'))writeFileSync(path,JSON.stringify(results,null,2)+'\n')
else assert.deepEqual(results,JSON.parse(read('verification.json')))
console.log('OK',idx.summary.repos,'仓',fixed.length,'固定实现条目，三组机制、组合筛选、分页、扩展与模拟 DOM 事件通过')
