// Offline comparison. Only public edited summaries are admissible to inferMechanisms.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {byId,available,offer,plan,compact,readRecipe} from '../../studio/forge/all.mjs'
import {inferMechanisms as infer} from './index.mjs'
import {sha,select} from './cohort.mjs'
import {reference} from './labels.mjs'
import {controls} from './fixtures.mjs'
import {probes} from './followup.mjs'
import {edges} from './edges.mjs'
const at=p=>new URL(p,import.meta.url)
const count=(list,fn)=>list.reduce((d,x)=>{const k=fn(x);d[k]=(d[k]||0)+1;return d},{})
const fields=['action','condition','change']
const prose=records.filter(r=>typeof r.summary==='string'&&r.summary.trim())
const labels=select(records)
const lock=new Map()
for(const {family,sample} of labels){
  const y=reference[family]
  assert.equal(sha(sample.map(x=>x.sha).join('\n')),y.sha,'Prose changed, review the affected stratum')
  assert.equal(new Set([...y.P,...y.Q]).size,y.P.length+y.Q.length)
  for(const [idx,r] of sample.entries()){
    const n=idx+1
    lock.set(r.sha+'/'+family,{n,expected:y.P.includes(n)?'P':y.Q.includes(n)?'Q':'X'})
  }
}
function natural(inference){
  const cells=[]
  for(const r of prose){
    const result=inference(r.summary)
    for(const k of Object.keys(reference)){
      const digest=sha(r.summary)
      const gold=lock.get(digest+'/'+k)
      const selected=result.candidates.find(x=>x.mechanism===k)
      const q=result.questions.find(x=>x.mechanism===k)
      if(!gold&&!selected&&!q)continue
      cells.push({family:k,digest,slot:gold?.n??null,wanted:gold?.expected??'-',got:selected?'P':q?'Q':'X'})
    }
  }
  const strata=Object.keys(reference).map(family=>{
    const checked=cells.filter(c=>c.family===family&&c.slot)
    return {family,n:checked.length,results:count(checked,c=>c.wanted+c.got),
      disagreements:checked.filter(c=>c.got!==c.wanted).map(c=>[c.slot,c.wanted,c.got])}
  })
  const verified=cells.filter(c=>c.slot)
  const other=cells.filter(c=>!c.slot)
  return {slots:verified.length,summaries:new Set(verified.map(c=>c.digest)).size,results:count(verified,c=>c.wanted+c.got),strata,
    outside:count(other,c=>c.got),outsideCandidates:other.filter(c=>c.got==='P')}
}
function synthetic(inference){
  const list=controls()
  for(const [name,data] of [['extended',probes],['edge',edges]])
    data.forEach(([family,yes,text],i)=>list.push({family,text,key:name+'-'+(i+1),kind:name+(yes?'Positive':'Negative')}))
  const output={}
  for(const c of list){
    const out=inference(c.text)
    const positive=c.kind==='candidate'||c.kind.endsWith('Positive')
    const hit=out.candidates.some(x=>x.mechanism===c.family)
    const ask=out.questions.some(x=>x.mechanism===c.family)
    const correct=positive?hit&&out.candidates.length===1:out.candidates.length===0&&(c.kind!=='question'||ask)
    const z=output[c.kind]??={total:0,misses:[],questionOnly:0}
    z.total++
    if(!correct)z.misses.push(c.key)
    if(out.questions.length&&!out.candidates.length)z.questionOnly++
  }
  return output
}
// Probe explicit author selection only. The inference output is never passed to plan().
function tryChoice(r,family){
  if(!available.includes(family))return 'notInRuntime'
  const key='~'+family+'.switch'
  const row=byId.get(r.id),x=offer(row,0,key)
  if(!x||x.mode!=='custom')return 'unavailable'
  const ids=[r.id]
  for(const i of [1,2]){
    const stable=records.find(t=>!ids.includes(t.id)&&offer(byId.get(t.id),i)?.proof?.decision==='pass')
    ids.push(stable.id)
  }
  const p=plan(ids,{picks:[key,null,null]})
  assert.equal(p.status,'ready')
  assert.equal(p.coverage,'custom')
  assert.equal(p.selections[0].rule,'author-design')
  assert.equal(p.config.engine,family)
  assert.equal(p.config.pattern,'switch')
  assert.deepEqual(p.config,readRecipe(compact(p)).config)
  return 'customRoundTrip'
}
const findings=[],waiting=[]
const initial=sha(JSON.stringify([...byId.values()].map(r=>r.available[0].map(o=>[o.key,o.proof.decision]))))
const old=[]
for(const r of records){
  const row=byId.get(r.id)
  assert.ok(row)
  const list=row.available[0]
  old.push(list)
  if(!r.summary?.trim())continue
  const result=infer(r.summary)
  assert.equal(result.auto,false)
  for(const q of result.questions)waiting.push({digest:sha(r.summary),mechanism:q.mechanism,reason:q.reason,hint:q.hint})
  for(const c of result.candidates){
    const same=list.filter(o=>o.engine===c.mechanism)
    const state=same.length?same.some(o=>o.proof.decision==='pass')?'pass':'confirm':'absent'
    const {proof}=c
    assert.equal(c.decision,'confirm')
    assert.equal(c.auto,false)
    const fragments={}
    for(const field of fields){
      const {at,size}=proof[field]
      assert.ok(at>=0&&size>0&&at+size<=r.summary.length)
      fragments[field]=r.summary.slice(at,at+size)
    }
    findings.push({ref:sha(r.id).slice(0,12),title:r.title,digest:sha(r.summary),source:'live-catalog.summary',origin:r.origin,
      mechanism:c.mechanism,variant:c.variant,...(c.link?{link:c.link,crossScene:c.explicitSceneChange}:{}),
      ...(c.variant==='terrain'?{island:c.explicitIsland}:{}),proof,fragments,prior:list[0]?.key??null,priorDecision:list[0]?.proof.decision??null,
      priorFamily:state,priorVariants:same.map(x=>x.key),authorProbe:tryChoice(r,c.mechanism)})
  }
}
assert.equal(initial,sha(JSON.stringify([...byId.values()].map(r=>r.available[0].map(o=>[o.key,o.proof.decision])))))
const catalogue={
  total:records.length,withProse:prose.length,withoutProse:records.length-prose.length,
  proseByOrigin:count(prose,r=>r.origin),
  englishOnly:prose.filter(r=>/[a-z]/i.test(r.summary)&&!/[\u3400-\u9fff]/.test(r.summary)).length,
  candidates:findings.length,titlesWithCandidate:new Set(findings.map(f=>f.digest)).size,
  sourceTitlesWithQuestion:new Set(waiting.map(q=>q.digest)).size,questions:waiting.length,
  firstMissing:findings.filter(f=>!f.prior).length,alreadyFirst:findings.filter(x=>x.prior?.split('.')[0]===x.mechanism).length,
  alreadyInMenu:findings.filter(x=>x.priorFamily!=='absent').length,
  variants:count(findings,x=>x.variant),crossScene:findings.filter(x=>x.crossScene).length,
  island:findings.filter(x=>x.island).length,probe:count(findings,x=>x.authorProbe),
  byFamily:Object.keys(reference).map(mechanism=>{
    const xs=findings.filter(f=>f.mechanism===mechanism)
    const qs=waiting.filter(f=>f.mechanism===mechanism)
    return {mechanism,runtime:available.includes(mechanism),
      oldMenuRows:old.filter(list=>list.some(x=>x.engine===mechanism)).length,
      oldFirstRows:old.filter(list=>list[0]?.engine===mechanism).length,
      candidates:xs.length,questions:qs.length,noSignal:prose.length-xs.length-qs.length,
      priorSameFamily:count(xs,x=>x.priorFamily),missingFirst:xs.filter(x=>!x.prior).length}
  })
}
const report={sourceDigest:sha(prose.map(r=>sha(r.summary)).sort().join('\n')),moduleDigest:sha(readFileSync(at('index.mjs'),'utf8')),
  baseline:initial,catalogue,review:natural(infer),synthetic:synthetic(infer)}
const details={findings,waiting}
if(process.argv.includes('--history')){
  const history={}
  for(const name of ['v1','v2','v3','v4']){
    const f=at('../../.local/predicate-links/'+name+'.mjs')
    if(!existsSync(f))continue
    const {inferMechanisms:v}=await import(f)
    const out=natural(v)
    history[name]={hash:sha(readFileSync(f,'utf8')),results:out.results,synthetic:synthetic(v)}
  }
  console.log(JSON.stringify(history,null,2))
}else if(process.argv.includes('--check')){
  assert.deepEqual(report,JSON.parse(readFileSync(at('RESULT.json'),'utf8')))
  assert.deepEqual(details,JSON.parse(readFileSync(at('FINDINGS.json'),'utf8')))
  console.log('Recomputed all public summaries, calibration cohorts, author-choice probes and controls.')
  console.log(JSON.stringify(catalogue))
}else console.log(JSON.stringify(process.argv.includes('--details')?details:report,null,2))
