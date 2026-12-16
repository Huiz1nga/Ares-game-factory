// 只对比本地当前目录和公开的 shortlist。抽样不参与证据查找、筛选或候选排序。
import {records} from '../live-catalog.mjs'
import {handlingFor} from '../handling/index.mjs'
import {facts} from '../semantics/facts.mjs'
import {byId,code} from '../../fusion/weave/catalog.mjs'
import {shortlist} from '../../fusion/weave/evidence.mjs'
import {pacingFor} from './index.mjs'
import {compareCatalogs} from './tests/compare.mjs'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const inc=(counts,k)=>{counts[k]=(counts[k]||0)+1}
const form=x=>x.archive?.field==='play'?'tag':x.archive?'sentence':'store'
const rank=id=>createHash('sha256').update('pacing-v1/'+id).digest('hex')
const add=(path)=>new URL(path,import.meta.url)
const {baseline:withoutPacing,phrases}=await compareCatalogs()
const stats={total:records.length,before:{},integrated:{},sentencesOnly:{},appendToRanked:{},
  changedPassed:0,changedRule:0,downgraded:0,appendChangedPassed:0,additionalStoreDigest:0,
  sentenceWithoutHandling:0,priorSpanOverlap:0,priorSameSpan:0,records:0,proposals:0,controls:{},source:{},review:{},
  baselineByIssue:{},eligible:0,missingToPass:0,confirmToPass:0,missingToConfirm:0,
  promotedByForm:{},promotedByIssue:{},promotedByRule:{},promotedWithoutHandling:0,
  promotedNoTempo:0,noOldHandling:0,newKey:0,notSeen:0}
const weak=[],without=[],sample=[],byIssue={}
for(const r of records){
  const old=withoutPacing.get(r.id).available[2],baseline=old[0]?.proof.decision||'missing'
  assert.ok(!old.some(x=>x.rule?.startsWith('pacing.')),'基线中不能包含 pacing')
  inc(stats.before,baseline)
  const issue=old[0]?.proof.issue||'empty'
  if(baseline!=='pass')inc(stats.baselineByIssue,issue)
  const hits=pacingFor(r).map(x=>({...x,mode:'rule',extractor:'pacing',key:code(x,2)}))
  // 基线是公开候选按原顺序重新排序，确保二次裁决本身没有导致增量。
  const before=shortlist(r,2,old)[0]
  assert.equal(before?.key,old[0]?.key)
  assert.equal(before?.proof.decision,old[0]?.proof.decision)
  inc(stats.sentencesOnly,phrases.get(r.id).available[2][0]?.proof.decision||'missing')
  const rated=shortlist(r,2,hits)
  const appended=shortlist(r,2,[...old,...hits])[0]
  inc(stats.appendToRanked,appended?.proof.decision||'missing')
  if(baseline==='pass'&&(appended?.key!==before.key||appended?.proof.decision!=='pass'))stats.appendChangedPassed++
  const candidates=byId.get(r.id).available[2]
  const next=candidates[0]?.proof.decision||'missing'
  inc(stats.integrated,next)
  if(baseline==='pass'){
    if(next!=='pass')stats.downgraded++
    if(candidates[0]?.key!==before.key)stats.changedPassed++
    if(candidates[0]?.rule!==before.rule)stats.changedRule++
  }
  if(!hits.length){
    if(baseline!=='pass')without.push({id:r.id,issue})
    continue
  }
  stats.records++
  if(!handlingFor(r).length)stats.noOldHandling++
  if(hits.some(h=>!old.some(x=>x.key===h.key)))stats.newKey++
  stats.proposals+=hits.length
  for(const hit of hits){
    inc(stats.controls,hit.key)
    inc(stats.source,form(hit))
    inc(stats.review,rated.find(y=>y.key===hit.key)?.proof.decision||'veto')
  }
  if(baseline==='pass')continue
  const v=candidates.find(y=>y.extractor==='pacing')||rated[0]||hits[0]
  const accepted=next==='pass'&&candidates[0]?.extractor==='pacing'
  const span=v.archive||v.store.evidence[0]
  const previous=handlingFor(r)
  const earlier=v.store?previous.filter(h=>h.store?.digest===v.store.digest).flatMap(h=>h.store.evidence):[]
  const overlap=earlier.some(h=>h.at<span.at+span.size&&span.at<h.at+h.size)
  const same=earlier.some(h=>h.at===span.at&&h.size===span.size)
  if(accepted){
    stats.eligible++
    if(baseline==='missing')stats.missingToPass++
    else stats.confirmToPass++
    inc(stats.promotedByForm,form(v))
    inc(stats.promotedByIssue,issue)
    inc(stats.promotedByRule,v.rule)
    if(!previous.length)stats.promotedWithoutHandling++
    if(!previous.length&&form(v)!=='tag')stats.sentenceWithoutHandling++
    if(overlap)stats.priorSpanOverlap++
    if(same)stats.priorSameSpan++
    if(!v.tempo)stats.promotedNoTempo++
    if(v.store&&facts.has(r.steamId))stats.additionalStoreDigest++
  }else if(baseline==='missing'&&next==='confirm')stats.missingToConfirm++
  weak.push({id:r.id,issue,form:form(v),before:old[0]?.key||null,key:v.key,rule:v.rule,at:span.at,size:span.size,
    after:next,accepted,priorHandling:previous.length>0,overlap,same})
}
stats.notSeen=without.length
for(const entry of without.sort((a,b)=>rank(a.id).localeCompare(rank(b.id)))){
  const {issue}=entry
  if((byIssue[issue]||0)>=(issue==='empty'?6:4))continue
  inc(byIssue,issue);sample.push(entry)
}
assert.ok(stats.eligible,'当前共享目录尚未接入 pacing')
assert.equal(stats.eligible-stats.downgraded,stats.integrated.pass-stats.before.pass)
const data={scope:'公开目录首选弱项和未命中分层样本，按来源去重。仅作核验，不参与推荐。',stats,weak,sample}
console.log(stats,'weak',weak.length,'sample',sample.length)
const dest=add('./review.json')
if(process.argv.includes('--record'))await writeFile(dest,JSON.stringify(data,null,2)+'\n')
else assert.ok(JSON.stringify(data)===JSON.stringify(JSON.parse(await readFile(dest,'utf8'))),'比对基线已变化，勿将该快照解释为当前增量')
