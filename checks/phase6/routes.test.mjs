import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,plan,compact,readRecipe} from '../../studio/forge/all.mjs'
import {sideRoute,entryKey,revise} from '../../studio/forge/refine.mjs'
import {arrangements} from '../../studio/forge/arrange.mjs'
import {previewDelta} from '../../studio/forge/route-delta.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'

// Independent public regression cohort. An invitation to swap is neither acceptance nor a first answer.
test('alternate actions differ in control rule and disclose any change of role',()=>{
  let state=1937107
  const rng=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  const count={groups:12000,offered:0,changedAction:0,roleSwap:0,differentArtOrFeel:0,edit:0,otherOrder:0}
  for(let n=0;n<count.groups;n++){
    const bag=new Set()
    while(bag.size<3)bag.add(profiles[Math.floor(rng()*profiles.length)].id)
    const ids=[...bag],list=arrangements(ids),top=list[0],alt=sideRoute(list,0)
    if(!alt)continue
    count.offered++
    const before=top.plan,other=list[alt.index],key=entryKey(other.plan,0)
    const actual=revise(other,new Map([[key,alt.key]]))
    assert.ok(actual.direct&&actual.grounded===3)
    assert.equal(actual.plan.selections[0].key,alt.key)
    assert.ok(['part','core'].includes(decisionScope(actual.plan.rows[0],actual.plan.selections[0]).kind))
    assert.deepEqual(new Set(actual.plan.ids),bag)
    assert.deepEqual(actual.plan.config,readRecipe(compact(actual.plan)).config)
    assert.equal(sideRoute(list,0,new Map([[key,alt.key]])),null)
    const details=previewDelta(top,actual)
    assert.equal(details.actionShortcut,true)
    assert.notEqual(details.kind,'references')
    assert.notEqual(details.kind,'otherRoles')
    assert.match(details.line,/→/)
    count.changedAction++
    if(alt.changed)count.edit++
    else count.otherOrder++
    if(alt.index!==0){
      count.roleSwap++
      assert.match(details.roles,/→/)
      if(details.trade.includes('同时改变'))count.differentArtOrFeel++
    }
    const again=arrangements(ids,{base:plan(before.ids,compact(before).options)})
    assert.equal(sideRoute(again,0)?.key,alt.key)
    if(n%23===0){
      const kept=arrangements(ids,{pinned:[true,false,false]})
      const proposed=sideRoute(kept,0)
      if(proposed)assert.equal(proposed.order[0],0)
    }
  }
  assert.equal(count.offered,count.changedAction)
  assert.ok(count.edit&&count.otherOrder&&count.roleSwap)
  console.log(JSON.stringify(count))
})
