import test from 'node:test'
import assert from 'node:assert/strict'
import {actionsForPairs,actionFor,overlapFor,matrix,confirmedPair} from './index.mjs'
import {createPairTrial} from './trial.mjs'
import {observe,defaults,pairs,trial,send} from './probe.mjs'
import {wrapAftermath} from '../../production/variants/aftermath/index.mjs'
import {wrapGuest} from '../../production/variants/guest/index.mjs'
import {createScene as createShop} from '../../production/forge/workshop/index.mjs'
import {createScene as createTown} from '../../production/forge/settle/index.mjs'

test('strict directed catalogue, including candidates but no lookup by title',()=>{
 assert.equal(actionsForPairs.length,78)
 assert.equal(new Set(actionsForPairs.map(r=>r.code)).size,78)
 const all=matrix()
 assert.equal(all.length,78**2)
 assert.equal(new Set(all.map(t=>t.a+'|'+t.b)).size,all.length)
 assert.equal(all.filter(t=>['candidate','rule'].includes(t.status)).length,3)
 assert.equal(overlapFor({title:'workshop.switch'},'idle.switch').status,'unknown')
 assert.equal(overlapFor('toString','__proto__').status,'unknown')
 assert.equal(overlapFor('logic.switch',{engine:'logic',pattern:'switch'}).status,'same')
 assert.equal(overlapFor('drive.sweep','jump.sweep').status,'stages')
 assert.equal(overlapFor('relay.pulse','pulse.switch').status,'rebuild')
 assert.ok(Object.isFrozen(actionFor('relay.sweep').observe))
})
test('order, source boundaries and consent never inferred',()=>{
 for(const [id,[a,b]] of Object.entries(pairs)){
   const p=overlapFor(a,b)
   const c={accept:id,owner:p.proposal.owner,acceptLimits:true,allowCandidate:true}
   assert.equal(confirmedPair(a,b,c).id,id)
   assert.ok(p.proposal.shared.write.length&&p.proposal.shared.observe.length&&p.proposal.verbs.length===2)
   assert.equal(overlapFor(b,a).status,'reorder')
   assert.throws(()=>confirmedPair(b,a,c))
   assert.throws(()=>confirmedPair(a,b,{...c,acceptLimits:false}))
   assert.throws(()=>confirmedPair(a,b,{...c,owner:'drive.sweep'}))
   assert.throws(()=>confirmedPair(a,b,{...c,full:true}))
   assert.throws(()=>confirmedPair(a,b,{...c,challenge:'decision'}))
   assert.throws(()=>confirmedPair(a,b,{...c,accept:'another'}))
   if(id==='bridge')assert.throws(()=>confirmedPair(a,b,{...c,allowCandidate:false}))
   p.proposal.shared.observe.pop()
   assert.notDeepEqual(overlapFor(a,b).proposal.shared.observe,p.proposal.shared.observe)
 }
})
test('a different scene or an existing challenge is not silently replaced',()=>{
 const pair=pairs.reinvest
 const c={owner:'workshop.switch',accept:'reinvest',acceptLimits:true}
 const config={...defaults,engine:'workshop',pattern:'switch'}
 assert.throws(()=>createPairTrial(...pair,{...config,challenge:'guest'},c))
 assert.throws(()=>createPairTrial(...pair,{...config,tempo:'quick'},c))
 assert.throws(()=>createPairTrial(...pair,{...config,seed:0},c))
 assert.throws(()=>createPairTrial(...pair,{...config,engine:'idle'},c))
 assert.throws(()=>createPairTrial('deck.sweep','expedition.sweep',config,c))
 assert.throws(()=>wrapGuest(createShop)({...config,challenge:'guest'}))
 assert.throws(()=>wrapAftermath(createTown)({...config,engine:'settle',pattern:'sweep',challenge:'aftermath'}))
})
test('the same confirm upgrades both ordinary bakeries, only one on reserve',()=>{
 const {a,b}=observe('reinvest')
 assert.equal(a.tape.common,b.tape.common)
 assert.equal(a.tape.common,'A')
 assert.equal(a.tape.prior.length,b.tape.prior.length)
 assert.equal([...a.tape.prior].filter((ch,i)=>ch!==b.tape.prior[i]).length,1)
 for(const t of [a,b]){
   assert.ok(t.variant.before.baseEligible)
   assert.equal(t.ordinary.after.level,1)
   assert.equal(t.variant.final.status,'won')
 }
 assert.equal(a.variant.after.level,1)
 assert.equal(b.variant.after.level,0)
 assert.equal(b.variant.before.cash,b.variant.after.cash)
})
test('same layout, cash and population; historical work changes final result',()=>{
 const {a,b}=observe('neighbor')
 assert.equal(a.tape.common,b.tape.common)
 for(const stage of ['before','after']){
   for(const field of ['people','layout','money','cursor'])assert.equal(a.variant[stage][field],b.variant[stage][field])
 }
 assert.deepEqual([a.variant.after.spent,b.variant.after.spent],[6,8])
 assert.deepEqual([a.variant.after.status,b.variant.after.status],['won','lost'])
 for(const t of [a,b])assert.equal(t.ordinary.after.status,'won')
})
test('bridge opens only while standing on a plate, then latches after crossing',()=>{
 const {a,b}=observe('bridge')
 assert.equal(a.tape.common,b.tape.common)
 const i=a.variant.after.active
 const other=1-i
 const scene=trial('bridge')
 const before=send(scene,a.tape.prior)
 const back=before.direction===1?'L':'R'
 assert.equal(before.open[i],true)
 assert.equal(send(scene,back).open[i],false)
 scene.reset()
 send(scene,a.tape.prior+a.tape.common)
 assert.equal(send(scene,'A'+back).open[i],true)
 assert.equal(b.variant.after.bumps,1)
 assert.notEqual(b.variant.after.positions[i],b.variant.before.gates[i])
 assert.equal(b.variant.before.active,other)
 assert.equal(b.variant.final.status,'won')
})
test('no demo policy or state advances just by planning, reading or waiting',()=>{
 for(const [id,pair] of Object.entries(pairs)){
  const scene=trial(id)
  const before=scene.snapshot()
  overlapFor(...pair)
  assert.deepEqual(scene.snapshot(),before)
  const later=send(scene,'...')
  assert.equal(later.score,0)
  assert.equal(later.status,'playing')
  scene.reset()
  assert.deepEqual(scene.snapshot(),before)
 }
})

test('same coupon rule does not transfer a decision from the story to the next quest',async()=>{
 const {withConsequence}=await import('../../production/variants/consequence/index.mjs')
 const {createScene:story}=await import('../../production/forge/story/index.mjs')
 const {createScene:quest}=await import('../../production/forge/quest/index.mjs')
 const start=(factory,engine)=>withConsequence(factory)({...defaults,engine,pattern:'sweep'})
 const letter=start(story,'story'),mission=start(quest,'quest')
 const prior=mission.snapshot()
 let stage=letter.snapshot()
 const actor=stage.options[stage.selected].actor
 for(let i=0;i<2;i++){
  const choice=stage.options.findIndex(o=>o.actor===actor)
  if(choice!==stage.selected)send(letter,choice===0?'L':'R')
  stage=send(letter,'AA')
 }
 assert.equal(stage.consequence.balance,0)
 assert.equal(mission.snapshot().consequence.balance,1)
 assert.deepEqual(mission.snapshot(),prior)
 assert.equal(overlapFor('story.sweep','quest.sweep').status,'rebuild')
})
