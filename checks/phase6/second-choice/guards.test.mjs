import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {arrangements} from '../../../studio/forge/arrange.mjs'
import {sideRoute,entryKey,revise} from '../../../studio/forge/refine.mjs'
import {previewDelta} from './preview.mjs'
import {clockRate} from '../../../studio/forge/runtime.mjs'

const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)))
const {rows,extra}=read('evidence.json')
const touch=read('touch.json')
const sample=read('sample.json')
const impact=read('impact.json').found
test('keeps the active plan, respects edit and role locks and restores via cancellation',()=>{
  for(const x of rows){
    const v=arrangements(x.ids),r=sideRoute(v,x.beforeIndex),now=v[x.beforeIndex],dest=v[r.index]
    const previous=JSON.stringify([now.plan.config,now.plan.ids,now.plan.options])
    const edits=new Map([[entryKey(dest.plan,0),r.key]])
    assert.equal(sideRoute(v,x.beforeIndex,edits),null)
    const alt=r.changed?revise(dest,edits):dest
    if(r.changed)assert.equal(sideRoute(arrangements(alt.plan.ids,{base:alt.plan,pinned:[true,true,true]}),0),null)
    assert.deepEqual(previewDelta(now,alt),x.card)
    assert.equal(JSON.stringify([now.plan.config,now.plan.ids,now.plan.options]),previous)
    const locked=arrangements(x.ids,{pinned:[true,false,false]})
    assert.ok(locked.every(k=>k.order[0]===0))
    const r2=sideRoute(locked,0)
    if(r2)assert.equal(r2.order[0],0)
  }
})
test('new source is not a new action. Never use tier, changed or index alone',()=>{
  const repeats=[...rows,...extra].filter(x=>!x.beforeIndex&&!x.action)
  assert.equal(repeats.length,sample.repeats.length)
  assert.equal(repeats.filter(x=>x.identical).length,impact.references)
  assert.ok(repeats.every(x=>x.a.key===x.b.key&&!x.card.actionShortcut&&x.a.ids[0]!==x.b.ids[0]))
  assert.ok(repeats.some(x=>x.identical&&x.viaEditor))
  assert.ok(repeats.some(x=>x.identical&&!x.viaEditor))
  assert.ok(rows.some(x=>!x.action&&x.from[0]===x.to[0]&&x.from!==x.to))
  assert.ok(rows.some(x=>x.action&&x.controlsEqual))
  assert.ok(rows.every(x=>x.a.demo.example&&x.b.demo.example))
})
test('pace follows musical time even when the recipe is unchanged',()=>{
  const transitions=rows.filter(x=>x.from===x.to&&clockRate(x.a.config,true,0)!==clockRate(x.b.config,true,0))
  assert.ok(transitions.length>=2)
  for(const x of transitions){
    assert.equal(x.a.config.tempo,x.b.config.tempo)
    assert.ok(x.card.trade.includes('乐曲'))
  }
})
test('recorded mobile dialog uses the sampled UI module and only commits after adoption',()=>{
  const ui='studio/forge/arrange-ui.mjs'
  assert.equal(touch.uiHash,sample.hashes[ui])
  assert.equal(touch.uiHash,createHash('sha256').update(readFileSync(new URL('../../../'+ui,import.meta.url))).digest('hex'))
  assert.ok(touch.offline&&touch.errors===0&&touch.denied.length===0&&touch.cases.length>=10)
  for(const x of touch.cases){
    const row=rows[x.num-1]
    assert.ok(!x.before.history&&!x.after.history&&x.adopted)
    assert.equal(row.viaEditor,!!x.editor)
    assert.ok(!x.before.overflow&&!x.after.overflow)
    if(x.editor)assert.ok(x.backPreserved&&!x.editor.overflow&&!x.editor.history)
  }
})

