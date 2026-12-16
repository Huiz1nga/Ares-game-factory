import {json,read,publish,digest} from './input.mjs'
import assert from 'node:assert/strict'
// Post-review annotations for the backlog. Never fed into selection or estimation.
const matrix=json('matrix.json')
assert.equal(digest(matrix),json('stamp.json').sha256)
const rows=new Map(matrix.map(r=>[r.id,r]))
const secondary=new Map(read('review.tsv').trim().split('\n').slice(1).map(l=>l.split('\t'))
 .filter(t=>t[0][0]==='S'&&['X','S'].includes(t[4])).map(t=>[t[0],t]))
const diag=new Map(read('dispatch.tsv').trim().split('\n').slice(1).map(l=>l.split('\t')).filter(t=>t[11]==='true').map(t=>[t[1],t[0]]))
const net=new Map(read('works.tsv').trim().split('\n').slice(1).map(l=>l.split('\t')).map(t=>[t[0],t[11]]))
const reviewed=new Map()
const groups={}
for(const line of read('priority.txt').trim().split('\n')){
 const [label,...tickets]=line.split(' ')
 for(const t of tickets){
   assert.ok(secondary.has(t)&&!reviewed.has(t),t)
   reviewed.set(t,label)
 }
 groups[label]=tickets
}
assert.equal(reviewed.size,secondary.size)
const cross=[['票号','判读','主要缺口','理由','原首项','四项边界','主筛入围方向','调度补充线索']]
for(const [t,[,id,,,mark,note,head,,risk]] of secondary)cross.push([t,mark,reviewed.get(t),note,head,risk,net.get(id),diag.get(id)||''])
const count=(xs,fn)=>xs.filter(fn).length
function gaps(xs){
 const warnings=['multi','realtime','physics','world']
 return {n:xs.length,any:count(xs,r=>Object.keys(r.warn).length),...Object.fromEntries(warnings.map(k=>[k,count(xs,r=>r.warn[k])])),
    multiOrRealtime:count(xs,r=>r.warn.multi||r.warn.realtime),altCore:count(xs,r=>r.altCore.length)}
}
const marks=read('review.tsv').split('\n').map(x=>x.split('\t')).filter(t=>t[0][0]==='S'&&t[4]==='S')
const stats={
  categories:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.length])),
  groups:Object.fromEntries(['pass','confirm','none'].map(o=>[o,gaps(matrix.filter(r=>(r.first?.decision||'none')===o))])),
  strongSecondary:gaps(marks.map(t=>rows.get(t[1]))),
  linkedMain:count(marks,t=>net.get(t[1])),linkedDispatch:count(marks,t=>diag.get(t[1])),
  variants:Object.fromEntries(Object.keys(json('stamp.json').current).flatMap(k=>['sweep','switch','pulse'].map(p=>{
   const xs=matrix.filter(r=>r.first?.engine===k&&r.first.pattern===p)
   return [k+'.'+p,{...gaps(xs),core:count(xs,r=>r.grade==='core'),part:count(xs,r=>r.grade==='part'),analogy:count(xs,r=>r.grade==='analogy'),
     strongPass:count(xs,r=>r.first.confidence==='strong'&&r.first.decision==='pass'),secondary:count(marks,t=>t[6]===k+'.'+p)}]
  })))
}
const save=process.argv[2]==='--lock'
publish('priority.tsv',cross.map(r=>r.join('\t')).join('\n'),save)
publish('priority.json',stats,save)
const {variants,...report}=stats
console.log(report)
console.table(Object.entries(variants).filter(([,r])=>r.secondary>=5).map(([name,{strongPass,secondary}])=>({name,strongPass,secondary})))
