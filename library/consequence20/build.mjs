// Offline only. The capture is the public A list as observed before integration,
// independent of ongoing edits to the live picker. It can only exclude duplicates.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {catalog,sha} from '../route-bilingual19/catalog.mjs'
import {candidates as move19} from '../route-bilingual19/index.mjs'
import {candidates as reserve19} from '../reserve-turn19/index.mjs'
import {candidates as compare19} from '../evidence-turn19/index.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {relations} from './relations.mjs'
import {decide,extract} from './extract.mjs'

const path=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(path(name),'utf8').replaceAll('\r\n','\n')
const write=process.argv.length===3&&process.argv[2]==='--write'
if(process.argv.length>2&&!write)throw Error('Use no argument to verify, --write to rebuild')
const frozen=read('baseline.json')
assert.equal(sha(frozen),'fa1c17ec8fd3c9a47cb40e081ed5324222a4b0d7e10a29dd4f14e451c7b10c1f')
const {counts,items}=JSON.parse(frozen)
const prior=new Map(items.map(([stamp,...rest])=>[stamp,rest]))
const weak=([head,meaningful])=>head==='analogy'&&!meaningful
const {rows,stats}=catalog()
assert.equal(prior.size,stats.total)
const group=xs=>[...new Set(xs)].sort().map(k=>[k,xs.filter(v=>v===k).length])
const count=xs=>Object.fromEntries(group(xs))
const keyOf=({engine,pattern})=>engine+'.'+pattern
const inSource=(doc,h)=>{
  const {at,size,words,type}=h
  assert.equal(h.digest,doc.digest)
  assert.ok(at>=0&&size>0&&at+size<=doc.text.length)
  assert.ok(at+size<=doc.split||at>doc.split)
  assert.ok(words.length>=3)
  const phrase=doc.text.slice(at,at+size)
  assert.ok(!/[\r\n]/u.test(phrase))
  let from=0
  for(const term of words){
    const found=phrase.indexOf(term,from)
    assert.ok(term.length&&found>=from,'Missing original evidence')
    from=found+term.length
  }
  const [engine,pattern]=relations[type][0].split('.')
  assert.ok(games[engine]?.variants[pattern]&&!games[engine]?.manualOnly)
  assert.ok(extract(doc.text,doc.locale).some(x=>x.type===type&&x.at===at&&x.size===size&&
    x.words.join('\n')===words.join('\n')))
  return at<doc.split?'summary':'description'
}

// Real, publicly reproducible near misses. Stored values contain offsets, hashes
// and a short trigger only. Never store the full line, title list or private path.
const controls=[
  ['分支改变关卡，当前绕路仍到同一终点','schinese',/选择.{0,4}路线，.{0,10}分支.{0,6}关卡/u],
  ['场景中的隐蔽路径，缺少玩家藏身','english',/\bhidden paths\b/iu],
  ['自动收集，没有玩家返程决定','english',/\bautomatically gather loot\b/iu],
  ['平台间续档，缺少越过缺口','english',/\bjump from one platform to another\b/iu],
  ['由车流模型择路，玩家没有选路','english',/\bcars prefer the fastest route\b/iu],
  ['成长收益没有带回或丢失条件','schinese',/挖得越深，赚得越多/u],
  ['通往结局的比喻，缺少空间路线','english',/\bwhich path leads to the altar\b/iu]
].map(([why,locale,re])=>({why,locale,re,count:0}))
const report=[],skipped=[],published=[],slices=[],table=[],withheld=[]
const heads={analogy:'联想',dossier:'档案',part:'局部',none:'待确认',core:'主要',empty:'空缺'}
let raw=0,selected=0,alsoBilingual=0
for(const row of rows){
  const {r,stamp,docs}=row,priorRow=prior.get(stamp)
  assert.ok(priorRow,'Public source identity changed. Review before updating.')
  const [head,other,keys]=priorRow
  const first=weak(priorRow)?'联想且无主要或局部':heads[head]+(head==='analogy'&&other?'且有其他局部或主要':'')
  const round19=new Set([...move19(r),...reserve19(r),...compare19(r)].map(keyOf))
  const result=decide(docs)
  raw+=result.raw.length
  selected+=result.selected.length
  for(const x of result.skipped)skipped.push({stamp,...x,digest:docs.find(d=>d.locale===x.locale).digest})
  for(const c of controls){
    const doc=docs.find(d=>d.locale===c.locale)
    if(!doc)continue
    const m=c.re.exec(doc.text)
    if(!m)continue
    assert.ok(!result.selected.some(h=>h.locale===doc.locale&&h.at<m.index+m[0].length&&h.at+h.size>m.index))
    c.count++
    c.example??={stamp,appid:r.steamId,digest:doc.digest,at:m.index,size:m[0].length,words:[m[0]]}
  }
  const list=[]
  for(const h of result.selected){
    const {type,at,size,locale,digest,words}=h
    const doc=docs.find(d=>d.locale===locale)
    const field=inSource(doc,h)
    const [key,cue,action,limit]=relations[type],engine=key.split('.')[0]
    const prior19=round19.has(key),sameKey=keys.includes(key),sameEngine=keys.some(k=>k.startsWith(engine+'.'))
    const change=prior19?'第十九轮重复':sameKey?'原菜单已有同项':sameEngine?'同类新操作':'新增玩法类'
    const entry={stamp,appid:r.steamId,key,type,head,priorAnyPartOrCore:!!other,baselineKeys:keys,
      change,field,locale,at,size,digest,bridge:doc.bridge}
    report.push(entry)
    const both=result.raw.some(b=>b.locale!==locale&&relations[b.type][0]===key)
    if(both)alsoBilingual++
    const link='['+r.title.replaceAll('|','／').replaceAll('[','［').replaceAll(']','］')+']('+r.url+'?l='+locale+')'
    const locator=(locale==='english'?'英':'中')+(field==='summary'?'摘':'详')+' '+at+'+'+size
    if(prior19||sameKey){
      withheld.push('|'+[link,key,locator,change].join('|')+'|')
      continue
    }
    list.push(h)
    published.push(entry)
    table.push('|'+[link,first,change,key,words.join(' · '),locator,cue+' → '+action,limit].join('|')+'|')
  }
  if(list.length)slices.push([stamp,[r.steamId,list]])
}
const describe=rs=>({
  links:rs.length,records:new Set(rs.map(x=>x.stamp)).size,apps:new Set(rs.map(x=>x.appid)).size,
  head:count(rs.map(x=>x.head)),byVariant:count(rs.map(x=>x.key)),byLanguage:count(rs.map(x=>x.locale)),
  fields:count(rs.map(x=>x.field)),bridge:rs.filter(x=>x.bridge).length,
  missingHeadCorePart:new Set(rs.filter(x=>weak(prior.get(x.stamp))).map(x=>x.stamp)).size
})
const totalWeak=[...prior.values()].filter(weak).length
const coverage={
  note:'内部离线开发演练，只比较 A 的引擎与操作键，不写评级。新增类相对各自作品。',
  baseline:{sha256:sha(frozen),head:counts,headAnalogyWithoutAnyPartOrCore:totalWeak,
    withVerifiedText:rows.filter(x=>weak(prior.get(x.stamp))).length},
  catalog:stats,verifiedRows:rows.length,raw,selected,alsoBilingual,
  change:count(report.map(x=>x.change)),beforeExclusion:describe(report),
  added:describe(published),newEngine:describe(published.filter(x=>x.change==='新增玩法类')),
  skipped,controls:controls.map(({re,...c})=>c),links:report
}
assert.ok(controls.every(c=>c.count>0))
const files={
  'spans.mjs':'// Generated from verified extracts by build.mjs --write. No source descriptions.\nexport const spans=new Map([\n'+
    slices.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n])\n',
  'coverage.json':JSON.stringify(coverage,null,2)+'\n',
  'CANDIDATES.md':[
    '# 第 20 轮 · A 位操作候选','',
    '仅供选择，不更改默认、分工和评级。相对接入前同一作品的 A 位菜单，按 engine.pattern 去重。新增玩法类指该作品此前没有该引擎。中文优先只适用于同类关系，双语各自需独立成句。箭头右侧为短局改编。','',
    '共 '+slices.length+' 款、'+table.length+' 条。中英分别指简中、英文，摘详分别指短介绍、完整说明。偏移按 UTF-16，从短介绍、换行与完整说明拼接后的零位开始。店页可能更新，精确复验使用本机已核验版本。','',
    '|作品与原站|原先 A|增量|候选|原词|字段 偏移+长度|原操作 → 试玩|代价|',
    '|---|---|---|---|---|---|---|---|',...table,'',
    '## 重复项，未导出','',
    '|作品|已有操作|位置|原因|','|---|---|---|---|',...withheld,''
  ].join('\n')
}
for(const [name,body] of Object.entries(files)){
  if(write)writeFileSync(path(name),body)
  else assert.equal(sha(read(name)),sha(body),name+' differs from the verified sources')
}
const {candidates}=await import('./index.mjs')
const publicRows=rows.flatMap(({r})=>candidates(r).map(v=>[r.steamId,keyOf(v),v.store.digest,v.store.evidence[0].at]))
assert.deepEqual(publicRows,published.map(x=>[x.appid,x.key,x.digest,x.at]))
console.log(write?'Rebuilt':'Verified',JSON.stringify({verified:rows.length,raw,selected,alsoBilingual,change:coverage.change,added:coverage.added,controls:controls.map(c=>c.count)}))
