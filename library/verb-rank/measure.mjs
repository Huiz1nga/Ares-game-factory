import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {dev,cases,hash,write,read,text} from './frame.mjs'
import {operationSuggestions} from '../verb-index/index.mjs'
import {rankActions} from './index.mjs'

function execute(r){
 const before=operationSuggestions(r.sentence).map(x=>x.code)
 const now=rankActions(r.sentence)
 return {...r,before,now}
}
const review=cases.map(execute)
const digest={registered:hash('registered.json'),ranker:hash('index.mjs'),measurement:hash('measure.mjs'),
    output:createHash('sha256').update(JSON.stringify(review)).digest('hex')}
if(process.argv.includes('--lock'))write('model.json',JSON.stringify({...digest,time:new Date().toISOString()},null,2))
const {time,...freeze}=read('model.json')
assert.ok(time>read('registered.json').time)
assert.deepEqual(digest,freeze,'公开对照或产物已变化，保留原始结果')
const current=r=>r.now.map(c=>c.code)
const correct=(r,choices)=>r.ok.length?r.ok.includes(choices[0]):!choices.length
const info=(rows,fn)=>{
 const a=rows.map(r=>[r,fn(r)])
 const count=f=>a.filter(([r,p])=>f(r,p)).length
 return {n:rows.length,pos:count(r=>r.ok.length),empty:count(r=>!r.ok.length),
   topPositive:count((r,p)=>r.ok.includes(p[0])),anyPositive:count((r,p)=>p.some(k=>r.ok.includes(k))),
   missed:count((r,p)=>r.ok.length&&!p.length),wrongTop:count((r,p)=>r.ok.length&&p.length&&!r.ok.includes(p[0])),
   falseOnEmpty:count((r,p)=>!r.ok.length&&p.length),
   onTargetTopOrEmpty:count(correct),
   fullSet:count((r,p)=>p.length===r.ok.length&&p.every(c=>r.ok.includes(c))),
   options:a.reduce((s,[r,p])=>s+p.length,0),
   wrongOptions:a.reduce((s,[r,p])=>s+p.filter(k=>!r.ok.includes(k)).length,0)}
}
function compare(rows){
 const improved=[],regressed=[],strong=[],unsafe=[],bothWrong=[],partialError=[]
 for(const r of rows){
   const before=correct(r,r.before),next=current(r),after=correct(r,next)
   if(!before&&after)improved.push(r.n)
   if(before&&!after)regressed.push(r.n)
   if(!before&&!after)bothWrong.push(r.n)
   if(r.now.some(x=>x.strong)){
      strong.push(r.n)
      if(!after||!r.allow)unsafe.push(r.n)
   }
   if(after&&next.some(v=>!r.ok.includes(v)))partialError.push(r.n)
 }
 return {old:info(rows,r=>r.before),new:info(rows,current),improved,regressed,bothWrong,partialError,strong,unsafe}
}
const groups=[...new Set(review.map(x=>x.group))]
const report={development:compare(dev.map((x,i)=>execute({...x,n:i+1}))),check:compare(review),
   groups:Object.fromEntries(groups.map(g=>[g,compare(review.filter(x=>x.group===g))])),
   strictOnly:info(review,r=>r.now.filter(x=>x.strong).map(x=>x.code))}
const lines=[['序','概念','可问代码','允许强','旧版','新版（* 强）','新版原文片段与偏移','判断'],...review.map(r=>[r.n,r.group,r.ok.join('|')||'-',r.allow?'可':'否',r.before.join('|')||'-',
 r.now.map(x=>x.code+(x.strong?'*':'')).join('|')||'-',r.now.map(x=>x.evidence.text+'@'+x.evidence.at).join('|')||'-',
 report.check.improved.includes(r.n)?'改善':report.check.regressed.includes(r.n)?'退步':report.check.bothWrong.includes(r.n)?'仍有偏差':report.check.partialError.includes(r.n)?'后项有误':'首项或留空符合'])]
for(const [name,t]of [['scores.json',JSON.stringify(report,null,2)],['decisions.tsv',lines.map(row=>row.join('\t')).join('\n')]]){
 if(process.argv.includes('--lock'))write(name,t)
 assert.equal(text(name),t)
}
for(const [k,r] of Object.entries({all:report.check,...report.groups})){
 console.log(k,r.old.onTargetTopOrEmpty,'=>',r.new.onTargetTopOrEmpty,'/',r.new.n,'improved',r.improved.length,'regressions',r.regressed.length,'strong',r.strong.length,'unsafe',r.unsafe.length)
}
console.log('Old',report.check.old,'New',report.check.new,'Strong only',report.strictOnly)
for(const r of review)if(!correct(r,current(r))||report.check.partialError.includes(r.n)||report.check.unsafe.includes(r.n))console.log(r.n,r.sentence,r.ok,current(r),r.now.some(x=>x.strong))
