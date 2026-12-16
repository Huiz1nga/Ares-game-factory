// Verify the complete public inventory against local cached publisher texts.
// Default is read-only. Only --write generates outputs inside this directory.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {catalog,sha} from '../route-bilingual19/catalog.mjs'
import {candidates as reserve19} from '../reserve-turn19/index.mjs'
import {candidates as move19} from '../route-bilingual19/index.mjs'
import {candidates as compare19} from '../evidence-turn19/index.mjs'
import {candidates as consequences20} from '../consequence20/index.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {decide,extract} from './extract.mjs'
import {relations,keyOf} from './relations.mjs'
import {compare,publish} from './compare.mjs'

const file=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(file(name),'utf8').replaceAll('\r\n','\n')
const write=process.argv.length===3&&process.argv[2]==='--write'
if(process.argv.length>2&&!write)throw Error('Expected no arguments or --write')
const frozen=read('baseline.json'),digest=sha(frozen)
assert.equal(digest,'475468e053b0142ea216d8ab02af9c95ef8825fba1110e3892413c784b65fc8d')
const {counts,items}=JSON.parse(frozen)
const base=new Map(items.map(([id,...rest])=>[id,rest]))
const weak=([head,coreOrPart])=>head==='analogy'&&!coreOrPart
const {stats,rows}=catalog()
assert.equal(stats.total,base.size)
const count=xs=>Object.fromEntries([...new Set(xs)].sort().map(k=>[k,xs.filter(x=>x===k).length]))
const unique=xs=>new Set(xs).size
const describe=rows=>({
  links:rows.length,records:unique(rows.map(r=>r.stamp)),apps:unique(rows.map(r=>r.appid)),
  head:count([...new Set(rows.map(r=>r.stamp))].map(s=>base.get(s)[0])),
  withoutPartOrCore:unique(rows.filter(r=>weak(base.get(r.stamp))).map(r=>r.stamp)),
  byVariant:count(rows.map(r=>r.key)),byType:count(rows.map(r=>r.type)),
  bySource:count(rows.map(r=>r.field)),byLocale:count(rows.map(r=>r.locale)),
  enBridge:rows.filter(x=>x.bridge).length
})
function validate(doc,x){
  const {locale,at,size,type,words}=x
  assert.equal(doc.locale,locale)
  assert.ok(x.digest===doc.digest&&/^[0-9a-f]{64}$/.test(doc.digest))
  assert.ok(Number.isSafeInteger(at)&&at>=0&&Number.isSafeInteger(size)&&size>0&&at+size<=doc.text.length)
  assert.ok(at+size<=doc.split||at>doc.split)
  assert.ok(words.length>=3)
  const span=doc.text.slice(at,at+size)
  assert.ok(!/[\r\n]/u.test(span))
  let i=0
  for(const w of words){
    const j=span.indexOf(w,i)
    assert.ok(w&&j>=i)
    i=j+w.length
  }
  assert.ok(extract(doc.text,locale).some(h=>h.type===type&&h.at===at&&h.size===size&&
    h.words.join('\n')===words.join('\n')))
  const [engine,pattern]=keyOf(type).split('.')
  assert.ok(games[engine]?.variants[pattern]&&!games[engine]?.manualOnly)
  return at<doc.split?'summary':'description'
}
const controls=[
  ['职业指令没有顾客履约含义','english',/\bgive orders to your crew\b/iu],
  ['员工只在招聘列表，没有岗位和产出','schinese',/补货上架、设定价格、雇佣员工/u],
  ['有营业时间，没有逐单逾期结果','schinese',/营业期限为/u],
  ['整理场景明确没有时间压力','schinese',/没有时间压力的空间整理/u],
  ['物品名称出现在市场，无法证明主动加工与售出','english',/\bitems can be sold on the steam community\b/iu],
  ['新闻式功能清单缺少明确加工对象','english',/\bfarm, craft, and sell your creations\b/iu],
  ['定价涉及下载内容和版本，不能当作玩家定价','schinese',/关于定价： *国区标准价格/u],
  ['没有说明合同要求交付刚制造的组件','schinese',/制造组件，建立生产链，完成合约/u],
  ['虚构经营对象和售卖游戏本身需要区分','schinese',/制作游戏，历经.{1,3}年，总计售卖/u],
  ['只证明布局效率，缺少投钱升级工序','schinese',/布局直接决定产出效率/u]
].map(([note,locale,re])=>({note,locale,re,hits:0}))
const pre=[],slices=[],published=[],held=[],examples=[],skipped=[]
let raw=0,bilingual=0,repeat=0
const heads={analogy:'联想',dossier:'档案',part:'局部',core:'主要',empty:'空缺',none:'待确认'}
for(const {r,stamp,docs} of rows){
  const prior=base.get(stamp)
  assert.ok(prior,'Public product binding changed. Review baseline explicitly.')
  const [head,other,keys]=prior
  const older=[...reserve19(r),...compare19(r),...move19(r),...consequences20(r)]
  const out=decide(docs)
  for(const c of controls){
    const doc=docs.find(d=>d.locale===c.locale)
    const m=doc&&c.re.exec(doc.text)
    if(!m)continue
    assert.ok(!out.selected.some(h=>h.locale===doc.locale&&h.at<m.index+m[0].length&&h.at+h.size>m.index))
    c.hits++
    c.example??={stamp,digest:doc.digest,at:m.index,size:m[0].length}
  }
  for(const s of out.skipped)skipped.push({stamp,...s,digest:docs.find(d=>d.locale===s.locale).digest})
  raw+=out.raw.length
  const list=[]
  for(const h of out.selected){
    const {type,at,size,locale,words}=h
    const doc=docs.find(d=>d.locale===locale),field=validate(doc,h)
    const change=compare(h,keys,older)
    const [key,cue,effect,cost]=relations[type]
    const entry={stamp,appid:r.steamId,key,type,head,priorPartOrCore:!!other,baselineKeys:keys,
      change,locale,field,digest:doc.digest,bridge:doc.bridge,at,size}
    const same=out.raw.filter(x=>keyOf(x.type)===key)
    if(same.some(x=>x.locale!==locale))bilingual++
    repeat+=same.length-unique(same.map(x=>x.locale))
    pre.push(entry)
    const label=weak(prior)?'联想且无局部或主要':heads[head]
    const evidence=(locale==='english'?'英':'中')+(field==='summary'?'摘':'详')+' '+at+'+'+size
    if(!publish(change)){
      held.push('|'+[stamp,key,evidence,change].join('|')+'|')
      continue
    }
    list.push(h)
    published.push(entry)
    examples.push('|'+[stamp,label,change,key,words.join(' · '),evidence,cue+' → '+effect,cost].join('|')+'|')
  }
  if(list.length)slices.push([stamp,[r.steamId,list]])
}
assert.deepEqual(controls.filter(c=>!c.hits).map(c=>c.note),[])
const coverage={
  note:'仅限本地开发演练。统计操作候选，不是用户数据、采纳量或新增评级。',
  baseline:{digest,head:counts,withoutPartOrCore:[...base.values()].filter(weak).length,
    verifiedWithoutPartOrCore:rows.filter(x=>weak(base.get(x.stamp))).length},
  catalog:stats,verifiedRecords:rows.length,raw,bilingual,repeat,skippedBy:count(skipped.map(h=>h.reason)),
  proposed:describe(pre),change:count(pre.map(x=>x.change)),added:describe(published),
  newEngine:describe(published.filter(x=>x.change==='该作品新引擎')),
  skipped,controls:controls.map(({re,...c})=>c),links:pre
}
const files={
  'spans.mjs':'// Generated by build.mjs --write from bound bilingual evidence.\nexport const spans=new Map([\n'+
    slices.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n])\n',
  'coverage.json':JSON.stringify(coverage,null,2)+'\n',
  'CANDIDATES.md':[
    '# 第 21 轮 · 匿名操作对照','',
    '从 '+coverage.verifiedRecords+' 份至少一语验名的公开档案中，得到 '+coverage.added.records+' 款共 '+published.length+' 条新增 A 位操作建议。相同印记代表同一条档案。原先分档仅用于比较。','',
    '摘为商店短介绍，详为完整说明。偏移按短介绍、一个换行、完整说明连续计算 UTF-16。原词保留顺序，箭头右侧只描述短局。完整摘要、档案绑定与反例位置在 [coverage.json](coverage.json)。','',
    '|印记|原 A|相对原菜单|玩法|原词|位置|动作 → 改编|代价|',
    '|---|---|---|---|---|---|---|---|',...examples,'',
    '## 关系成立但未导出','',
    '|印记|操作|位置|原因|','|---|---|---|---|',...held,''
  ].join('\n')
}
for(const [name,body] of Object.entries(files)){
  if(write)writeFileSync(file(name),body)
  else assert.equal(sha(read(name)),sha(body),name+' does not match the verified source')
}
const {candidates}=await import('./index.mjs')
const actual=rows.flatMap(({r,stamp})=>candidates(r).map(v=>[stamp,v.engine+'.'+v.pattern,v.store.digest,v.store.evidence[0].at]))
assert.deepEqual(actual,published.map(x=>[x.stamp,x.key,x.digest,x.at]))
console.log(write?'Rebuilt':'Verified',JSON.stringify({raw,bilingual,repeat,proposed:coverage.proposed.links,
  change:coverage.change,added:coverage.added,newEngineWithoutPartOrCore:coverage.newEngine.withoutPartOrCore,
  controls:controls.map(x=>x.hits)}))
