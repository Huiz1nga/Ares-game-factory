import test from 'node:test'
import assert from 'node:assert/strict'
import {read,stat,key} from './lib.mjs'
const data=id=>read('checks/phase5b/'+id+'.json')
const c=data('catalog-final'),m=data('media-final'),g=data('groups-first'),s=data('sources-first')
const first=data('catalog-first').reference,tapes=read('checks/phase5/batch-200-live.json').proofs

test('内部数据边界和批次一致性，不覆盖中途变化的证据',()=>{
  for(const x of [c,m,g,s]){
    assert.equal(x.synthetic,true)
    assert.equal(x.humanEvidence,false)
    assert.deepEqual(x.before,x.after)
    assert.deepEqual(x.issues||x.gaps,[])
  }
  for(const name of Object.keys(c.before)){
    if(name in m.before)assert.equal(c.before[name],m.before[name])
    if(name in s.before)assert.equal(c.before[name],s.before[name])
  }
  assert.notDeepEqual(data('media-first').before,data('media-first').after)
  assert.deepEqual(data('catalog-live').issues.map(x=>x.id),['clip-08'])
  assert.equal(c.evidence[7].challenge.scores[0].tick,62)
  assert.equal(c.evidence[7].challenge.landings[0].tick,69)
})
test('12 段录像逐一关联独立原题、得分记录、截取区间和运动变化',()=>{
  assert.equal(m.passed,12)
  assert.equal(m.checks.reduce((n,v)=>n+v.compare.n,0),2243)
  assert.equal(new Set(m.checks.map(x=>x.hash)).size,12)
  assert.deepEqual(m.requests,[])
  for(const [i,x] of m.checks.entries()){
    const row=c.evidence[i],p=first[i],tape=tapes[key(row.config)]
    assert.equal(x.id,row.id)
    assert.equal(x.id,p.id)
    assert.deepEqual(row.recipe,{version:1,ids:p.ids,options:p.options})
    assert.deepEqual(row.config,p.config)
    assert.equal(row.challenge.tape,tape.inputHash)
    assert.deepEqual(x.proof.scores,tape.live.scores)
    assert.equal(x.hash,m.before['studio/highlights/reels/'+x.id+'.mp4'])
    assert.equal(x.proof.frames,x.compare.n)
    assert.equal(x.proof.frames,(x.cut.lastTick-x.cut.firstTick)/2+1)
    assert(x.compare.mean<10&&x.compare.worst<18&&x.compare.posterMAE<10&&x.compare.mean<x.compare.halfClipShift)
    assert(x.compare.motion>.8)
    assert(row.challenge.challenge)
  }
  assert.equal(m.checks[11].proof.motion.start,1)
})
test('每个原题三种换景、两种操控改版，保留来源和不同的实际导出',()=>{
  assert.equal(c.localOnly.changedStored,60)
  assert.equal(c.localOnly.favoritesAfterRemoval,0)
  for(const row of c.evidence){
    assert.equal(row.changes.length,5)
    assert.equal(new Set([row.original.hash,...row.changes.map(x=>x.hash)]).size,6)
    for(const x of row.changes){
      assert.deepEqual(x.ids.map((id,i)=>id!==row.recipe.ids[i]),[false,x.dim==='world',x.dim==='feel'])
      assert.equal(x.tapesDiffer,x.dim==='feel')
      assert(x.firstPoint>0)
    }
  }
})
test('出处与身份、栏目展示、收藏与统计文案分开核验',()=>{
  assert.equal(s.records.length,36)
  assert.equal(new Set(s.records.map(x=>x.id)).size,36)
  assert(s.records.every(x=>x.localIdentity))
  assert.deepEqual(s.summary.levels,{'精校':21,'待复核':15})
  assert(s.findings.producerTag&&s.findings.localSaveOnly)
  assert.deepEqual(s.findings.claimedCounterStrings,[])
  assert.deepEqual(c.redFlags,[])
})
test('旧序列未抽换，20 组附加复核，按物理轨迹而非题目复算',()=>{
  assert.deepEqual(g.strategies.uniform.sample.rows,read('checks/phase5/random-200-first.json').rows)
  const corpus=read('checks/phase5/run-200-release.json')
  for(const [file,h] of Object.entries(corpus.before))assert.equal(g.before[file],h)
  assert.equal(g.totals.tested,108)
  assert.equal(g.totals.won,108)
  assert.equal(g.totals.replayOldTape,108)
  assert.equal(g.totals.sameOldStateHashes,108)
  assert.equal(g.totals.distinctWinningInputs,27)
  assert.equal(stat(Object.values(g.measurements).map(x=>x.independent)).unique,27)
  const groups=Object.groupBy(Object.values(g.measurements),x=>x.independent)
  for(const rows of Object.values(groups)){
    assert.equal(rows.length,4)
    assert.equal(new Set(rows.map(x=>x.mode)).size,1)
  }
  for(const [k,v] of Object.entries(g.strategies)){
    assert.equal(v.sample.measuredPeak,k==='uniform'?107:48)
    assert.equal(v.sample.ready,1000)
    assert.equal(v.sample.measuredClasses,27)
    assert.equal(v.others.length,20)
    assert(v.others.every(x=>x.ready===1000))
  }
  assert.deepEqual(g.strategies.grouped.range,[44,52])
})
