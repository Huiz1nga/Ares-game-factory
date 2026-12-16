import assert from 'node:assert/strict'
import {choose,sha,getSource,read,save} from './frame.mjs'
import {frozen,many,summary,cases,matrix,count,stats,metrics} from './analyse.mjs'
import {tasks,taskSheet} from './priority.mjs'
import {checkRuntime} from './probe.mjs'
import {decisionFor} from '../../studio/forge/decision.mjs'

const {p,rows}=frozen()
const live=choose()
const drift={catalogue:live.source!==p.source,sample:live.digest!==p.digest,mechanisms:sha(live.games)!==sha(p.games)}
if(Object.values(drift).some(Boolean)){
 console.warn('公开资料或机制有变化，未重抽或覆盖原记录',drift)
 process.exitCode=2
}else{
 for(const x of rows)assert.equal(Boolean(getSource(p.sample[x.no-1].code).summary),x.tier==='A')
 const s=summary(p,rows),wide=rows.filter(many)
 const checks=await checkRuntime(p.games)
 const body=[['序','方式','判断','操作分支','候选状态','操作','代价','仍有落差']]
 function add(x,type,grade,key,proof){
  const [engine,pattern]=key.split('.')
  const {move,cost}=decisionFor({...checks.config,engine,pattern})
  body.push([x.no,type,grade,key,proof,move,cost,x.gap])
 }
 for(const x of rows){
  if(x.alt!=='-')add(x,'原列以外',x.altGrade,x.alt,'待另核')
  if(metrics.betterListed(x)){
   const opt=x.options.find(o=>o.g==='c')
   add(x,'已有次选',opt.g,opt.key,opt.proof)
  }
 }
 // Same denominator for each prefix. Do not infer that the UI actually displayed this many.
 s.many.prefix=Array.from({length:Math.max(...wide.map(x=>x.width))},(_,i)=>({
  first:i+1,available:count(wide,x=>x.width>i),recordsWithCore:count(wide,x=>x.options.slice(0,i+1).some(o=>o.g==='c'))
 }))
 s.many.byDecision=Object.fromEntries([...new Set(wide.map(x=>x.cluster))].sort().map(c=>[c,stats(wide.filter(x=>x.cluster===c))]))
 const list=tasks(rows)
 const json=v=>JSON.stringify(v,null,2)
 const out={
  'summary.json':json(s),'cases.tsv':cases(rows),'matrix.tsv':matrix(p,rows),
  'tasks.json':json(list),'TASKS.md':taskSheet(rows,list),'runtime.json':json(checks),
  'alternatives.tsv':body.map(r=>r.join('\t')).join('\n')
 }
 const action=process.argv[2]||'--check'
 assert.ok(['--save','--check'].includes(action))
 for(const [path,value] of Object.entries(out)){
  if(action==='--save')save(path,value)
  assert.equal(sha(read(path)),sha(value.trim()),'changed '+path)
 }
 console.log({verified:Object.keys(out),entries:p.size,groups:p.groups.length,sample:rows.length,
  options:s.options,boot:checks.boot.length,prefix:s.many.prefix,wide:s.many.observed})
}
