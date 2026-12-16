// Simulate an explicit manual choice with the existing author tool. Nothing is saved.
// Only tests a short interaction. It does not assert direct source equivalence or a win.
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {byId,offer,plan,compact,readRecipe} from '../../studio/forge/all.mjs'
import {createScene as dispatch} from '../../production/forge/dispatch/index.mjs'
import {createScene as deduce} from '../../production/forge/deduce/index.mjs'
import {inferMechanisms} from './index.mjs'
import {sha} from './cohort.mjs'
const factories={dispatch,deduce}
const observed=[]
for(const r of records){
  if(!r.summary)continue
  for(const c of inferMechanisms(r.summary).candidates){
    const key=c.mechanism
    if(!Object.hasOwn(factories,key))continue
    const ids=[r.id]
    for(const i of [1,2])ids.push(records.find(o=>!ids.includes(o.id)&&offer(byId.get(o.id),i)?.proof.decision==='pass').id)
    const base=plan(ids)
    const explicit=plan(ids,{picks:['~'+key+'.switch',null,null]})
    assert.equal(explicit.coverage,'custom')
    assert.equal(explicit.selections[0].rule,'author-design')
    const {config}=readRecipe(compact(explicit))
    const scene=factories[key](config)
    const start=scene.snapshot()
    const idle=n=>{for(let i=0;i<n;i++)scene.step(1/60,{})}
    scene.step(1/60,{left:true})
    idle(24)
    scene.step(1/60,{action:true})
    idle(25)
    const finish=scene.snapshot()
    assert.notEqual(start.selected,finish.selected)
    if(key==='dispatch'){
      assert.equal(finish.dispatches,start.dispatches+1)
      assert.equal(finish.available,start.available-1)
    }else assert.ok(finish.errors>start.errors||finish.proof[0]!==start.proof[0])
    scene.reset()
    assert.deepEqual(scene.snapshot(),start)
    assert.deepEqual(plan(ids).config,base.config)
    observed.push({ref:sha(r.id).slice(0,12),route:key+'.switch',before:start.selected,after:finish.selected,
      status:finish.status,score:finish.score,dispatches:finish.dispatches,available:finish.available,
      proof:finish.proof,errors:finish.errors,hint:finish.prompt||finish.hint})
  }
}
console.log(JSON.stringify({ticks:51,actions:['left','idle 24','action','idle 25'],observed},null,2))
