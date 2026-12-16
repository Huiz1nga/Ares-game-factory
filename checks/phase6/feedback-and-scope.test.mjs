// Public regressions, including wording different from the known rehearsal.
import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectIdea} from '../../production/authoring/plan.mjs'
import {deliver} from '../../production/authoring/deliver.mjs'
import {readWish} from '../../studio/forge/request.mjs'
const report=(idea,code)=>inspectIdea({version:1,idea,...code?{answers:{code}}:{}}).report
const limits=r=>r.limits.map(v=>v.id)
test('manual process, two independent players and remote co-operation cannot be silently downgraded',()=>{
  for(const [idea,id]of [
    ['我来给蛋糕挤糖霜，一笔画完才合格。','handwork'],
    ['亲手把面皮翻折，导出网页给家人各自玩。','handwork'],
    ['一人接单一人备货，两套按键同时操作。','local'],
    ['异地联网合作开店，订单要实时同步。','online']
  ]){
    const r=report(idea)
    assert.equal(r.status,'clarify',idea)
    assert.equal(r.review,null)
    assert.ok(limits(r).includes(id),idea)
    assert.deepEqual(r.options,[])
    assert.equal(report(idea,'workshop.switch').config,null)
  }
})
test('a separate copy can be a full match, a different product stays partial',async()=>{
  const r=report('单人采苹果再榨汁交订单，导出文件给朋友各自玩。','workshop.pulse')
  assert.equal(r.status,'review')
  assert.deepEqual(limits(r),[])
  const input={version:1,idea:'开间陶器店，按顾客预算自己定价。',answers:{code:'workshop.switch'}}
  const q=inspectIdea(input).report
  assert.equal(q.status,'partial')
  assert.ok(limits(q).includes('product'))
  await assert.rejects(deliver(input,{review:q.review}),/未覆盖/)
})
test('a conditional choice belongs to the game, two distinct loops require a compromise',()=>{
  const t='在铜矿井里，卖出还是留着扩建由我自己决定。'
  assert.ok(report(t).options.some(o=>o.code==='idle.switch'))
  assert.equal(report(t,'idle.switch').config?.pattern,'switch')
  const idea='想在同一局左右接音符，还要把木箱推到目标格。'
  const a=readWish(idea)
  assert.equal(a.focus.length,2)
  for(const {key}of a.focus)assert.ok(limits(readWish(idea,{focus:key})).includes('combined'))
})
test('the support team sees four distinct checks, never put the inspection or the private request in a player file',async()=>{
  const i={version:1,idea:'我自己采苹果、榨汁、交单，单人玩。',answers:{code:'workshop.pulse'}}
  const r=inspectIdea(i).report
  const {files,receipt}=await deliver(i,{review:r.review})
  const {levels}=receipt.feedback
  assert.deepEqual(Object.keys(levels).sort(),['feedback','point','response','win'])
  assert.equal(levels.response.status,'observed')
  assert.equal(levels.win.status,'unknown')
  assert.equal(receipt.humanAcceptance,null)
  for(const file of ['play.html','remix.html']){
    assert.ok(!files[file].includes(i.idea))
    assert.doesNotMatch(files[file],/reviewFeedback\(|receipt\.feedback|内部复测/)
  }
  assert.match(files['请先读我.md'],/首次得分/)
})
