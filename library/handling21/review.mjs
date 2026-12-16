import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {audit} from '../../fusion/weave/evidence.mjs'
import {calibrate} from '../context-check/index.mjs'
import {clockRate} from '../../studio/forge/runtime.mjs'
import {build,verify} from './build.mjs'
import {candidates,witnessFor,comparisonFor} from './index.mjs'
import {spec} from './contract.mjs'
import {replay} from './replay.mjs'
import {baseline} from './baseline.mjs'

const access=r=>byId.get(r.id).available
const pass=v=>v?.proof?.decision==='pass'
const absent=r=>!access(r)[2].some(pass)
const only=r=>absent(r)&&access(r)[0].some(pass)&&access(r)[1].some(pass)
const key=x=>x.feel+'.'+(x.tempo||'standard')
// 这两个工厂只读 feel。只有壳对 tempo 用速率变换，四类状态全相等即可排除标签换名。
function fingerprint(first,v){
  const rates=[false,true].flatMap(active=>[0,120].map(award=>clockRate({engine:first.engine,tempo:v.tempo},active,award)))
  return [v.feel,...rates].join('/')
}
const data=build()
verify(data)
const rows=data.samples.map(({r,type,retain,summary,also})=>{
  const [a,b,c]=access(r),first=a[0],s=spec(type)
  const [v]=candidates(r)
  assert.equal(!!v,retain)
  const before={missingC:absent(r),onlyC:only(r),first:first?first.engine+'.'+first.pattern:null,
    firstApproved:pass(first),hasB:b.some(pass),priorC:c.map(x=>[key(x),x.proof?.decision,x.proof?.issue||''])}
  const item={id:r.id,title:r.title,type,summary,also,before,limit:s.limit}
  if(!retain)return {...item,group:'分支不支持'}
  const proof=audit(r,2,v)
  const guard=calibrate(r,2,{...v,proof},c)
  const comparison=comparisonFor(r,first||null)
  const words=witnessFor(r,2,v,first)
  const ok=!!comparison&&words.length>0
  assert.equal(!!comparison,ok)
  const previous=ok?c.filter(x=>fingerprint(first,x)===fingerprint(first,v)).map(key):[]
  const newOptions=ok?comparison.options.filter(p=>!c.some(x=>fingerprint(first,p)===fingerprint(first,x))).map(key):[]
  const group=!before.missingC?'已有手感依据':!ok?'当前分支不合':!before.firstApproved||!before.hasB?'另有前项待核':
    proof.decision==='veto'||guard.decision==='reject'?'排除':v.confidence==='partial'?'只可类比':'直接关系待确认'
  const live=ok&&before.onlyC&&before.firstApproved?baseline(first,c,v):undefined
  return {...item,group,live,rule:v.rule,level:v.confidence,proposed:key(v),firstCompatible:ok,
    previousEquivalent:previous,novelAuthorChoices:newOptions,official:proof.decision,issue:proof.issue||'',guard:guard.decision,guardCode:guard.code}
})
const count=fn=>rows.filter(fn).length
const relevant=x=>x.before.onlyC&&x.firstCompatible&&x.before.firstApproved
const impact={records:records.length,missingC:records.filter(absent).length,onlyC:records.filter(only).length,
  rawInGap:count(x=>x.before.missingC),inGap:count(x=>x.before.missingC&&x.rule),onlyGap:count(x=>x.before.onlyC&&x.rule),
  matchingFirst:count(x=>x.firstCompatible),missingAndMatchingFirst:count(relevant),
  directInMatching:count(x=>relevant(x)&&x.level==='strong'),
  sameOperation:count(x=>relevant(x)&&x.previousEquivalent.length),
  newFeelAndDirect:count(x=>relevant(x)&&x.level==='strong'&&!x.previousEquivalent.length),
  askWithUnusedControl:count(x=>relevant(x)&&x.novelAuthorChoices.length),
  confirmed:count(x=>x.official==='pass'),hostNeedsUser:count(x=>x.official==='confirm'),guardAsk:count(x=>x.guard==='ask'),
  newlyApproved:count(x=>relevant(x)&&x.official==='pass'&&x.guard==='keep')}
const {totals,examples}=replay()
console.log(impact,totals)
const select=rows.map(x=>[x.title,x.group,x.type,x.before.first,x.previousEquivalent?.join(' ')||'-',x.official||'-'])
if(process.argv.includes('--live'))console.table(select)
else{
  const json=JSON.stringify({stats:data.stats,impact,totals,examples,rows},null,2)+'\n'
  const md=['# 控制证据清单','',
    '按应用号、原作名称、语言和内容摘要核验。点击标题查看对应语言的官方商店说明。位置为摘要加 LF 加正文的 UTF-16 起点和长度，零起算。多处采用各自定位，不引用中间文案。','',
    '“直接”仅指动作与反馈可以查到。所有选择仍须作者批准。“相同”仅在现有首选分支内比较按键手感与四种时钟状态，不按名称合计增量。完整旧候选、来源与区段 SHA-256 在 [复验数据](./coverage.json)。','',
    '| 作品 | 原文定位与原词 | 能核到的关系 | 首选 | 对照与原来相同的选项 | 处理 | 限制 |',
    '|---|---|---|---|---|---|---|',
    ...rows.map(x=>{
      const {summary:s}=x
      const links=s.parts.map(p=>p.at+'+'+p.size+' '+p.words.join(' · ')).join('<br>')
      const control=x.rule?x.proposed+(x.firstCompatible?(x.previousEquivalent.length?'，相同 '+x.previousEquivalent.join(' / '):'，无同操作'):'，本局不可用'):'无'
      return '| ['+x.title.replaceAll('|','\\|')+']('+s.url+') | '+s.locale+' '+links+' | '+spec(x.type).cue+' | '+(x.before.first||'空')+' | '+control+' | '+x.group+(x.official?'（'+x.official+'）':'')+' | '+x.limit+' |'
    }), ''].join('\n')
  for(const [name,body] of [['coverage.json',json],['CANDIDATES.md',md]]){
    const file=new URL(name,import.meta.url)
    if(process.argv.includes('--write'))writeFileSync(file,body,{encoding:'utf8',flag:'wx'})
    assert.ok(readFileSync(file,'utf8').replaceAll('\r\n','\n')===body,name+' 已漂移。先看 --live，不覆盖首份快照')
  }
}
