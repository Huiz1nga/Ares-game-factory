import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,available,plan,question,compact,readRecipe,parseIdea} from '../../studio/forge/all.mjs'
import {arrangements} from '../../studio/forge/arrange.mjs'
import {entryKey,revise,choicesFor} from '../../studio/forge/refine.mjs'
import {decisions,applyDecisions} from '../../studio/forge/brief.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'
import {chainsFor} from '../../fusion/weave/chains.mjs'
import {records} from '../../library/live-catalog.mjs'
import {goalsFor} from '../../production/goals/index.mjs'
import {productionNote} from '../../studio/forge/production-note.mjs'
const stages=[0,1,2],examples=profiles.map(p=>p.id)
const triple=k=>stages.map(i=>examples[(k+i*611)%examples.length])
function original(ids,base=null){return arrangements(ids,{base}).find(x=>!x.changes)}
test('all public features and answer cards edit exactly one role, with no new reference or authority',()=>{
  const totals=[0,0,0],before=JSON.stringify(profiles.map(r=>r.available.map(v=>v.map(o=>o.key))))
  for(let k=0;k<profiles.length;k++){
    const fixture=original(triple(k)),p=fixture.plan
    assert.equal(revise(fixture,new Map()),fixture)
    for(const i of stages){
      const options=choicesFor(p,i),keys=new Set(options.map(c=>c.item.key))
      assert.equal(keys.size,options.length)
      for(const v of p.rows[i].available[i])assert.ok(keys.has(v.key))
      for(const {item} of options){
        const chosen=revise(fixture,new Map([[entryKey(p,i),item.key]])).plan
        assert.deepEqual(p.ids,chosen.ids)
        assert.equal(chosen.selections[i].key,item.key)
        assert.equal(chosen.selections[i].mode,item.mode)
        for(const j of stages)if(i!==j)assert.equal(chosen.selections[j]?.key,p.selections[j]?.key)
        if(item.mode==='custom')assert.equal(chosen.selections[i].proof,undefined)
        if(chosen.config)assert.deepEqual(readRecipe(compact(chosen)).config,chosen.config)
        totals[i]++
      }
    }
  }
  assert.ok(totals.every(n=>n>=profiles.length))
  assert.equal(JSON.stringify(profiles.map(r=>r.available.map(v=>v.map(o=>o.key)))),before)
  console.log('Exercised role edits',totals)
})
test('a feature is scoped to the same work in the same role even after rotation',()=>{
  const ids=['B7','SKY','west-cyberpunk-2077'],src=original(ids)
  const pick=['~expedition.switch','~dusk.base','~snap.standard']
  const edits=new Map(pick.map((x,i)=>[entryKey(src.plan,i),x]))
  for(const a of arrangements(ids)){
    const v=revise(a,edits)
    for(const i of stages)assert.equal(v.plan.selections[i]?.key,a.order[i]===i?pick[i]:a.plan.selections[i]?.key)
    if(v.direct)assert.deepEqual(v.plan.config,readRecipe(compact(v.plan)).config)
  }
  assert.throws(()=>revise(src,new Map([[entryKey(src.plan,1),'~expedition.pulse']])))
  assert.deepEqual(src.plan,plan(ids))
})
test('a proposed change never silently removes an advanced goal',()=>{
  const p=profiles.find(r=>goalsFor({...r.available[0][0],target:5}))
  const ids=[p.id,...['SKY','A3','F2'].filter(id=>id!==p.id).slice(0,2)]
  const base=plan(ids,{challenge:'decision'})
  const src=original(ids,base)
  const other=revise(src,new Map([[entryKey(src.plan,0),'~expedition.sweep']]))
  assert.ok(other.lost.includes(0))
  assert.equal(other.plan.options.challenge,undefined)
  assert.equal(base.options.challenge,'decision')
})
test('qualified adaptation candidates are source-bound, unconfirmed and never use the title',()=>{
  const byId=new Map(records.map(r=>[r.id,r]))
  for(const record of records){
    const clean={...record,title:'搭桥采珠储备氧气',en:'make a bridge',id:'test'}
    assert.deepEqual(chainsFor(record),chainsFor(clean))
  }
  for(const r of profiles)for(const x of r.available[0].filter(v=>v.extractor==='chains')){
    assert.equal(x.proof.decision,'confirm')
    const proof=byId.get(r.id)
    if(x.witness.span){
      const {at,size}=x.witness.span
      assert.equal(proof.summary.slice(at,at+size),x.cues[0])
    }else assert.ok(proof.play.includes(x.cues[0]))
  }
  for(const summary of ['靠近海岛，看看哪边有桥。','不需要探索深处，也不需要给返程留氧气。','搭建材料合成表','造一间小木屋，晚上睡觉。']){
    assert.equal(chainsFor({summary,play:['建造','策略','生存']}).length,0,summary)
  }
})
test('deliberately selected action controls the follow-up even when a work has other stronger actions',()=>{
  let count=0
  for(let k=0;k<profiles.length;k++){
    const r=profiles[k]
    for(const x of r.available[0].slice(1).filter(v=>v.proof.decision==='confirm')){
      const p=plan(triple(k),{picks:[x.key,null,null]})
      const q=question(r,0,x)
      if(!q?.design)continue
      const all=decisions(p)
      const a=all.find(x=>x.i===0)
      assert.equal(a.choices.length,3)
      for(const choice of a.choices){
        assert.equal(choice.value.engine,x.engine)
        assert.equal(choice.value.mode,'custom')
        const inputs=stages.map(i=>i===0?choice.key:all.find(q=>q.i===i)?.choices[0]?.key||null)
        const accepted=applyDecisions(p,inputs)
        assert.equal(accepted.config.engine,x.engine)
        assert.equal(accepted.config.pattern,choice.value.pattern)
        assert.deepEqual(accepted.ids,p.ids)
      }
      count++
    }
  }
  console.log('Non-default contextual prompts',count)
  assert.ok(count>0)
  for(const [s,engine] of [['在雪山下潜采珠','expedition'],['铺桥接通礼屋','construct']]){
    const q=parseIdea(s),p=plan(q.ids,{picks:q.picks})
    assert.equal(p.config.engine,engine)
    if(engine==='construct'){
      assert.equal(p.selections[0].rule,'zh.pair.passage')
      assert.equal(p.selections[0].proof.decision,'pass')
      assert.deepEqual(decisions(p),[])
    }else assert.ok(decisions(p)[0].choices.every(x=>x.value.engine===engine))
  }
  // Check the same construction prompt on a still-ambiguous source.
  const locked=plan(['D7','A3','SKY'],{picks:['construct.sweep',null,null]})
  assert.equal(locked.selections[0].proof.decision,'confirm')
  const choices=decisions(locked)[0].choices
  assert.equal(choices.length,3)
  assert.ok(choices.every(x=>x.value.engine==='construct'))
})
test('every playable branch describes a visible tradeoff, short-game limit and export step',()=>{
  for(const e of available)for(const pattern of ['sweep','switch','pulse']){
    const p=plan(['B7','SKY','A3'],{picks:['~'+e+'.'+pattern,null,null]})
    const card=describeMechanism(p.config)
    assert.ok(card&&Object.values(card).length===5&&Object.values(card).every(v=>v?.length>3))
    assert.match(productionNote(p),/https:\/\/github\.com\//)
  }
})
