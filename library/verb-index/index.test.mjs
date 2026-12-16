import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {operationSuggestions as op} from './index.mjs'
import {rows,load,hash,read} from './frame.mjs'
import {checkScenes} from './scenes.mjs'
const codes=s=>op(s).map(v=>v.code)

test('客户端独立、无来源依赖或网络，体积限制',t=>{
 const file=readFileSync(new URL('index.mjs',import.meta.url))
 assert.ok(file.length<16384)
 assert.doesNotMatch(file.toString(),/\b(?:import|require|fetch|eval|XMLHttpRequest|localStorage|document|window\.)\b(?!\s*=)/)
 t.diagnostic('bytes='+file.length+' gzip='+gzipSync(file).length)
})
test('空白、缺动作、负向文本及残留书名均不自动认领',()=>{
 for(const q of [null,undefined,{},0,'',' \t','我想做个有故事的','过洞','赛跑接力','开车运货','不要开车','《驾驶过弯》','x'.repeat(1201)]){
  assert.deepEqual(op(q),[],String(q))
 }
})
test('自然问法对应可见的局部结果，多个动作不会合成新分支',()=>{
 assert.deepEqual(codes('送货'),['dispatch.sweep'])
 assert.deepEqual(codes('抢订单'),['dispatch.sweep'])
 assert.deepEqual(codes('选址'),['settle.sweep'])
 assert.deepEqual(codes('过弯'),['drive.sweep'])
 assert.deepEqual(codes('接力'),['dispatch.switch'])
 assert.match(op('接力')[0].reason,/若指工序/)
 assert.deepEqual(codes('滑翔过洞'),['fly.sweep'])
 assert.deepEqual(codes('打高尔夫让球进洞'),['sport.pulse'])
 assert.deepEqual(codes('拿材料回去造东西'),['workshop.sweep','expedition.sweep'])
})
test('至多三条，无副作用、无题号和作品信息，同分按出现顺序',()=>{
 const text='推木箱。踩踏板。踢足球。搭桥。推木箱'
 const first=op(text)
 assert.deepEqual(codes(text),['logic.sweep','logic.switch','sport.sweep'])
 first[0].code='fake'
 assert.equal(op(text)[0].code,'logic.sweep')
 assert.deepEqual(codes('踢足球。推木箱'),['sport.sweep','logic.sweep'])
 assert.deepEqual(codes('任意一串字　推 木 箱'),['logic.sweep'])
})
test('预先分组，每条分支各有一条开发和保留说法，评分规则和样本均未回写',()=>{
 const a=rows(),b=rows(true)
 assert.equal(a.length,111)
 assert.equal(new Set([...a,...b].map(x=>x.text)).size,222)
 const snap=load('locked.json')
 for(const file in snap.binding)assert.equal(hash(read(file)),snap.binding[file])
 const known=snap.prior.registry.map(x=>x.code)
 for(const list of [a,b]){
  assert.deepEqual(list.filter(x=>x.kind==='exact').map(x=>x.want[0]).sort(),known.slice().sort())
  assert.equal(list.filter(x=>x.kind==='none').length,24)
  for(const x of list){
   const results=op(x.text)
   assert.ok(results.length<=3&&new Set(results.map(i=>i.code)).size===results.length)
   for(const item of results){
    assert.deepEqual(Object.keys(item),['code','reason'])
    assert.ok(known.includes(item.code))
    assert.ok(item.reason.length<=32&&item.reason.length>6)
   }
  }
 }
})
test('显式选择模拟，全部可落入真实自定入口，成对比较有输入与无输入的场景状态',async t=>{
 const data=await checkScenes()
 assert.equal(data.branches,75)
 assert.equal(data.pairedRuns,150)
 assert.deepEqual(data.noVisibleStateDifference,[])
 t.diagnostic(JSON.stringify(data))
})
