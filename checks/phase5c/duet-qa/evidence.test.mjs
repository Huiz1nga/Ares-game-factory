// Verify the archived field observations only. To review a new product build, run run.mjs.
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=name=>readFile(new URL('evidence/'+name,import.meta.url))
const q=JSON.parse(await read('review.json'))
test('63 个独立版本均有画面和手感的两次实机界面观察',()=>{
  assert.equal(q.rows.length,63)
  assert.equal(new Set(q.rows.map(x=>x.engine)).size,21)
  assert.equal(new Set(q.rows.map(x=>x.engine+'/'+x.pattern)).size,63)
  for(const r of q.rows){
    const original=r.recipe.ids
    for(const [i,t] of [[1,r.art],[2,r.hand]]){
      assert.ok(t.frames>0&&t.observations>0)
      assert.equal(t.final.length,2)
      assert.equal(t.titles[0],r.names[i])
      assert.equal(t.recipeB.ids.filter((id,j)=>id!==original[j]).length,1)
      assert.notEqual(t.recipeB.ids[i],original[i])
      for(const key of ['target','seed','difficulty'])assert.equal(t.recipeB.options[key],r.recipe.options[key])
    }
    assert.equal(r.art.everChangedControl,false)
    assert.equal(r.art.everChangedReadout,false)
    assert.notEqual(r.art.worldB,r.config.world)
    assert.ok(r.art.endPct>0)
  }
})
test('区分阈值、过程与终点，与三次抽样的计数核对',()=>{
  const p=q.totals.primary
  for(const [k,f] of [['action',r=>r.hand.firstResult],['readout',r=>r.hand.firstMetric],['end',r=>r.hand.differentEnd],
    ['preInput',r=>r.hand.firstMetric&&r.hand.firstMetric<r.hand.firstInput],
    ['finalReadout',r=>r.hand.final[0]!==r.hand.final[1]]]){
    assert.equal(q.rows.filter(f).length,p[k],k)
  }
  assert.equal(q.totals.real.pairs,3*63*2)
  assert.equal(q.rows.filter(r=>r.repeated).length,q.totals.repeatedUI)
  assert.equal(q.totals.extraUI,q.slowViews.length)
  assert.equal(q.shortTaps.length,72)
  assert.equal(q.actionLocks.length,18)
})
test('原局分数、画布、历史和重播读数已分别核验',()=>{
  assert.equal(q.flows.length,2)
  for(const {states:s} of q.flows){
    assert.ok(s.playing.score.startsWith('1 /'))
    for(const key of ['score','game','pixels','saved','roles','names','hint'])assert.deepEqual(s.paused[key],s.back[key])
    assert.equal(s.half.dialog.tick,s.held.dialog.tick)
    assert.deepEqual(s.done.dialog.metrics,s.again.dialog.metrics)
    assert.equal(s.done.dialog.observation,s.again.dialog.observation)
    assert.deepEqual(s.original.roles,s.undone.roles)
    assert.deepEqual(s.artUndo.roles,s.redone.roles)
    assert.deepEqual(s.clock.dialog.names,[s.strike.names[2],s.steady.names[2]])
  }
})
test('原始浏览器截图按 SHA-256 验证',async()=>{
  for(const [name,sha] of Object.entries(q.images)){
    assert.match(name,/^[a-z0-9-]+\.png$/)
    assert.equal(createHash('sha256').update(await read(name)).digest('hex'),sha,name)
  }
})
