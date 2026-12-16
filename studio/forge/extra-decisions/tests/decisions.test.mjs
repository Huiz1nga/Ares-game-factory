import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {available} from '../../../../fusion/weave/components.mjs'
import {decisionFor as classic} from '../../../../checks/phase5c/gameplay-depth/tips.mjs'
import {decisionFor as recent} from '../../extra-controls/tips.mjs'
import {decisionFor} from '../index.mjs'
import {config,desk,engines,modes,pads} from './desk.mjs'

const data=JSON.parse(await readFile(new URL('../evidence/differences.json',import.meta.url)))
test('本模块只补 27 项，与原 36 项和两款新组件的 6 项互斥',async()=>{
  const count=[0,0,0]
  for(const engine of available)for(const pattern of modes){
    const c=config(engine,pattern)
    const hits=[classic,recent,decisionFor].map(f=>!!f(c))
    assert.equal(hits.filter(Boolean).length,1,engine+'.'+pattern)
    count[hits.indexOf(true)]++
    assert.equal(hits[2],engines.includes(engine))
  }
  assert.deepEqual(count,[36,6,27])
  const source=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(source,/\b(import|window|fetch|document|eval|createScene|makeDriver)\b/)
})
test('输入非法时关闭提示，未知类型不兜底，输出可独立使用',()=>{
  for(const c of [null,{},config('unknown','switch'),config('drive','unknown'),
    ...[{engine:'constructor'},{pattern:'__proto__'},{target:4},{feel:'float'},{difficulty:'test'},{world:'unknown'},{seed:0},{seed:10000}].map(o=>config('fly','pulse',o))])
    assert.equal(decisionFor(c),null)
  for(const engine of engines)for(const pattern of modes){
    const c=Object.freeze({engine,pattern}),result=decisionFor(c)
    assert.deepEqual(Object.keys(result),['prompt','move','cost','alternative'])
    for(const text of Object.values(result))assert.ok(typeof text==='string'&&text.length>4&&text.length<=44)
    result.move='重写'
    assert.notEqual(decisionFor(c).move,result.move)
  }
})
test('示例只读五键压缩记录即可重放，每个标记点的分数和结算一致',()=>{
  for(const row of Object.values(data.rows)){
    for(const take of [row.example,row.bonus].filter(Boolean)){
      assert.deepEqual(take.advice,decisionFor(take.config))
      for(const shot of take.shots){
        const d=desk(take.config)
        const marks=Object.values(shot.marks)
        let seen=0
        function check(){
          for(const checkpoint of marks.filter(m=>m.frame===d.t)){
            assert.equal(d.s.score,checkpoint.score)
            assert.equal(d.s.status,checkpoint.status)
            seen++
          }
        }
        check()
        for(const [mask,n] of shot.tape){
          assert.ok(Number.isInteger(mask)&&mask>=0&&mask<32&&Number.isInteger(n)&&n>0)
          for(let i=0;i<n;i++){d.step(pads[mask]);check()}
        }
        assert.equal(seen,marks.length)
        assert.equal(d.t,shot.marks.end.frame)
      }
    }
  }
})
test('全矩阵含边界种子，每一格都记录真实按键对照，五连奖励有条件',()=>{
  const n=data.worlds.length*data.seeds.length*data.difficulties.length*data.feels.length*data.targets.length
  assert.ok(data.seeds.includes(1)&&data.seeds.includes(9999))
  assert.equal(Object.keys(data.rows).length,27)
  for(const name of engines)for(const pattern of modes){
    const row=data.rows[name+'.'+pattern]
    assert.equal(row.pairs,n)
    assert.equal(row.replays,n*2+row.third)
    assert.notDeepEqual(row.example.shots[0].tape,row.example.shots[1].tape)
    assert.equal(row.firstLosses,0)
  }
  assert.ok(data.rows['merge.pulse'].third>0&&data.rows['merge.pulse'].third<n)
  assert.equal(data.rows['merge.pulse'].bonus.shots[2].marks.end.score,2)
  assert.equal(data.rows['collect.switch'].secondLosses,n/3)
})
