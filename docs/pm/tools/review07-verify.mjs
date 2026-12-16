// Read-only check for the recorded synthetic visits, including both downloaded editions.
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const data=async name=>readFile(new URL(name,import.meta.url))
const json=async name=>JSON.parse(await data(name))
const hash=b=>createHash('sha256').update(b).digest('hex')
const source=await json('../evidence/phase4c/draw.json')
const visit=await json('review07-run.json')
const book=await json('review07-live.json')
const checked={synthetic:true,draw:source.id,detail:[],versions:[],offlineWins:0}
assert.equal(visit.draw,source.id)
assert.deepEqual(source.all.map(x=>x.id),visit.tags.map(t=>t.game))
for(const report of [visit,book]){
  assert(report.synthetic)
  assert.deepEqual(report.errors,[])
  const name='library/transfer.mjs'
  assert.equal(report.before[name],report.after[name])
  assert.deepEqual(Object.keys(report.responses[name]),[report.before[name]])
  for(const {hash:digest,filename} of Object.values(report.images)){
    assert(/^review07[-\w]+\.jpg$/.test(filename))
    assert.equal(hash(await data(filename)),digest)
  }
}
const {raw,desktop,phone}=visit.results
assert(!raw.issue&&raw.arrival.saved.equal&&!raw.arrival.standard&&!raw.arrival.deck)
assert.equal(raw.arrival.saved.cli.exit,1)
assert.deepEqual(raw.picks.map(x=>x.momentId),visit.tags.map(t=>t.source.id))
assert.equal(visit.planChecks[1].playable,false)
assert.equal(visit.planChecks[2].params.palette,'dusk')
assert.deepEqual(visit.planChecks[3].params,visit.planChecks[0].params)
for(const r of [desktop,phone]){
  const library=book.results[r.id+'-library']
  assert(!library.issue && library.rows.length===3)
  assert(!r.issue&&!r.compareError&&r.planner.offered&&!r.planner.bypass)
  assert.deepEqual(r.picks.map(x=>x.momentId),visit.tags.map(t=>t.option.id))
  assert.deepEqual(r.picks,r.review.refs)
  assert.deepEqual(r.picks,r.planner.priorities)
  assert(r.arrival.saved.equal&&r.approved.saved.equal)
  checked.detail.push({mode:r.id,guideVisible:r.selections.filter(x=>x.option.initial.within&&x.option.initial.exposed).length,
    libraryVisible:library.rows.filter(x=>x.option.within&&x.option.exposed).length,priority:r.priority})
  for(const [key,target] of [['initialPair',5],['editedPair',3]]){
    const item=r[key]
    assert(item.sameInput&&item.byteEqual&&item.matches&&item.paired)
    assert.deepEqual(item.cli.config,{engine:'grid',params:{palette:'mint',pace:'calm',forgiving:true,target}})
    assert.equal(item.cli.humanEvidence,false)
    assert.equal(item.built.output.sha256,item.html.sha256)
    for(const ext of ['json','html']){
      assert(/^review07-flow-(desktop|phone)-v[12]$/.test(item.evidence))
      const artifact=await data(item.evidence+'.'+ext)
      assert.equal(hash(artifact),item[ext==='json'?'design':'html'].sha256)
    }
    for(const o of [item.actual,item.rebuilt]){
      assert(o.offline && o.won==='晶石收齐了')
      assert.equal(o.score,'晶石 '+target+' / '+target)
      assert.equal(o.before,o.reset)
      assert.equal(o.replay,'晶石 1 / '+target)
      checked.offlineWins++
    }
    checked.versions.push({files:item.evidence,html:item.html.sha256,design:item.design.sha256,steps:item.actual.stepBudget})
  }
  assert.equal(r.reopened.score,r.changed.score)
  assert.equal(r.restoredHash,r.initialPair.html.sha256)
}
assert.equal(desktop.initialPair.html.sha256,phone.initialPair.html.sha256)
assert.equal(desktop.editedPair.html.sha256,phone.editedPair.html.sha256)
assert(desktop.initial.controls.some(c=>c[1]==='明快'&&c[3]))
assert(phone.initial.controls.some(c=>c[1]==='明快'&&!c[3]))
console.log(JSON.stringify(checked,null,2))
