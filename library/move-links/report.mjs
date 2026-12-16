// Evaluate the untouched, first-stage proposals. No cache, titles or product IDs in this report.
import {load,sha,read,hash,write,count} from './pool.mjs'
import {strict as assert} from 'node:assert'
const b=load('batch.json'),q=load('reading.json'),lock=load('judgement-lock.json'),projection=load('projection.json')
assert.equal(lock.batch,hash(b))
assert.equal(lock.panel,hash(q))
assert.equal(lock.votes,sha(read('judgement.tsv')))
assert.ok(lock.judged>b.created)
assert.equal(sha(read('bridges.mjs')),projection.hash)
const notes=read('judgement.tsv').split('\n')
assert.equal(notes.length,q.items.length)
const all=notes.map((s,i)=>{
 const [n,key,why]=s.split('\t'),tag=q.items[i][0]
 assert.equal(+n,i+1)
 assert.ok(why.length>=5)
 const hit=b.classification.find(x=>x.tag===tag)
 const type=hit?'offered':b.controls.includes(tag)?'neighbor':'rejected'
 assert.ok(!hit||hit.side==='check')
 const actual=key==='-'?'wrong':key==='?'?'weak':!hit?'missed':key===hit.key?'agrees':'wrongBranch'
 const novel=hit&&['family','empty','variant'].includes(hit.kind)
 return {n,key,why,type,actual,novel,got:hit?.key,kind:hit?.kind,rule:hit?.code,public:projection.tags.includes(tag)}
})
const positives=all.filter(x=>x.got),negative=all.filter(x=>!x.got&&x.type==='rejected')
assert.equal(positives.length,b.bins.check.n)
assert.equal(positives.length+negative.length,b.rawCheck)
const scores=a=>count(a,v=>v.actual)
const rate=(n,d)=>({n,d,percent:Math.round(n*1000/d)/10})
const agree=positives.filter(x=>x.actual==='agrees').length
const novel=positives.filter(x=>x.novel)
const frame=load('frame.json')
const gaps=frame.scope.weak+frame.scope.empty
const nb=b.bins.all.kind, adds=nb.family+nb.empty+nb.variant
const stats={
 total:frame.total,gaps,available:frame.gap.dev+frame.gap.check,
 output:b.bins.all,additional:rate(adds,gaps),rawCoverage:rate(b.bins.all.n,gaps),
 independent:{raw:b.rawCheck,offered:scores(positives),novel:scores(novel),blocked:scores(negative),
  controls:scores(all.filter(x=>x.type==='neighbor')),
  retention:rate(positives.length,b.rawCheck),useful:rate(agree,positives.length),
  usefulSurvived:rate(agree,agree+(scores(negative).missed||0)),
  strictMismatch:rate(positives.length-agree,positives.length),
  clearError:rate(scores(positives).wrong||0,positives.length)},
 // Not an independent evaluation. This projection was added after reading.
 proposedSubset:{n:projection.public,byBranch:projection.byBranch,kind:projection.types,overlapOnly:scores(positives.filter(x=>x.public))}
}
const table=[['序','组别','先判','资料反应','原提议','相对旧选项','结果','保守子集'],...all.map(m=>[
 m.n,m.type,m.key,m.why,m.got||'-',m.kind||'-',m.actual,m.public?'是':'-'
])].map(a=>a.join('\t')).join('\n')
for(const [file,str] of [['summary.json',JSON.stringify(stats,null,2)],['comparison.tsv',table]]){
 if(process.argv[2]==='--record')write(file,str)
 assert.equal(read(file),str)
}
console.log(stats.independent,stats.proposedSubset)
