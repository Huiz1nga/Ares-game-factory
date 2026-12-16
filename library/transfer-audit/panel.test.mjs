import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {panel} from './panel.mjs'
const data=JSON.parse(readFileSync(new URL('./cases.json',import.meta.url),'utf8'))
test('去掉名称、ID、排序权重、推荐信息后，仍取到相同位置与 20 个样本层',()=>{
  const plain=records.map(({genre,play,summary})=>({genre,play,summary}))
  const a=panel(plain)
  assert.equal(a.full,data.stats.technical.corpusHash)
  assert.equal(a.cells.length,20)
  assert.equal(new Set(a.rows.map(x=>x.pos)).size,a.rows.length)
  assert.deepEqual(a.rows.map(x=>records[x.pos].id),data.samples.map(x=>x.ids[0]))
})
test('叙述与标签分开，不从标签推导选择代价或推算全库错配率',()=>{
  for (const row of data.samples) {
    if (row.layer==='简介'){
      assert.ok(row.source.includes(row.anchor)&&row.source.includes(row.consequence))
      if (row.explicitTradeoff) assert.ok(row.consequence)
    } else {
      assert.equal(row.source,null)
      assert.equal(row.explicitTradeoff,undefined)
      if(row.anchor)assert.ok(row.tags.includes(row.anchor))
    }
  }
})
test('技术开局、语义判断、独立组件与自选替代各自记录',()=>{
  for (const row of data.samples) {
    assert.equal(row.offers.length>0,row.run.status==='ready')
    if(row.gap==='R')assert.ok(['manual','listed'].includes(row.alternative.mode))
    if(row.gap==='I')assert.equal(row.alternative.mode,'standalone')
    if(row.alternative?.mode==='manual')assert.ok(!row.offers.includes(row.alternative.key))
  }
  assert.equal(data.samples.filter(s=>s.run.status==='ready').length,data.stats.ready)
})

