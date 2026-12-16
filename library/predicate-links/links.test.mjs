import test from 'node:test'
import assert from 'node:assert/strict'
import {inferMechanisms as infer} from './index.mjs'
import {controls} from './fixtures.mjs'
import {probes} from './followup.mjs'
import {edges} from './edges.mjs'
import {records} from '../live-catalog.mjs'
import {select,sha} from './cohort.mjs'
import {reference} from './labels.mjs'

test('257 个自然位置的分层标签与排序保持固定，Q、X 均不可升级为可选动作',()=>{
  for(const {family,sample} of select(records)){
    const gold=reference[family]
    assert.equal(sha(sample.map(x=>x.sha).join('\n')),gold.sha)
    for(const [j,item] of sample.entries()){
      const candidate=infer(item.text).candidates.some(v=>v.mechanism===family)
      assert.equal(candidate,gold.P.includes(j+1),family+' '+(j+1))
    }
  }
})
test('单句正反、待问、前缀扰动和补测均分组检查',()=>{
  for(const {kind,text,family,key} of controls()){
    const {candidates,questions}=infer(text)
    assert.deepEqual(candidates.map(c=>c.mechanism),kind==='candidate'?[family]:[],key)
    if(kind==='question')assert.ok(questions.some(q=>q.mechanism===family&&q.prompt),key)
  }
  for(const [family,positive,s] of probes)assert.deepEqual(infer(s).candidates.map(v=>v.mechanism),positive?[family]:[])
})
test('新增边界集不放过反例，漏检正例仍可见',()=>{
  let misses=0
  for(const [family,positive,text] of edges){
    const result=infer(text)
    if(!positive)assert.equal(result.candidates.length,0)
    if(positive&&!result.candidates.some(v=>v.mechanism===family))misses++
  }
  assert.ok(misses<=5)
  console.log('扩展正例漏检',misses)
})
test('UTF-16 定位、三个互不重合的证据及拒绝默认采用',()=>{
  const values=[...records.filter(r=>r.summary).map(r=>r.summary),...controls().map(x=>x.text)]
  for(const v of values){
    const s='🎒　'+v
    const out=infer(s)
    assert.equal(out.auto,false)
    assert.deepEqual(out,infer(s))
    const all=[...out.candidates,...out.questions]
    assert.equal(all.length,new Set(all.map(x=>x.mechanism)).size)
    for(const x of all){
      assert.ok(x.auto===false&&!('engine'in x)&&!('pattern'in x)&&!('config'in x))
      if(!x.proof){
        assert.equal(x.decision,'ask')
        assert.ok(x.hint.size&&x.hint.at+x.hint.size<=s.length)
        continue
      }
      assert.equal(x.decision,'confirm')
      const {scope,action,condition,change}=x.proof
      let last=scope.at
      for(const t of [action,condition,change].sort((a,b)=>a.at-b.at)){
        assert.ok(t.at>=last&&t.size>0&&s.slice(t.at,t.at+t.size).trim())
        last=t.at+t.size
      }
      assert.ok(last<=scope.at+scope.size&&scope.at+scope.size<=s.length)
    }
  }
})
test('多个来源与跨场景分开，改变地形不等于改岛',()=>{
  const c=infer('对照物证和口供，查清身份。').candidates[0]
  assert.equal(c.explicitSceneChange,false)
  const d=infer('在仓库搜集日记，在车站比对日记和照片，排除嫌疑人。').candidates[0]
  assert.equal(d.explicitSceneChange,true)
  assert.equal(infer('消耗石料改变地形，让船只通行。').candidates[0].explicitIsland,false)
  assert.equal(infer('消耗石料重塑岛屿，让船只通行。').candidates[0].explicitIsland,true)
})
test('混合语种、不同句子和超长输入不能拼出肯定建议',()=>{
  const x=infer('Use wood 建造房屋。')
  assert.equal(x.questions[0].reason,'mixed-language')
  assert.equal(x.candidates.length,0)
  assert.equal(infer('你能收集木材。建造房屋。').candidates.length,0)
  assert.equal(infer('仅限展示：\n- 用木材建造房屋\n- 用木材建造桥梁').candidates.length,0)
  assert.equal(infer('远'.repeat(240)+'消耗木材搭建营地。').stats.tooLong,1)
  assert.throws(()=>infer({summary:'x'}),TypeError)
  assert.throws(()=>infer('z'.repeat(65537)),RangeError)
})
