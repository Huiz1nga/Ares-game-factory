import {test} from 'node:test'
import assert from 'node:assert/strict'
import {read,get,reg,ranked,ticket,hash} from './shared.mjs'
const f=get('frozen.json'),seal=get('seal.json'),s=get('summary.json'),probe=get('probes.json')
const rows=f.entries, answers=rows.flatMap(x=>x.branches)
const split=key=>rows.filter(x=>x.ticket.startsWith(key))
test('frozen scope, version hashes and pre-registration',()=>{
  assert.equal(hash(reg),seal.protocol)
  assert.equal(f.protocol,seal.protocol)
  assert.equal(hash(f),seal.sha256)
  assert.equal(hash(f),s.seal)
  assert.equal(hash(f),probe.batch)
  assert.equal(hash(probe),s.probeHash)
  for(const path of ['preregister.json','trial.mjs','shared.mjs','freeze.mjs','protocol-note.md']){
    assert.equal(hash(read(path)),f.versions['library/confirmation-review/'+path])
  }
  for(const path of ['studio/forge/app.mjs','studio/forge/all.mjs','fusion/questions/index.mjs','fusion/weave/catalog.mjs']){
    assert.match(f.versions[path],/^[0-9a-f]{64}$/)
  }
})
test('six strata with the first 15 ranked ids each; no replacement',()=>{
  assert.equal(f.groups.length,6)
  assert.equal(rows.length,90)
  assert.equal(new Set(rows.map(x=>x.id)).size,s.distinctWorks)
  for(const {slot,state,ids,size} of f.groups){
    assert.equal(size,new Set(ids).size)
    const order=ranked(ids.map(id=>({id})),slot,state)
    assert.deepEqual(order.map(x=>x.id),ids)
    const subset=rows.filter(x=>x.slot===slot&&x.state===state)
    assert.equal(subset.length,reg.perCell)
    subset.forEach((x,n)=>{
      assert.equal(x.id,ids[n])
      assert.equal(x.ticket,ticket(slot,state,n))
      assert.equal(x.id,x.ids[x.slot])
      assert.equal(new Set(x.ids).size,3)
    })
  }
})
test('initial issue is isolated and never counted as a direct answer',()=>{
  for(const {slot,state,menu,branches,before:b} of rows){
    assert.ok(b.visible&&menu)
    assert.deepEqual(menu.choices,branches.map(({value,text,detail})=>({value,text,detail})))
    const gap=state==='missing'
    assert.equal(b.disclosure,gap?'open':'collapsed')
    assert.equal(b.status,gap?'blocked':'ready')
    assert.deepEqual(b.missing,gap?[slot]:[])
    assert.deepEqual(b.tentative,gap?[]:[slot])
    assert.equal(b.key===null,gap)
  }
})
test('every actual option resolves, preserves roles and replays as custom',()=>{
  assert.equal(answers.length,299)
  for(const x of rows){
    for(const b of x.branches){
      assert.ok(b.valid&&b.ready&&b.custom&&b.sameIDs&&b.replay)
      const c=b.config
      assert.equal([c.engine+'.'+c.pattern,c.world,c.feel][x.slot],b.value)
      assert.equal(b.runtime.initial,'playing')
      assert.ok(b.runtime.changed)
    }
    const configs=x.branches.map(b=>({...b.config}))
    for(const c of configs)for(const key of [['engine','pattern'],['world','look','grade'],['feel','tempo']][x.slot])delete c[key]
    assert.equal(new Set(configs.map(x=>hash(x))).size,1)
  }
})
test('gameplay state traces separate the choices, including four defaults',()=>{
  for(const x of split('P')){
    assert.equal(new Set(x.branches.map(b=>b.runtime.state)).size,x.branches.length)
  }
  assert.equal(split('PC').flatMap(x=>x.branches).filter(b=>b.unchanged).length,4)
})
test('four distinct geometry traces. A custom world removes the look',()=>{
  for(const x of split('A')){
    assert.ok(x.branches.every(b=>b.runtime.draws.calls>0))
    assert.equal(new Set(x.branches.map(b=>b.runtime.draws.geometry)).size,4)
    if(x.state==='confirm'){
      assert.ok(x.before.config.look)
      assert.ok(x.branches.every(b=>!b.config.look))
      assert.equal(x.branches.filter(b=>b.config.world===x.before.config.world).length,1)
    }
  }
})
test('same feel label, different clock behavior. Story changes confirmation time',()=>{
  for(const x of split('T')){
    const by=new Map(x.branches.map(b=>[b.value,b]))
    assert.ok(by.get('snap').runtime.vx4>by.get('flow').runtime.vx4)
    assert.ok(by.get('flow').runtime.vx4>by.get('weight').runtime.vx4)
    assert.ok(x.branches.every(b=>b.story.valid&&b.story.ready&&b.story.custom&&b.story.sameIDs&&b.story.replay))
    assert.equal(new Set(x.branches.map(b=>b.story.runtime.state)).size,3)
    if(x.state==='confirm')assert.ok(x.before.config.tempo&&x.branches.every(b=>!b.config.tempo))
  }
  assert.equal(probe.rates.length,15)
  assert.equal(probe.rates.filter(x=>hash(x[3])!==hash(x[4])).length,14)
  assert.equal(probe.story.length,90)
  for(const [,feel,ticks,matched] of probe.story){
    assert.equal(ticks,{snap:0,flow:4,weight:10}[feel])
    assert.ok(matched)
  }
})
test('auditor labels are separate from machine verdicts and cover every choice',()=>{
  const prior=read('prior.txt').trim().split('\n')
  const notes=read('judgments.txt').trim().split('\n')
  assert.equal(hash(prior),s.priorHash)
  assert.equal(hash(notes),s.judgmentHash)
  assert.equal(notes.length,90)
  let found=0,decline=0
  for(const [i,x] of rows.entries()){
    const [tag,votes,loss,decision,reason,next]=notes[i].split(' ')
    assert.equal(x.ticket,tag)
    assert.ok(prior[i].startsWith(tag+' '))
    assert.equal(votes.length,x.branches.length)
    assert.ok(/^[MPX]+$/.test(votes)&&loss&&reason&&next)
    found+=Number(votes.includes('M'))
    decline+=Number(decision==='R')
  }
  assert.equal(found,s.total.some)
  assert.equal(decline,s.total.decline)
  assert.equal(s.total.none+found,90)
  assert.equal(s.total.choices,s.customReadyReplay)
  assert.equal(s.byStatus.confirm.n,45)
  assert.equal(s.byStatus.missing.n,45)
})
