// Verify the complete public inventory against local cached publisher texts.
// Default is read-only. Only --write generates outputs inside this directory.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {catalog,sha} from '../route-bilingual19/catalog.mjs'
import {candidates as business21} from '../consequence21/index.mjs'
import {candidates as reserve19} from '../reserve-turn19/index.mjs'
import {candidates as move19} from '../route-bilingual19/index.mjs'
import {candidates as compare19} from '../evidence-turn19/index.mjs'
import {candidates as consequences20} from '../consequence20/index.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {decide,extract} from './extract.mjs'
import {relations,keyOf,menuKey} from './relations.mjs'
import {compare,publish} from './compare.mjs'

const file=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(file(name),'utf8').replaceAll('\r\n','\n')
const write=process.argv.length===3&&process.argv[2]==='--write'
if(process.argv.length>2&&!write)throw Error('Expected no arguments or --write')
const frozen=read('baseline.json'),digest=sha(frozen)
assert.equal(digest,'ff9b10820cc0908c49873e3ca4e7a0e9e50078d66dc60899ffc3a9bf7d19a4e3')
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
  ['隐藏路径不等于走远路耗资源','english',/\bhidden paths\b/iu],
  ['曲库不等于按轨道击拍','english',/\bmusic tracks\b/iu],
  ['明确取消跑步限制','schinese',/解放奔跑体力限制/u],
  ['未来功能不能当成现有负重效果','schinese',/负重和耐力系统即将上线/u],
  ['藏身处指经营基地','schinese',/升级你的藏身处/u],
  ['步数是结算统计，并不要求按时机跳','schinese',/抓取次数和跳跃次数/u],
  ['奔跑与躲藏仅并列，未知是否可避开视线','english',/\brun, hide, explore, and survive\b/iu],
  ['衣柜藏身被否定','english',/\bno hiding in lockers\b/iu],
  ['耗氧氛围没说会丢失携带物','schinese',/氧气罐随时耗尽/u],
  ['路线是角色发展，不是有风险差异的岔路','schinese',/自己的发展路线/u],
  ['视听节奏不表示玩家分轨按键','schinese',/情不自禁地跟随旋律的节拍/u],
  ['列出攻击阶段，不等于有权选择何时闪避','schinese',/闪避、暴击、反击和状态结算/u]
].map(([note,locale,re])=>({note,locale,re,hits:0}))
const pre=[],slices=[],published=[],held=[],examples=[],skipped=[]
let raw=0,bilingual=0,repeat=0
const heads={analogy:'联想',dossier:'档案',part:'局部',core:'主要',empty:'空缺',none:'待确认'}
for(const {r,stamp,docs} of rows){
  const prior=base.get(stamp)
  assert.ok(prior,'Public product binding changed. Review baseline explicitly.')
  const [head,other,keys]=prior
  const older=[...reserve19(r),...compare19(r),...move19(r),...consequences20(r),...business21(r)]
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
    const entry={stamp,appid:r.steamId,key,type,head,menu:publish(change)&&menuKey(key),priorPartOrCore:!!other,baselineKeys:keys,
      change,locale,field,digest:doc.digest,bridge:doc.bridge,at,size}
    if(type==='sprint'){
      // The controlling actor can be specified before the cost sentence.
      const previous=doc.text.slice(Math.max(doc.split+1,at-350),at)
      const match=[...previous.matchAll(/(?:操控|控制|操纵|操作)([\u4e00-\u9fff]{1,4}?)(?:移动|奔跑|冲刺|前进)/gu)].find(x=>words.includes(x[1]))
      if(match)entry.controller={at:at-previous.length+match.index,size:match[0].length}
      if(words.length===5&&!['你','玩家','角色','人物'].includes(words[2]))assert.ok(match)
    }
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
    examples.push('|'+[stamp,label,change,entry.menu?'候选':'仅复核',key,words.join(' · '),evidence,cue+' → '+effect,cost].join('|')+'|')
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
  menu:describe(published.filter(x=>x.menu)),
  newEngine:describe(published.filter(x=>x.change==='该作品新引擎')),
  skipped,controls:controls.map(({re,...c})=>c),links:pre
}
const files={
  'spans.mjs':'// Generated by build.mjs --write from bound bilingual evidence.\nexport const spans=new Map([\n'+
    slices.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n])\n',
  'coverage.json':JSON.stringify(coverage,null,2)+'\n',
  'CANDIDATES.md':[
    '# 第 22 轮 · 匿名操作对照','',
    '从 '+coverage.verifiedRecords+' 份至少一语验名的公开档案中，得到 '+coverage.added.records+' 款共 '+published.length+' 条新关系，其中 '+coverage.menu.links+' 条由默认入口提交给宿主判定，另外两条缺氧返航仅用于复核。相同印记代表同一条档案。原先分档仅用于比较。','',
    '摘为商店短介绍，详为完整说明。偏移按短介绍、一个换行、完整说明连续计算 UTF-16。原词保留顺序，箭头右侧只描述短局。完整摘要、档案绑定与反例位置在 [coverage.json](coverage.json)。','',
    '|印记|原 A|相对原菜单|入口|玩法|原词|位置|动作 → 改编|代价|',
    '|---|---|---|---|---|---|---|---|---|',...examples,'',
    '## 关系成立但未导出','',
    '|印记|操作|位置|原因|','|---|---|---|---|',...held,''
  ].join('\n')
}
for(const [name,body] of Object.entries(files)){
  if(write)writeFileSync(file(name),body)
  else assert.equal(sha(read(name)),sha(body),name+' does not match the verified source')
}
const {candidates,reviewCandidates}=await import('./index.mjs')
const actual=list=>rows.flatMap(({r,stamp})=>list(r).map(v=>[stamp,v.engine+'.'+v.pattern,v.store.digest,v.store.evidence[0].at]))
const key=x=>[x.stamp,x.key,x.digest,x.at]
assert.deepEqual(actual(reviewCandidates),published.map(key))
assert.deepEqual(actual(candidates),published.filter(x=>x.menu).map(key))
console.log(write?'Rebuilt':'Verified',JSON.stringify({raw,bilingual,repeat,proposed:coverage.proposed.links,
  change:coverage.change,review:coverage.added.links,menu:coverage.menu,newEngineWithoutPartOrCore:coverage.newEngine.withoutPartOrCore,
  controls:controls.map(x=>x.hits)}))
