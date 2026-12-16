import test from 'node:test'
import assert from 'node:assert/strict'
import { verify } from './verify.mjs'
import { sourceMarks } from '../../../../library/store-zh/extract.mjs'
import { anchors,lexicon } from '../../../../library/store-zh/rules.mjs'

test('合成挑战、成对扰动、作用域条件、前文限定对照分组检验',verify)

test('命中锚点按原文而非清洗后的文本计数',()=>{
  const text='🌱 暂时不允许：种植作物、建造房屋。\n任务完成后，你可以种植蔬菜。'
  const actual=sourceMarks(text)
  assert.equal(actual.length,1)
  const [{at,size,name}]=actual
  assert.equal(name,'farm')
  assert.equal(at,text.indexOf('种植蔬菜'))
  const part=text.slice(at,at+size)
  assert.equal(part,'种植蔬菜')
  const words=anchors(part).map(i=>lexicon[i])
  assert.ok(words.length>0)
  assert.ok(words.every(w=>part.includes(w)))
})

test('后文不应将同一受限动作用另一句口号升回强，具备直接建筑动作时可强',()=>{
  const a='专注规划道路网，连接道路。'
  const b='你能在空地上摆放住宅，规划道路网。'
  for(const extra of ['建造宏伟的城市。','建设你的城市。','设计理想都市。']){
    const slogan=extra+'一起建造美丽城市。'
    const grade=t=>sourceMarks(t+slogan).find(m=>m.name==='town')?.strength
    assert.equal(grade(a),1)
    assert.equal(grade(b),2)
  }
})

test('公开证据拒绝被替换的摘要、位置、槽位和置信度',async()=>{
  const {records}=await import('../../../../library/live-catalog.mjs')
  const {localized,localizedWitness}=await import('../../../../library/store-zh/index.mjs')
  for(const [key,role] of [['play',0],['touch',2]]){
    const r=records.find(row=>localized(row)[key].length)
    const item=localized(r)[key][0]
    assert.ok(localizedWitness(r,role,item).length)
    assert.deepEqual(localizedWitness(r,2-role,item),[])
    for(const alter of [v=>v.store.digest='bad',v=>v.store.evidence[0].at++,v=>v.confidence='bad']){
      const fake=structuredClone(item)
      alter(fake)
      assert.deepEqual(localizedWitness(r,role,fake),[])
    }
  }
})
