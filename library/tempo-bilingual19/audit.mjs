// 复核交付快照。工作台只读，变更单列，不反写本轮结果。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {collect,verify} from './build.mjs'
import {candidates,supportsScene} from './index.mjs'
import {describe} from './contract.mjs'
import {checkAll} from './replay.mjs'
const here=n=>new URL('./'+n,import.meta.url)
const tally=(rows,f)=>rows.reduce((o,d)=>{const k=f(d);o[k]=(o[k]||0)+1;return o},{})
function menu(record,c){
  const [a,,touch]=byId.get(record.id).available
  const own=a.find(x=>supportsScene(c,x))
  const same=touch.find(x=>x.key===c.feel+'.'+c.tempo)
  return {prior:touch.some(x=>x.proof?.decision==='pass')?'supported':touch.length?'weak':'empty',
    same:same?.proof?.decision||'absent',scene:!own?'absent':own===a[0]?'first':'option',first:a[0]?.key||null}
}
export function report(){
  const build=collect()
  verify(build)
  const current=new Map(build.cases.map(row=>[row.record.id,row]))
  const details=[],rules=new Set()
  for(const record of records){
    const row=current.get(record.id)
    const list=candidates(record)
    assert.equal(list.length,row?1:0)
    if(!row)continue
    const c=list[0],{source,hit,rule,parallel,fragment,fold}=row
    const spec=describe(hit.type)
    const app=record.steamId,locale=source.locale,digest=source.digest
    assert.equal(c.source,'https://store.steampowered.com/app/'+app+'/?l='+locale)
    assert.ok(!rules.has(c.rule)&&c.rule===rule);rules.add(rule)
    assert.deepEqual(c.store,{appid:app,locale,digest,evidence:[{code:rule,at:hit.at,size:hit.size}]})
    assert.deepEqual(c.witness,{relation:hit.type,words:hit.words})
    assert.ok([c.feel,c.tempo,c.confidence].join('.')===[spec.feel,spec.tempo,spec.confidence].join('.'))
    details.push({title:record.title,id:record.id,app,fold,locale,nameCheck:source.nameCheck,
      source:c.source,digest,fragment,rule,...hit,parallel,key:c.feel+'.'+c.tempo,condition:spec.scene,
      level:c.confidence,reason:c.reason,limit:c.limit,menu:menu(record,c)})
  }
  details.sort((a,b)=>a.type.localeCompare(b.type)||a.app-b.app)
  const trials=checkAll()
  const summary={prior:tally(details,d=>d.menu.prior),same:tally(details,d=>d.menu.same),
    compatible:tally(details,d=>d.menu.scene),compatibleStrong:tally(details.filter(d=>d.level==='strong'),d=>d.menu.scene),
    weakAndCompatible:details.filter(d=>d.menu.prior!=='supported'&&d.menu.scene!=='absent').length}
  assert.equal(details.length,build.stats.products)
  return {stats:build.stats,summary,details,near:build.near,trials:trials.length,example:trials[4]}
}
const prior={supported:'有依据',weak:'待确认',empty:'空白'}
const same={pass:'有依据',confirm:'待确认',absent:'无同键'}
const scene={first:'首项',option:'备选',absent:'未列'}
function markdown({details,near}){
  const rows=['# 第三项 · 双语操作复核表','',
    '同产品最多一行。直证仅指原句给出具体时机或惯性，作者仍须决定是否采用本地方案。近似必须追问。星号为本轮冻结后的复读组。位置按该语言原摘要、一个 LF 与描述合并后的 UTF-16 零起点计算。链接指向作品原商店页。','',
    '“原 C / 同键 / 本地玩法”依次表示旧菜单任意手感、同一手感与节奏、实测玩法在同一作品 A 栏的位置。它们不会更改候选资格。不同参考组合另看当前实际玩法。短词逐个按原样定位，完整指纹、备查语言及边界见 [coverage.json](coverage.json)。','',
    '|作品及应用号|语种与位置|原词|关系与核对层级|手感和节奏|仅验证于|原 C / 同键 / 本地玩法|',
    '|---|---|---|---|---|---|---|']
  for(const d of details)rows.push('|['+d.title.replaceAll('|','／').replaceAll('[','【').replaceAll(']','】')+']('+d.source+') '+d.app+(d.fold==='review'?' ★':'')+
    '|'+d.locale+' '+d.at+' + '+d.size+'|'+d.words.join(' · ')+'|'+d.type+' '+(d.level==='strong'?'直证':'近似')+'|'+d.key+'|'+d.condition+'|'+prior[d.menu.prior]+' / '+same[d.menu.same]+' / '+scene[d.menu.scene]+'|')
  rows.push('','## 次组中相近但未提取的材料','',
    '按目录顺序取前 18 个有相关词而没有候选的作品。只供定位复读，不是负样本真值。具体分歧见 [RESULT.md](RESULT.md)。','',
    '|顺序|原出处|线索|位置|','|---:|---|---|---:|')
  near.forEach((d,i)=>rows.push('|'+(i+1)+'|['+d.app+'](https://store.steampowered.com/app/'+d.app+'/?l='+d.locale+')|'+d.word+'|'+d.at+' + '+d.size+'|'))
  return rows.join('\n')+'\n'
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const data=report()
  if(process.argv.includes('--write')){
    writeFileSync(here('coverage.json'),JSON.stringify(data,null,2)+'\n',{flag:'wx'})
    writeFileSync(here('CANDIDATES.md'),markdown(data),{flag:'wx'})
  }
  const baseline=JSON.parse(readFileSync(here('coverage.json'),'utf8'))
  const payload=p=>({...p,summary:null,details:p.details.map(d=>({...d,menu:null}))})
  assert.deepEqual(payload(data),payload(baseline))
  assert.equal(readFileSync(here('CANDIDATES.md'),'utf8').replaceAll('\r\n','\n'),markdown(baseline))
  const drift=data.details.filter((d,i)=>JSON.stringify(d.menu)!==JSON.stringify(baseline.details[i].menu)).length
  console.log({products:data.stats.products,summary:data.summary,trials:data.trials,near:data.near.length,menuDrift:drift})
}
