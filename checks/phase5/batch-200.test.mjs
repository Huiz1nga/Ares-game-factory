import test from 'node:test'
import assert from 'node:assert/strict'
import {readJSON,digest,drawBlind,blind,archive} from './common.mjs'
import {clusters,matrix} from './runtime.mjs'
import {scenario} from './compose.mjs'
const r=readJSON('batch-200-live.json'),b=r.batches
const frame=readJSON('profile-frame-200.json')
const first=readJSON('random-200-first.json')
const current=readJSON('run-200-stable.json')
const old=readJSON('run-03.json')

test('三套固定题号与首抽独立，旧批次失败保留',()=>{
  assert.deepEqual(frame,drawBlind(frame.catalog))
  assert.equal(frame.drawHash,'d1671a6d41779d503c621f71088afdc444b8a5d22cc4de64450bd2a11e89a5a7')
  assert.deepEqual(frame.first.ids,['console-gran-turismo-7','east-black-myth-wukong','steam-681280'])
  for(const [sample,items] of [[b.full,blind().rows],[b.prior30,archive().rows],[b.archive200,frame.rows],
    [b.priorStrict,old.composition.selected],[b.workbench,first.rows],[b.strict200,current.composition.selected]]){
    assert.deepEqual(sample.result.map(x=>[x.n,x.ids]),items.map(x=>[x.n,x.ids]))
    assert.equal(sample.ready+sample.blocked,sample.total)
    assert.deepEqual(sample.first,sample.result[0])
  }
  assert.equal(old.composition.blind.ready,0)
  assert.deepEqual(b.full.result.filter(x=>x.status==='ready').map(x=>x.n),[34])
  assert.deepEqual(b.prior30.result.filter(x=>x.status==='blocked').map(x=>x.n),[4,44,74,89])
  assert.deepEqual(b.archive200.result.filter(x=>x.status==='blocked').map(x=>x.n),
    [2,5,10,11,21,22,23,24,35,36,40,41,44,46,53,58,62,64,70,71,73,77,83,84,86,88,99])
  assert.deepEqual(r.delta,{full:[34],prior30:[],priorStrict:[]})
})
test('200 份全排列匹配掩码，运行中变动的一批只作记录',()=>{
  const stale=readJSON('census-200-all.json'),ok=readJSON('census-200-stable.json')
  assert.notDeepEqual(stale.before,stale.after)
  assert(stale.issues.length)
  assert.deepEqual(ok.issues,[])
  assert.deepEqual(ok.before,ok.after)
  assert.equal(ok.profileHash,r.profileHash)
  assert.equal(ok.profileHash,current.composition.stats.hash)
  assert.deepEqual(ok.library,current.composition.stats.roles)
  assert.deepEqual(ok.counts,{ready:6067908,blocked:1812492,bad:0})
  assert.equal(ok.counts.ready,ok.archive.fixed)
  assert.equal(ok.counts.ready+ok.counts.blocked,200*199*198)
  assert.equal(Object.values(ok.frequencies).reduce((a,v)=>a+v,0),ok.counts.ready)
  assert.equal(ok.aliases.length,15)
})
test('每种配置保留首次通关的连续输入、五次得分和复位回放',()=>{
  assert.equal(digest(current),r.inputDigest)
  assert.deepEqual(r.before,r.after)
  assert.equal(r.humanEvidence,false)
  assert.deepEqual(r.issues,[])
  assert.equal(Object.keys(r.proofs).length,108)
  for(const c of matrix){
    const proof=r.proofs[scenario(c)]
    assert.equal(proof.ok,true)
    assert.deepEqual(proof.config,c)
    assert.equal(proof.inputHash,digest(proof.runs))
    assert.equal(proof.runs.reduce((n,[,count])=>n+count,0),proof.live.frame)
    assert.equal(proof.live.status,'won')
    assert.deepEqual(proof.live.scores.map(x=>x[1]),[1,2,3,4,5])
    assert.deepEqual(proof.live,proof.replay)
  }
  for(const item of Object.values(b)){
    const won=item.result.filter(x=>x.won&&x.verified&&x.reloaded)
    assert.equal(won.length,item.won)
    assert.equal(won.length,item.ready)
    assert.deepEqual(clusters(won,current.runtime.evidence),item.groups)
    for(const row of won)assert(r.proofs[row.key].ok&&current.runtime.evidence[row.key].replay.samePath)
  }
})
test('工作台初始序列、各轴分布和集中度按成功题复算',()=>{
  assert.equal(first.calls,3000)
  assert.equal(first.sequenceHash,digest(first.rows))
  assert.equal(first.sequenceHash,'317ac9979137fe4950ed41ccf6246d0361b6a47a9c78ee3b3c656f16eeb5dcd5')
  assert.equal(first.recipe,r.before['studio/forge/recipe.mjs'])
  assert.equal(b.workbench.total,1000)
  assert.equal(b.workbench.uniqueInputs,1000)
  assert.equal(b.workbench.groups.withGeometry.unique,107)
  assert.equal(b.workbench.groups.interaction.unique,27)
  for(const s of [b.archive200,b.workbench]){
    const won=s.result.filter(x=>x.won)
    for(const [i,dim] of ['engine','world','pattern','feel'].entries()){
      const groups=Object.groupBy(won,x=>x.key.split('/')[i])
      assert.deepEqual(Object.fromEntries(Object.entries(groups).map(([k,a])=>[k,a.length])),s.counts[dim])
    }
    for(const [key,fn] of [['topInteraction',x=>x.key.replace(/\/[a-z]+\//,'/')],['topShare',x=>x.key]]){
      const n=Math.max(...Object.values(Object.groupBy(won,fn)).map(a=>a.length))
      assert.equal(s[key].count,n)
      assert.equal(s[key].ofSuccessful,100*n/won.length)
    }
  }
  assert.equal(b.archive200.topInteraction.count,8)
  assert.equal(b.workbench.topInteraction.count,107)
})
