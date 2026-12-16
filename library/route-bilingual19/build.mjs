// Run without flags to verify. --write is the only operation that writes files.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {games} from '../../fusion/weave/components.mjs'
import {linkedActions} from '../decision-links18/index.mjs'
import {pairedChoices} from '../decision-pairs17/index.mjs'
import {groundedChoices} from '../choice-actions16/index.mjs'
import {catalog,sha} from './catalog.mjs'
import {decide} from './extract.mjs'
import {relations} from './relations.mjs'

const args=process.argv.slice(2)
const write=args.length===1&&args[0]==='--write'
assert.ok(!args.length||write,'Run with no flag or --write')
const {rows,stats}=catalog()
assert.ok(stats.english.verified&&stats.schinese.verified,'Missing verified offline inputs')
const byType=Object.fromEntries(Object.keys(relations).map(type=>[type,0]))
const report={
  inputs:stats,verifiedProducts:rows.length,
  checkedInputSha256:sha(JSON.stringify(rows.map(({stamp,docs})=>[stamp,docs.map(({locale,digest,bridge})=>[locale,digest,bridge])]))),
  records:0,appids:0,suggestions:0,
  rawWithinLanguages:{english:0,schinese:0},sameEngineInBoth:0,otherSingleSourceAlternatives:0,
  vetoedEngines:0,retained:{english:0,schinese:0},fields:{summary:0,description:0},bridges:[],
  prior16to18:{sameRecord:0,sameEnginePattern:0},byVariant:{},byType
}
const anchors=[],bound=new Set(),ids=new Set(),controls={}
const table=[
  '# 操作关系候选',
  '',
  '每行是一个可复核建议。点作品名可看商店页，当前线上文案可能与快照不同。偏移从 0 开始，按摘要、LF、描述的 UTF-16 单元记录。完整哈希见 spans.mjs。双语列表示同一引擎在两边均有独立候选，最终只有左列一份证据。',
  '',
  '| 来源 | 证据位置 | 规则 | 原文动作词 | 现有玩法 | 双语 | 留下的关系 |',
  '|---|---|---|---|---|---|---|'
]
// First qualifying real counterexample in each window, solely for review.
// Never select positive candidates or tune the catalogue using these windows.
const probes=[
  ['turns','duel','schinese',/回合制.{0,12}。[^。]{0,15}对手的攻击[^。]{0,10}反击/u],
  ['skill','duel','english',/\b(?:evasion|skills?)[, ]{1,4}dodge counter\b/iu],
  ['room','circuit','schinese',/旋转房间|转动命运的齿轮/u],
  ['trade','traverse','english',/\b(?:trade|trading) routes? and supply\b/iu],
  ['inventory','tactics','english',/grid[- ]based inventory/iu],
  ['device','logic','english',/\bpull (?:the |a )?lever to (?:summon|recruit)\b/iu]
]
const engineOf=type=>relations[type][0].split('.')[0]
for(const [key,cue,effect,limit] of Object.values(relations)){
  const [engine,pattern,extra]=key.split('.')
  assert.ok(Object.hasOwn(games,engine)&&Object.hasOwn(games[engine].variants,pattern)&&!extra,key)
  assert.ok(cue&&effect&&limit)
}
for(const {r,docs,stamp} of rows){
  assert.ok(!bound.has(stamp),'Record binding collision')
  bound.add(stamp)
  const {raw,selected}=decide(docs)
  const engines=new Set(selected.map(x=>engineOf(x.type)))
  assert.equal(engines.size,selected.length)
  for(const h of raw)report.rawWithinLanguages[h.locale]++
  for(const engine of new Set(raw.map(x=>engineOf(x.type)))){
    const matches=raw.filter(x=>engineOf(x.type)===engine)
    if(!engines.has(engine)){report.vetoedEngines++;continue}
    const languages=new Set(matches.map(x=>x.locale)).size
    if(languages===2)report.sameEngineInBoth++
    report.otherSingleSourceAlternatives+=matches.length-languages
  }
  for(const [id,engine,locale,rx] of probes){
    if(controls[id]||engines.has(engine))continue
    const source=docs.find(x=>x.locale===locale)
    const m=source?.text.match(rx)
    if(m)controls[id]={engine,locale,appid:r.steamId,stamp,digest:source.digest,at:m.index,size:m[0].length}
  }
  if(!selected.length)continue
  const old=[...linkedActions(r),...pairedChoices(r),...groundedChoices(r)].filter(x=>x.engine)
  if(old.length)report.prior16to18.sameRecord++
  const seen=new Set()
  for(const {type,at,size,words,digest,locale} of selected){
    const [key,cue]=relations[type]
    const source=docs.find(d=>d.locale===locale)
    assert.ok(source&&source.digest===digest)
    assert.ok(Number.isSafeInteger(at)&&at>=0&&Number.isSafeInteger(size)&&size>0)
    assert.ok(at>source.split||at+size<=source.split)
    const span=source.text.slice(at,at+size)
    assert.ok(span.length===size&&words.length>=2&&new Set(words).size===words.length)
    let pos=0
    for(const word of words){
      const index=span.indexOf(word,pos)
      assert.ok(word&&index>=pos,type+' at '+at)
      pos=index+word.length
    }
    const code=(locale==='english'?'en':'zh')+'.move19.'+type
    assert.ok(!seen.has(code))
    seen.add(code)
    byType[type]++
    report.retained[locale]++
    report.fields[at<source.split?'summary':'description']++
    report.byVariant[key]=(report.byVariant[key]||0)+1
    if(source.bridge)report.bridges.push({appid:r.steamId,englishNameDigest:source.bridge})
    if(old.some(x=>x.engine+'.'+x.pattern===key))report.prior16to18.sameEnginePattern++
    report.suggestions++
    const bilingual=raw.some(x=>engineOf(x.type)===engineOf(type)&&x.locale!==locale)
    const link='https://store.steampowered.com/app/'+r.steamId+'/?l='+locale
    const title=r.title.replace(/[\[\]\r\n|]/g,' ')
    table.push(`| [${title}](${link}) | ${at<source.split?'摘要':'描述'} ${at}+${size} | ${code} | ${words.join(' / ')} | ${key} | ${bilingual?'两边':'单边'} | ${cue} |`)
  }
  ids.add(r.steamId)
  anchors.push([stamp,[r.steamId,selected]])
}
report.records=anchors.length;report.appids=ids.size
table.push('',`${report.records} 条档案，${report.appids} 个商品，${report.suggestions} 个候选。主站资格和排名另行决定。`,'')
const spans='// Generated by build.mjs. Public source words and UTF-16 locations only.\n'+
  'export const spans=new Map([\n'+anchors.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n])\n'
const outputs={
  'spans.mjs':spans,'coverage.json':JSON.stringify(report,null,2)+'\n',
  'controls.json':JSON.stringify(controls,null,2)+'\n','CANDIDATES.md':table.join('\n')
}
for(const [name,text] of Object.entries(outputs)){
  const path=new URL(name,import.meta.url)
  if(write)writeFileSync(path,text)
  else assert.equal(sha(readFileSync(path,'utf8').replaceAll('\r\n','\n')),sha(text),name+' changed, inspect input before rebuilding')
}
console.log(write?'Wrote':'Verified',JSON.stringify(report),'counterexamples',Object.keys(controls))
