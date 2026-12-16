import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {catalog,sha} from './catalog.mjs'
import {extract} from './extract.mjs'
import {mappings} from './mapping.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {linkedActions} from '../decision-links18/index.mjs'
import {pairedChoices} from '../decision-pairs17/index.mjs'
import {groundedChoices} from '../choice-actions16/index.mjs'

const args=process.argv.slice(2),write=args.length===1&&args[0]==='--write'
assert.ok(write||!args.length,'Only --write is accepted. No flags = check.')
const {rows,stats}=catalog()
assert.ok(rows.length>0,'No verified schinese snapshots')
const counts=Object.fromEntries(Object.keys(mappings).map(k=>[k,0]))
for(const [key,cue,effect,limit] of Object.values(mappings)){
  const [engine,pattern,extra]=key.split('.')
  assert.ok(Object.hasOwn(games,engine)&&Object.hasOwn(games[engine].variants,pattern)&&!extra,key)
  assert.ok(cue&&effect&&limit,key)
}
const data=[],ids=new Set(),stamps=new Set(),byVariant={}
const coverage={catalog:stats,verified:rows.length,verifiedAppids:new Set(rows.map(x=>x.r.steamId)).size,
  bindingsSha256:sha(JSON.stringify(rows.map(x=>[x.stamp,x.digest,x.bridge]))),
  records:0,appids:0,suggestions:0,byRule:counts,byVariant,summary:0,description:0,
  recordsByChineseName:0,recordsByEnglishBridge:0,englishBridges:[],overlapWith16to18:{sameRecord:0,sameVariant:0}}
// These broad windows are exclusion examples for spot checks only. They never feed extract().
const probes=[
  ['efficiencyOnly','idle.sweep',/(?:升级|改良|扩建)(?:会|可以|能|将|后|建筑|设施|生产线|，){0,4}(?:提高|提升|增加)(?:其|生产|收集|采集|加工|开采)?(?:效率|速度|产量)/u],
  ['routeBesideManagement','traverse.pulse',/(?:规划|安排|选择)(?:行进|旅行|前进)?(?:路线|路径)[,，、和并 ]+(?:合理|谨慎)?管理[^。；！？\n]{1,10}(?:资源|体力|补给|燃料)/u],
  ['collectionAlone','expedition.sweep',/(?:搜集|采集|收集)(?:各种|多种|丰富的|不同的)?(?:物资|资源|材料)/u],
  ['deckAlone','deck.pulse',/(?:收集|构筑|组建)(?:各种|独特的|自己的|你的|专属的)?(?:卡牌|卡组|牌组)/u]
]
const exclusions={}
const table=[
  '# 资源取舍候选复核',
  '',
  '按公开目录顺序列出每个建议。链接指向商店商品页，页面可能更新。位置为缓存中文摘要、一个换行、中文描述拼接后的 UTF-16 起点加长度，从 0 计。完整哈希和绑定见同目录 spans.mjs。',
  '',
  '规则列省略 zh.reserve. 前缀。末列仅对照 choice-actions16、decision-pairs17、decision-links18 三个中文提取器，与最终可用性和排位无关。',
  '',
  '| 作品 | 规则 | 对应短局 | 原文证据词 | 位置 | 与前三层比较 |',
  '|---|---|---|---|---|---|'
]
for(const {r,mode,digest,bridge,stamp,text,boundary} of rows){
  assert.ok(!stamps.has(stamp),'Duplicate record binding')
  stamps.add(stamp)
  const found=extract(text)
  for(const [probe,variant,pattern] of probes){
    if(exclusions[probe]||found.some(x=>mappings[x.type][0]===variant))continue
    const m=pattern.exec(text)
    if(m)exclusions[probe]={variant,appid:r.steamId,stamp,digest,at:m.index,size:m[0].length}
  }
  if(!found.length)continue
  const old=[...linkedActions(r),...pairedChoices(r),...groundedChoices(r)].filter(x=>x.engine)
  if(old.length)coverage.overlapWith16to18.sameRecord++
  const seen=new Set(),rules=new Set()
  mode==='schinese'?coverage.recordsByChineseName++:coverage.recordsByEnglishBridge++
  if(mode==='english')coverage.englishBridges.push({appid:r.steamId,digest:bridge})
  for(const {type,words,at,size} of found){
    const [key]=mappings[type],span=text.slice(at,at+size)
    assert.ok(!rules.has(type)&&!seen.has(key))
    seen.add(key);rules.add(type)
    assert.ok(Number.isSafeInteger(at)&&at>=0&&Number.isSafeInteger(size)&&size>0&&span.length===size)
    assert.ok(at>boundary||at+size<=boundary)
    let index=0
    assert.ok(words.length>=3&&words.length===new Set(words).size)
    for(const word of words){
      const pos=span.indexOf(word,index)
      assert.ok(word&&pos>=index,`Invalid witness at ${at}, ${type}`)
      index=pos+word.length
    }
    counts[type]++;byVariant[key]=(byVariant[key]||0)+1
    at<boundary?coverage.summary++:coverage.description++
    coverage.suggestions++
    const same=old.some(x=>x.engine+'.'+x.pattern===key)
    if(same)coverage.overlapWith16to18.sameVariant++
    const title=r.title.replaceAll('|','\\|').replace(/[\[\]\r\n]/g,' ')
    const source='https://store.steampowered.com/app/'+r.steamId+'/?l=schinese'
    const basis=mode==='schinese'?'中名':'同号英名'
    const where=(at<boundary?'摘要':'描述')+' '+at+'+'+size
    table.push(`| [${title}](${source}) | ${type} | ${key} | ${words.join(' / ')} | ${where} · ${basis} | ${same?'相同玩法':old.length?'已有其他玩法':'未见该作品候选'} |`)
  }
  ids.add(r.steamId)
  data.push([stamp,[r.steamId,digest,found]])
}
coverage.records=data.length;coverage.appids=ids.size
table.push('',`合计 ${coverage.records} 条档案，${coverage.appids} 个商品，${coverage.suggestions} 条建议。仅供内部复核。`,'')
const source='// Generated from verified schinese snapshots by build.mjs. No source prose.\n'+
  'export const spans=new Map([\n'+data.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n])\n'
const output={'spans.mjs':source,'exclusions.json':JSON.stringify(exclusions,null,2)+'\n','CANDIDATES.md':table.join('\n'),'coverage.json':JSON.stringify(coverage,null,2)+'\n'}
for(const [file,body] of Object.entries(output)){
  const path=new URL(file,import.meta.url)
  if(write)writeFileSync(path,body)
  else assert.equal(sha(readFileSync(path,'utf8').replaceAll('\r\n','\n')),sha(body),file+' differs, review inputs before regenerating')
}
console.log(write?'Generated':'Verified',JSON.stringify(coverage))
