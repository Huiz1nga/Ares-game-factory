// 只在本地复核。未给宿主注入新证据，未改目录与选项。默认检查交付快照。
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {audit} from '../../fusion/weave/evidence.mjs'
import {assess} from '../intent-review/index.mjs'
import {calibrate} from '../context-check/index.mjs'
import {stamp} from '../actions/binding.mjs'
import {contract} from './contract.mjs'
import {collect,verify} from './build.mjs'
import {candidates,comparisonFor,witnessFor} from './index.mjs'
import {verifyTrials} from './replay.mjs'

const accepted=v=>v?.proof?.decision==='pass'
const slots=r=>byId.get(r.id).available
const gap=r=>!slots(r)[2].some(accepted)
const only=r=>gap(r)&&slots(r)[0].some(accepted)&&slots(r)[1].some(accepted)
const scene=v=>v?v.engine+'.'+v.pattern:''
const built=collect()
verify(built)
const {stats,samples}=built
const {summary:trials,cases}=verifyTrials()
const rows=samples.map(({r,rule,hit,source,fragment,also})=>{
  const [a,,z]=slots(r),c=contract(hit.type),[v]=candidates(r)
  assert.equal(rule,v.rule)
  const idx=a.findIndex(i=>candidates(r,i).length)
  const selected=idx>=0?a[idx]:null
  const words=witnessFor(r,2,v,selected)
  const official=audit(r,2,v)
  const prior=assess(r,2,v).decision
  // 诊断性复算。严格区分单层判断与真正宿主 audit 的返回值。
  const withTerms=words.length?assess({...r,play:[...r.play,...words]},2,v).decision:null
  const {decision:guard,code:guardCode}=calibrate(r,2,{...v,proof:official},z)
  // 现有审查的 ask 原样保留。仅做内部材料分流，不能改变确认状态。
  const compatible=only(r)&&idx===0&&accepted(selected)&&words.length>=3
  const askable=compatible&&prior!=='veto'&&withTerms!=='veto'&&official.decision!=='veto'&&
    (guard==='keep'||(guard==='ask'&&guardCode==='prior-confirm'))
  const review=askable&&v.confidence==='strong'&&withTerms==='pass'
  const group=!gap(r)?'已有依据':!only(r)?'另缺前项':idx<0?'无对应分支':idx>0?'仅备选':
    !askable?'隔离':review?'可送审':'仅供试选'
  return {id:r.id,stamp:stamp(r),title:r.title,rule,appid:r.steamId,url:v.source,locale:source.locale,
    digest:source.hash,nameCheck:source.nameCheck,fragment,...hit,also,
    controls:{scene:c.scene,feel:c.feel,other:c.other,tempo:c.tempo,level:v.confidence,relation:c.cue,limit:c.limit},
    before:{gap:gap(r),only:only(r),first:scene(a[0]),firstPass:accepted(a[0]),matchingIndex:idx,
      matchingPass:accepted(selected),cApproved:z.filter(accepted).length},
    prior,withTerms,guard,guardCode,official:official.decision,issue:official.issue||'',group,
    question:askable?comparisonFor(r,selected).question:null}
})
const num=fn=>rows.filter(fn).length
const counts={games:records.length,missingC:records.filter(gap).length,onlyC:records.filter(only).length,
  proposals:rows.length,inGap:num(x=>x.before.gap),onlyCProposed:num(x=>x.before.only),
  compatibleBefore:num(x=>x.before.only&&x.before.firstPass&&x.before.matchingIndex===0),
  toReview:num(x=>x.group==='可送审'),onlyCompare:num(x=>x.group==='仅供试选'),
  guardAsk:num(x=>x.guard==='ask'),hostConfirm:num(x=>x.official==='confirm'),hostAccept:num(x=>x.official==='pass'),
  newAcceptedNow:num(x=>x.before.gap&&x.official==='pass'&&x.before.matchingIndex===0&&x.guard==='keep')}
console.log({counts,trials})
if(process.argv.includes('--live')){
  console.table(rows.map(x=>({title:x.title,host:x.official,why:x.group})))
}else{
  const json=JSON.stringify({stats,counts,trials,cases,rows},null,2)+'\n'
  const esc=s=>s.replaceAll('|','\\|').replaceAll('\n',' ')
  const items=rows.map(x=>{
    const b=x.before,c=x.controls
    const cells=['['+esc(x.title)+']('+x.url+')',x.locale+' '+x.at+'+'+x.size,x.words.join(' · '),
      b.first||'空',c.scene+' '+c.feel+' / '+c.other,x.group+'（'+x.official+'）',x.question||'—',c.limit]
    return '| '+cells.join(' | ')+' |'
  })
  const md=['# 可追溯的手感材料','',
    '首次提议按当前首选玩法筛选。下表每行来自一个独立作品，点标题回到对应语种的商店说明。位置是摘要、LF 与正文拼接后的 UTF-16 零基起点加长度。双语重复不叠加，取另一语种和摘要指纹请查看 [coverage.json](./coverage.json)。','',
    '全部对照固定 steady。括号中为宿主对单个候选的实际审核结果。可送审仅表示值得提请总控复核，校准后仍要确认，不能直接认定原作采用了某一档响应。未列问题的材料不应放进当前首选。','',
    '| 作品与来源 | 语种及位置 | 原词 | 首选玩法 | 本地对照 | 处理 | 试选 | 不承诺 |',
    '|---|---|---|---|---|---|---|---|',...items,''].join('\n')
  for(const [path,body] of [['coverage.json',json],['CANDIDATES.md',md]]){
    const file=new URL('./'+path,import.meta.url)
    if(process.argv.includes('--write'))writeFileSync(file,body,{encoding:'utf8',flag:'wx'})
    assert.ok(readFileSync(file,'utf8').replaceAll('\r\n','\n')===body,
      path+' 与交付快照不同。请用 --live 检查当前缺口，不要覆盖旧数据。')
  }
  console.log('已核对完整来源定位、单项审查、原有覆盖及重放快照')
}
