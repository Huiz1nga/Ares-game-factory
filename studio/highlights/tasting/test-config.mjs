import test from 'node:test'
import assert from 'node:assert/strict'
import {readRecipe} from '../../forge/all.mjs'
import {inspect} from './check-config.mjs'
import {captions} from './captions.mjs'
import {samples} from './launch.mjs'

test('18 个短码逐项匹配录像，原始三款按位锁定',()=>{
  const expected=Array.from({length:9},(_,i)=>['a','b'].map(k=>'t0'+(i+1)+k)).flat()
  const report=inspect()
  assert.deepEqual(report.exact,expected)
  assert.deepEqual([...samples.keys()],expected)
  assert.deepEqual(report.drift,[])
  for(const key of expected){
    const row=samples.get(key)
    assert.equal(row.version,1)
    assert.equal(new Set(row.ids).size,3)
    assert.ok(row.options.picks.every(k=>k&&!k.startsWith('@')))
    assert.ok(captions[key].length>=2)
    assert.ok(captions[key].every(([f,s])=>Number.isInteger(f)&&s.length<=14))
  }
})
test('仅制作说明和标题变化时，配置不报漂移',()=>{
  const report=inspect({resolve:req=>({...readRecipe(req),title:'新标题',contributions:[]})})
  assert.deepEqual(report.drift,[])
})
test('不因其他样片变化而丢失可用短码',()=>{
  const list=structuredClone(samples)
  const b=list.get('t01b')
  b.options.seed++
  list.get('t04a').ids.reverse()
  list.get('t07b').options.picks[0]=null
  list.delete('t09b')
  list.set('t99a',structuredClone(list.get('t02a')))
  const report=inspect({list})
  assert.equal(report.exact.length,14)
  assert.deepEqual(report.drift.map(d=>d.key),['t01b','t04a','t07b','t09b','t99a'])
  assert.equal(samples.get('t01b').options.seed,42)
})
test('逐字段报告配置漂移，既不调换原参考也不改档案',()=>{
  const report=inspect({resolve:req=>{
    const p=readRecipe(req)
    if(req.ids[1]==='E2')p.config.grade[3]++
    if(req.ids[2]==='lore-ftl')p.config.tempo='steady'
    if(req.ids[0]==='E3')p.config.challenge='decision'
    return p
  }})
  assert.deepEqual(report.drift.map(d=>[d.key,d.changes[0].path]),[
    ['t01a','sample.config.grade.3'],['t07a','sample.config.challenge'],['t08b','sample.config.tempo']
  ])
  assert.equal(inspect().drift.length,0)
})
