import assert from 'node:assert/strict'
import test from 'node:test'
import {ae,compareChoice,token} from './pack.mjs'
import {measure,baseline,observed,compareSaved,saved} from './metrics.mjs'
import {evaluate} from './criteria.mjs'

test('AE and AG use the same source, setup and one public answer at most',()=>{
 for(const v of [baseline,observed]){
   assert.equal(v.rows.length,60)
   assert.equal(v.rows.filter(r=>r.edit!=='无').length,15)
   assert.equal(v.rows.filter(r=>['借物','借景'].includes(r.group)).length,15)
   assert.equal(v.rows.filter(r=>r.after).length,26)
 }
 assert.equal(saved.calls,86)
 assert.deepEqual(saved.ag.start,ae.start)
 assert.ok(evaluate(baseline.rows,observed.rows).every(g=>g.items.length>0))
})
test('a numerical focus key is not proof of the same choice',()=>{
 const sample=ae.scene.find(x=>x.attempt.kind==='focus')
 const probe=structuredClone(sample)
 probe.initial.focus[0].text='另一条片段'
 assert.deepEqual(sample.attempt,probe.attempt)
 assert.notEqual(token(sample),token(probe))
 assert.equal(compareChoice(sample,probe),'重列首项')
})
test('the original recipe, order, locked selections and parameters are independently checked',()=>{
 const found=observed.rows.findIndex(r=>r.last.slot)
 for(const tamper of [
   p=>p.recipe.ids.reverse(),
   p=>p.recipe.options.seed++,
   p=>p.config.target++,
   p=>p.recipe.options.picks.fill(null),
   p=>p.locked.splice(0,1),
 ]){
   const fixture=structuredClone(saved.ag),r=fixture.scene[found]
   tamper(r.consequence||r.initial)
   assert.ok(measure(fixture).report.retainFail.includes(r.id))
 }
 const record=structuredClone(saved)
 record.originalIds[0].before=null
 assert.ok(compareSaved(record).originalMissing.includes(record.originalIds[0].id))
})
test('an incomplete step cannot be counted as a successful edit',()=>{
 const item=observed.rows.find(r=>r.edit!=='无'&&!r.last.configured)
 assert.equal(item.target,null)
 assert.equal(item.retain,null)
})
test('preserve the real recorded failures and expose prompt-level contradictions separately',()=>{
 const m=compareSaved()
 assert.deepEqual(m.after.identicalAfterChoice,['26'])
 assert.ok(!m.before.identicalAfterChoice.includes('26'))
 assert.deepEqual(m.after.breaches,['19'])
 assert.deepEqual(m.after.missesAtConfirmation,['19','50'])
 assert.ok(evaluate(baseline.rows,observed.rows).find(g=>g.group==='提示复核').items.some(x=>x.state==='新暴露'))
})

