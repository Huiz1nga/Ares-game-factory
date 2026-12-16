import {test} from 'node:test'
import assert from 'node:assert/strict'
import {blind,choose,getSource,sha,read,load} from './frame.mjs'
import {evaluate,frozen,summary,matrix,many,missed,stats,count,sum} from './analyse.mjs'
import {tasks} from './priority.mjs'
import {checkRuntime} from './probe.mjs'
const {p,rows}=frozen()
const wide=rows.filter(many)
const s=summary(p,rows)
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-7)

test('公开库重抽与封存摘要、抽序、候选版本一致',()=>{
 const fresh=choose()
 assert.equal(fresh.source,p.source)
 assert.equal(fresh.digest,p.digest)
 assert.deepEqual(fresh.sample,p.sample)
 assert.equal(sha(fresh.games),sha(p.games))
 assert.equal(p.size,3341)
 assert.equal(p.groups.length,8)
 for(const g of p.groups)assert.equal(count(rows,x=>x.group===g),18)
 for(const x of rows)assert.equal(Boolean(getSource(p.sample[x.no-1].code).summary),x.tier==='A')
})
test('分层反向扩权守恒，等类别口径各占八分之一',()=>{
 assert.deepEqual([0,1,2,3].map(i=>sum(p.counts.filter(b=>b.stratum===i),b=>b.N)),[281,1093,1020,947])
 for(const b of p.counts){
  const ys=rows.filter(x=>x.group===b.group&&x.stratum===b.stratum)
  assert.equal(ys.length,b.n)
  approx(sum(ys,x=>x.w),b.N)
 }
 approx(sum(rows,x=>x.w),p.size)
 approx(sum(wide,x=>x.w),947)
 approx(sum(Object.values(s.many.equalCategoryPct),v=>v),100)
})
test('匿名逐项打分独立于候选顺序，调换顺序只影响首项',()=>{
 const item={code:'simulated',group:'任意',stratum:2,n:1,N:1,no:1,offers:[['logic.sweep','pass','rule'],['circuit.switch','confirm','rule']]}
 const needs='1\tB\t机关\t改变位置'
 const marks=blind(item).map(k=>k.startsWith('logic.')?'p':'c').join('')
 const notes=['1',marks,'-','局部','落差'].join('\t')
 const before=structuredClone(item)
 const run=x=>evaluate({sample:[x],games:p.games},needs,notes)[0]
 const a=run(item),b=run({...item,offers:item.offers.slice().reverse()})
 assert.deepEqual(item,before)
 assert.deepEqual([a.head,b.head,a.best,b.best],['p','c','c','c'])
 assert.equal(stats([a,b]).onlyConfirmCore,2)
 assert.equal(stats([a,b]).betterListed,1)
 assert.throws(()=>evaluate({sample:[item],games:p.games},needs,notes.replace(marks,'c')))
 assert.throws(()=>evaluate({sample:[item],games:p.games},needs,notes.replace(marks,'pp').replace('-','logic.sweep:c')))
 assert.throws(()=>run({...item,offers:[item.offers[0],item.offers[0]]}))
})
test('不明、无项、局部、主要互斥，按款数去重',()=>{
 assert.equal(s.options,360)
 assert.equal(sum(Object.values(s.grades),x=>x),s.options)
 for(const block of [rows,wide,rows.filter(x=>x.tier==='U'),rows.filter(x=>!x.width)]){
  const t=stats(block)
  assert.equal(t.n,t.unknown+t.emptyKnown+t.nonCore+t.listedCore)
  assert.equal(t.nonCore,t.part+t.weak+t.wrong)
  assert.equal(t.listedCore,t.headCore+t.betterListed)
 }
 assert.equal(count(rows,x=>x.tier==='U'&&(missed(x)||x.alt!=='-')),0)
 assert.equal(count(rows,x=>!x.width&&missed(x)),0)
 assert.equal(s.many.observed.nonCore,42)
 assert.equal(s.cross3.nonCore,39)
})
test('品类乘机制逐格守恒，同一款同一引擎不重复计数',()=>{
 const data=matrix(p,rows).split('\n').slice(1)
 let total=0
 for(const line of data){
  const [,,n,uncertain,known,self,others,lost,pass]=line.split('\t')
  assert.equal(+n,+uncertain + +known)
  assert.equal(+known,+self + +others + +lost)
  assert.ok(+pass<=+lost)
  total+=+n
 }
 assert.equal(total,sum(wide,x=>x.engines))
})
test('全列落空只分配一次任务，删除最大单例后分值不增加',()=>{
 const jobs=tasks(rows)
 assert.deepEqual(jobs,load('tasks.json'))
 const nos=jobs.flatMap(t=>t.examples).sort((a,b)=>a-b)
 assert.deepEqual(nos,wide.filter(missed).map(x=>x.no))
 approx(sum(jobs,t=>t.exposure),s.many.scaled.nonCore)
 assert.ok(jobs.every((t,i)=>t.briefScore<=t.score&&t.minusOne>=0&&t.minusOne<t.score&&(!i||jobs[i-1].score>=t.score)))
 assert.ok(read('TASKS.md').includes(jobs[0].name))
})
test('当前23种引擎69分支正常启动，五组成对操作复验',async()=>{
 assert.deepEqual(JSON.parse(JSON.stringify(await checkRuntime(p.games))),load('runtime.json'))
})
