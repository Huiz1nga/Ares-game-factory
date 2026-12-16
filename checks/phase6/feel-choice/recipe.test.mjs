import {test} from 'node:test'
import assert from 'node:assert/strict'
import {plan,profiles,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {comparable} from '../../../studio/forge/compare.mjs'
import {manualRecipe} from './index.mjs'
import {engines,tiers} from './scenes.mjs'

test('25 类 × 3 档，手选只换第三槽，真实配方重读仍标为自己的设计',()=>{
  const ids=[]
  for(let slot=0;slot<3;slot++)ids.push(profiles.find(r=>!ids.includes(r.id)&&r.available[slot].length).id)
  for (const engine of engines)for (const feel of tiers){
    const old=plan(ids,{picks:['~'+engine+'.switch',null,'~flow.watch'],seed:9256,target:3,difficulty:'easy'})
    assert.equal(old.status,'ready')
    const current=compact(old),copy=structuredClone(current)
    const proposal=manualRecipe(current,old.config,feel)
    assert.deepEqual(current,copy)
    if(feel==='flow'){
      assert.equal(proposal,null)
      continue
    }
    const next=readRecipe(JSON.parse(JSON.stringify(proposal)))
    assert.deepEqual(next.ids,old.ids)
    assert.deepEqual(next.config,{...old.config,feel})
    assert.deepEqual(next.selections.slice(0,2),old.selections.slice(0,2))
    assert.equal(next.selections[2].mode,'custom')
    assert.equal(next.selections[2].origin,'自己设计')
    assert.equal(comparable(old.config,next.config,2),true)
  }
})

