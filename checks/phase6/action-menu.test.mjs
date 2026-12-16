import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,compact,readRecipe,plan,defaults,available,offer} from '../../studio/forge/all.mjs'
import {arrangements} from '../../studio/forge/arrange.mjs'
import {entryKey} from '../../studio/forge/refine.mjs'
import {actionCode,actionList,actionMenu,previewAction,manualAction,fillMissing,frameKeys} from '../../studio/forge/action-menu.mjs'
import {measureFeel,chooseFeel} from '../../studio/forge/feel-meter.mjs'
import {startingPoints} from '../../library/starting-points/index.mjs'
import {measureFeel as research} from './feel-choice/index.mjs'

test('all public titles keep their evidence, explicit designs and choices separate',()=>{
  let distinct=0,proposals=0,withNew=0,salvage=0
  for(const row of profiles){
    const old=row.available[0].map(actionCode),menu=actionList(row)
    const codes=new Set(menu.map(x=>x.code))
    assert.equal(menu.length,codes.size)
    assert.ok(old.every(code=>codes.has(code)),row.id)
    const add=menu.filter(x=>x.origin==='design')
    if(add.length)withNew++
    if(add.length&&!old.length)salvage++
    const options=startingPoints(row)
    for(const a of add){
      assert.ok(!old.includes(a.code))
      assert.ok(options.some(x=>x.code===a.code&&x.tag===a.extra.tag))
      assert.equal(a.value.mode,'custom')
      assert.equal(a.value.key,'~'+a.code)
      assert.equal(a.value.proof,undefined)
      assert.deepEqual(a.value.cues,[])
      proposals++
    }
    if(menu.length>1)distinct++
  }
  console.log({distinct,withNew,proposals,salvage})
  assert.ok(distinct>=2400&&withNew>=1300&&proposals>=1800&&salvage>=75)
})

test('every public title in all three slots, original order plus two rotations, no repeated titles or silent promotion',()=>{
  const n=profiles.length
  let choices=0,playable=0,sources=0,completed=0
  for(let i=0;i<n;i++){
    const ids=[0,973,2131].map(k=>profiles[(i+k)%n].id)
    const v=arrangements(ids)
    const hash=JSON.stringify(compactIfReady(v[0].plan))
    const edits=new Map(),cards=actionMenu(v,0,edits),seen=new Set()
    for(const card of cards){
      assert.equal(ids[card.slot],card.row.id)
      assert.ok(!seen.has(card.slot));seen.add(card.slot);sources++
      for(const x of card.options){
        const result=previewAction(v,edits,card,x),p=result.trial.plan
        const old=v[result.index].plan
        assert.deepEqual(p.ids,card.order.map(k=>ids[k]))
        assert.deepEqual(p.selections.slice(1),old.selections.slice(1))
        assert.equal(actionCode(p.selections[0]),x.code)
        assert.equal(p.selections[0].key,x.value.key)
        if(x.extra)assert.equal(p.selections[0].mode,'custom')
        if(p.config){
          assert.equal(actionCode(p.config),x.code)
          const again=readRecipe(compact(p))
          assert.deepEqual(again.config,p.config)
          assert.deepEqual(again.ids,p.ids)
          if(x.extra)assert.equal(again.selections[0].mode,'custom')
          playable++
        }else{
          const missing=p.missing.map(k=>[k,frameKeys[k][(i+k)%frameKeys[k].length]])
          const supplied=fillMissing(v,result,new Map(missing)).trial.plan
          assert.equal(supplied.status,'ready')
          assert.deepEqual(supplied.ids,p.ids)
          assert.deepEqual(readRecipe(compact(supplied)).config,supplied.config)
          assert.equal(actionCode(supplied.config),x.code)
          for(const [k,val] of missing){
            assert.equal(supplied.selections[k].mode,'custom')
            assert.equal(supplied.selections[k].key,'~'+val)
          }
          completed++
        }
        choices++
      }
    }
    for(const variant of v)if(!variant.levels.slice(1).includes('gap')&&actionList(variant.plan.rows[0]).length)
      assert.ok(cards.some(c=>c.slot===variant.order[0]&&!v[c.index].levels.slice(1).includes('gap')))
    assert.equal(edits.size,0)
    assert.equal(JSON.stringify(compactIfReady(v[0].plan)),hash)
  }
  function compactIfReady(p){return p.config?compact(p):[p.ids,p.options]}
  console.log({groups:n,sources,choices,playable,completed})
  assert.equal(playable+completed,choices)
  assert.ok(playable>profiles.length*4)
})

test('fixed positions, pending edits, saved choices, active challenges and ignored options',()=>{
  const ids=['H5','east-honor-of-kings','console-god-of-war-2']
  const fixed=arrangements(ids,{pinned:[true,false,false]})
  const choices=actionMenu(fixed)
  assert.equal(choices.length,1)
  assert.equal(choices[0].row.id,ids[0])
  const base=plan(ids,{...defaults,picks:['~tactics.pulse','~dusk.base','~weight.standard']})
  const versions=arrangements(ids,{base})
  const index=versions.findIndex(x=>!x.changes)
  const edit=new Map([[entryKey(base,1),'~ink.base']])
  for(const group of actionMenu(versions,index,edit)){
    assert.equal(group.index,index)
    const alt=previewAction(versions,edit,group,group.options.at(-1)).trial.plan
    assert.equal(alt.selections[1].key,'~ink.base')
    assert.equal(alt.selections[2].key,'~weight.standard')
    assert.throws(()=>previewAction(versions,edit,group,{value:{key:'~bogus'}}))
  }
  assert.equal(edit.size,1)
  assert.equal(actionMenu([]).length,0)
  assert.equal(actionMenu([{...versions[index],plan:{...base,options:{...base.options,challenge:'decision'}}}]).length,0)
})

test('compare first-input readings from all engines and keep time settings separate',async()=>{
  const base={world:'ink',difficulty:'normal',target:5,seed:42,feel:'flow'}
  let complete=0,noRead=0
  for(const engine of available){
    const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
    for(const pattern of ['sweep','pulse','switch']){
      const c={...base,engine,pattern}
      const result=measureFeel(c,createScene)
      assert.deepEqual(result,research(c,createScene))
      if(!result)continue
      assert.equal(result.options.length,3)
      for(const {feel,reading}of result.options){
        if(reading)complete++
        else noRead++
        const picked=chooseFeel({...c,tempo:'steady'},feel)
        if(feel===c.feel)assert.equal(picked,null)
        else assert.equal(offer(profiles[0],2,picked.key).tempo,'steady')
      }
    }
  }
  console.log({complete,noRead})
  assert.ok(complete>=210)
})
test('no title with an action, even on a locked order, explicit inputs can fill all three roles',()=>{
  // G6 now has a verified furnishing action. Keep the original fixture's
  // actual condition: no source action in the locked first role.
  const ids=['G5','cod-mobile-cn','east-monster-strike']
  const v=arrangements(ids,{pinned:[true,true,true]})
  assert.deepEqual(actionMenu(v),[])
  assert.equal(manualAction(v,0,'new.fake'),null)
  let count=0
  for(const engine of available)for(const pattern of ['sweep','switch','pulse']){
    const key=engine+'.'+pattern
    const g=manualAction(v,0,key)
    const pick=previewAction(v,new Map(),g,g.options[0])
    assert.deepEqual(pick.trial.plan.missing,[1,2])
    const left=fillMissing(v,pick,new Map([[2,'flow.standard']]))
    assert.deepEqual(left.trial.plan.missing,[1])
    const full=fillMissing(v,left,new Map([[1,'alpine.base']])).trial.plan
    assert.equal(full.status,'ready')
    assert.ok(full.selections.every(x=>x.mode==='custom'&&!x.proof))
    assert.equal(actionCode(full.config),key)
    assert.deepEqual(readRecipe(compact(full)).config,full.config)
    assert.deepEqual(full.ids,ids)
    assert.throws(()=>fillMissing(v,left,new Map([[2,'snap.standard']])))
    assert.throws(()=>fillMissing(v,pick,new Map([[2,'flow.bad']])))
    count++
  }
  assert.ok(count>=75)
})
