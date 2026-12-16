import test from 'node:test'
import assert from 'node:assert/strict'
import {demo} from './demo.mjs'
import {witness,kinds} from './witness.mjs'
import {assess,shell} from './run.mjs'
import {bind,pending} from './candidate.mjs'
import {captureSequence,dryRun} from './sequence.mjs'
import {spacing} from './spacing.mjs'
import {unpack} from '../bridge/clock.mjs'

test('six independent action models, all patterns, side controls, repeated active play; nine partial transactions remain deferred',async()=>{
  const r=await demo(false)
  assert.deepEqual(r.drift,[])
  assert.equal(r.observed,18)
  assert.equal(r.transaction,9)
  assert.equal(r.deferred,9)
  for(const {c,evidence:e} of r.rows){
    assert.equal(e.credit,pending)
    assert.deepEqual(e.issues,[],c.engine+'/'+c.pattern)
    if(e.status==='deferred'){assert.ok(e.missing&&e.transaction);continue}
    assert.equal(e.screen.score,5)
    assert.equal(e.screen.status,'won')
    assert.equal(e.screen.drift.length,0)
    assert.ok(e.repeat&&e.resetReplay&&e.events.length>=5)
    assert.ok(e.controls.pattern.changed)
    assert.equal(e.controls.world.changed,0)
    assert.equal(e.controls.empty.score,0)
    const control=c.engine==='pulse'&&c.pattern==='switch'?'noDirection':'noAction'
    assert.equal(e.controls[control].score,0)
    if(c.engine==='pulse'){
      assert.equal(e.tempo,'fixed_bpm')
      assert.ok(Object.values(e.phrase.fixed).every(v=>v.unit&&!v.drift))
      assert.ok(e.phrase.distinguishes)
      assert.ok(e.phrase.late.score<5)
      if(c.pattern==='sweep')assert.ok(e.phrase.earlyRelease.score<5)
      if(c.pattern==='switch')assert.ok(e.phrase.wrongLane.score<5)
    }else if(c.tempo!=='steady')assert.ok(e.controls.noTempo.tickChanges>0)
    if(c.engine==='story')assert.ok(e.reversal.every(x=>x.valid))
    if(c.engine==='idle')assert.ok(e.queue.changed)
  }
})
test('fixed beat, post-award slowdown and activity use the shared config API exclusively',async()=>{
  const api=await shell()
  const c={engine:'pulse',tempo:'strike',world:'ink',pattern:'sweep',feel:'flow',difficulty:'normal',target:5,seed:42}
  assert.equal(api.clockRate(c,false,124),1)
  assert.equal(api.clockRate({...c,engine:'story'},true,124),.44)
  assert.equal(api.clockRate({...c,engine:'idle',tempo:'think'},false,0),.38)
  assert.equal(api.clockRate({...c,engine:'idle',tempo:'think'},true,0),1)
  const r=assess({...api,clockRate:undefined},()=>assert.fail(),c)
  assert.equal(r.status,'pending')
  assert.equal(r.issues[0].code,'missing clockRate')
})
test('independent witnesses reject an incorrect key log without altering the scene or copying a save',async()=>{
  for(const engine of ['story','pulse']){
    assert.ok(kinds.includes(engine))
    const {createScene}=await import('../../../../production/forge/'+engine+'/index.mjs')
    const s=createScene({engine,world:'neon',pattern:'pulse',feel:'snap',difficulty:'normal',seed:42,target:5})
    const w=witness(engine,s.snapshot())
    while(engine==='pulse'&&s.snapshot().next.ticksUntil>1){
      const a=s.snapshot();s.step(1/60,unpack(0));w.step(a,s.snapshot(),0)
    }
    const a=s.snapshot()
    s.step(1/60,unpack(16))
    assert.throws(()=>w.step(a,s.snapshot(),0),/confirmation|untimed/)
  }
})
test('grade extension keeps C rejection, unconfirmed source and mismatch separate',()=>{
  const config={engine:'story',world:'ink',feel:'flow',pattern:'pulse',look:'spectrum',seed:42,difficulty:'normal',target:5}
  const grade=['#223344','#776633','#bbaa66',35,50,40,-10]
  const expected=[{engine:'story',proof:{decision:'confirm'}},{look:'spectrum',grade},{feel:'flow'}]
  const original={plan:{config,status:'ready',eligible:false,claims:expected.map(()=>({mode:'rule'}))},
    issues:[{stage:'plan',code:'config_not_bound'}]}
  const returned={config:{...config,grade},selections:expected,tentative:[0]}
  const result=bind(original,returned,expected)
  assert.ok(result.bound&&result.gradeSidecar)
  assert.equal(result.credit,pending)
  assert.equal(result.roles[0].source,'confirmation_pending')
  assert.equal(original.plan.eligible,false)
  assert.equal(original.plan.config.grade,undefined)
  for(const other of [{...returned.config,grade:grade.slice(0,6)},{...returned.config,world:'dusk'}])
    assert.ok(!bind(original,{...returned,config:other},expected).bound)
  assert.ok(!bind(original,{...returned,tentative:[]},expected).bound)
  assert.ok(!bind({...original,issues:[{stage:'plan',code:'order_or_identity'}]},returned,expected).bound)
})
test('no authorization, no read or capture; empty 1000-slot ledger preserves every interruption',async()=>{
  const unexpected=()=>assert.fail('unexpected private path')
  await assert.rejects(captureSequence({expected:'1'.repeat(64),frame:'0'.repeat(64),authorize:()=>false,
    read:unexpected,storeEvidence:unexpected,open:unexpected}),/authorization missing/)
  const r=await dryRun()
  assert.equal(r.count,1000);assert.equal(r.calls,999);assert.equal(r.stored,1000);assert.equal(r.resumed,1000)
  assert.equal(r.counts.reasons['batch/orphan_claim/'],1)
  assert.equal(r.counts.reasons['worker/synthetic interruption/'],1)
  assert.equal(r.counts.source[pending],1000);assert.equal(r.credit,'not_scored')
})
test('adjacent presses tracked separately from spaced controls at real display cadence',async()=>{
  const api=await shell()
  for(const engine of ['story','idle']){
    const {createScene}=await import('../../../../production/forge/'+engine+'/index.mjs')
    const c={engine,world:'alpine',feel:'flow',pattern:'pulse',difficulty:'normal',seed:42,target:5,tempo:engine==='story'?'relaxed':'think'}
    const s=spacing(api,createScene,c)
    assert.ok(s.split)
    assert.equal(s.tight.tape.drift.length+s.spaced.tape.drift.length,0)
    if(engine==='story')assert.ok(s.spaced.events.cancelled&&!s.spaced.events.history)
    else assert.equal(s.spaced.events.bursts,1)
    if(s.merged)assert.ok(s.diff)
  }
})
test('fixed cadence story contrast compares left and right at identical display times',async()=>{
  const {fixedChoice}=await import('./choice.mjs')
  const api=await shell()
  const {createScene}=await import('../../../../production/forge/story/index.mjs')
  const c={engine:'story',world:'alpine',feel:'flow',pattern:'pulse',difficulty:'normal',seed:42,target:5,tempo:'think'}
  const v=fixedChoice(api,createScene,c,true)
  assert.ok(v.left.repeat&&v.other.repeat&&v.automatic.repeat)
  assert.ok(v.directionEffect)
  assert.ok(v.automatic.trace.wall.every(([m])=>!(m&15)))
  assert.ok(v.left.trace.wall.every(([m])=>!(m&2)))
  assert.ok(v.other.trace.wall.every(([m])=>!(m&1)))
})
