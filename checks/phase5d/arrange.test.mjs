import test from 'node:test'
import assert from 'node:assert/strict'
import {arrangements,pinEdits,quality,compareQuality,permutations} from '../../studio/forge/arrange.mjs'
import {plan,profiles,presets,compact,readRecipe} from '../../studio/forge/all.mjs'
import {unassigned} from '../../studio/forge/picker.mjs'
import {boardStep,paired,observation} from '../../studio/forge/compare.mjs'
import {createScene} from '../../production/forge/logic/index.mjs'
const group=['H5','A3','SKY']
test('unassigned title lookup accepts aliases and exact non-play entries',()=>{
  assert.equal(unassigned('LoL')[0].id,'H5')
  assert.equal(unassigned('光遇')[0].id,'SKY')
  assert.equal(unassigned('Hollow Knight')[0].id,'A3')
  assert.equal(unassigned('光遇',{exclude:group}).length,0)
  assert.equal(unassigned('').length,profiles.length)
  assert.equal(unassigned('无此游戏9434818753').length,0)
})
test('a preview takes priority over more grounded clues that still leave a hole',()=>{
  const good=quality(['idea','idea','idea'],permutations[4],'analogy')
  const gap=quality(['grounded','grounded','gap'],permutations[0],'core')
  assert.ok(compareQuality(good,gap)<0)
  for(const invalid of [null,['A3'],['A3','H5','A3'],['unknown','A3','H5']])assert.deepEqual(arrangements(invalid),[])
  const p=plan(group)
  assert.equal(p.status,'blocked')
  const top=arrangements(group)[0]
  assert.equal(top.direct,true)
  assert.equal(top.grounded,3)
  assert.deepEqual(arrangements(group,{pinned:[true,false,false]}).map(r=>r.direct),[false,false])
  assert.equal(arrangements(group,{pinned:[true,true,false]}).length,1)
})
test('all 3341 catalogue rows in every source position, no dropped or invented role, no silent author answer',()=>{
  let count=0
  for(let i=0;i<profiles.length;i++){
    const ids=[0,1,2].map(k=>profiles[(i+k*1069)%profiles.length].id)
    const candidates=arrangements(ids)
    assert.equal(candidates.length,6)
    assert.equal(new Set(candidates.map(v=>v.order.join(''))).size,6)
    const original=candidates.find(v=>!v.changes)
    assert.deepEqual(compact(original.plan),compact(plan(ids)))
    for(const item of candidates){
      assert.deepEqual(item.order.map(k=>ids[k]),item.plan.ids)
      assert.equal(item.mine,0)
      assert.ok(!item.plan.options.picks)
      assert.ok(compareQuality(candidates[0],item)<=0)
      if(item.direct)assert.deepEqual(readRecipe(compact(item.plan)).config,item.plan.config)
    }
    if(original.direct)assert.ok(candidates[0].direct)
    count+=candidates.length
  }
  assert.equal(count,6*profiles.length)
})
test('manual edits and an extra challenge remain fixed until an explicit unlock',()=>{
  const base=plan(presets.workshop,{seed:997,target:7,difficulty:'hard',challenge:'decision',picks:[null,null,'~weight.standard']})
  const locked=pinEdits(base),start=JSON.stringify(base)
  assert.deepEqual(locked,[true,false,true])
  const keep=arrangements(base.ids,{base,pinned:locked})
  assert.equal(keep.length,1)
  assert.deepEqual(compact(keep[0].plan),compact(base))
  for(const item of arrangements(base.ids,{base})){
    const {options}=item.plan
    assert.deepEqual([options.seed,options.target,options.difficulty],[997,7,'hard'])
    assert.equal(options.challenge,item.order[0]?undefined:'decision')
    assert.equal(item.lost.includes(0),item.order[0]!==0)
    assert.equal(item.lost.includes(2),item.order[2]!==2)
    assert.equal(item.plan.selections[2].mode==='custom',item.order[2]===2)
  }
  assert.equal(JSON.stringify(base),start)
})
test('single-step time is a separate observed stop, not a different board outcome',()=>{
  let observed=0,equal=0
  for(const pattern of ['sweep','switch','pulse'])for(const seed of [1,33,42,287,3029,9999])
  for(const tempo of ['steady','watch','think','relaxed','quick','strike'])for(const feel of ['flow','snap','weight']){
    const a={engine:'logic',world:'ink',difficulty:'normal',target:5,pattern,seed,tempo,feel}
    const b={...a,feel:feel==='flow'?'snap':'flow',tempo:'steady'}
    const t=boardStep(createScene,a,b)
    assert.ok(t)
    let frames=0
    while(t.step())frames++
    assert.ok(frames<69)
    assert.ok(t.sameEnd)
    const [x,y]=t.sides
    assert.equal(x.s.turn,1)
    assert.equal(y.s.turn,1)
    assert.equal(x.s.player,y.s.player)
    assert.ok(Number.isInteger(x.stopped)&&Number.isInteger(y.stopped))
    assert.match(observation(t,2),/同一格/)
    if(x.stopped===y.stopped)equal++
    else observed++
  }
  assert.equal(observed+equal,324)
  const a={engine:'logic',world:'neon',pattern:'pulse',target:5,seed:42,feel:'weight',tempo:'think',difficulty:'normal'}
  const b={...a,feel:'flow',tempo:undefined}
  const test=paired(createScene,a,b,2)
  while(test.step()){}
  assert.equal(test.first,null)
  assert.equal(test.timingOnly,true)
  const detail=boardStep(createScene,a,b)
  while(detail.step()){}
  assert.match(observation(detail,2),/433 毫秒/)
})
