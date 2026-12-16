import {test} from 'node:test'
import assert from 'node:assert/strict'
import {compositionFor,withComposition,composedPlan,compositionLayer} from '../composition.mjs'
import {visualQuestion,stillPair} from '../index.mjs'
import {createScene} from '../../../../production/forge/quest/index.mjs'
import {profiles,plan,compact,readRecipe} from '../../all.mjs'

const cfg={engine:'quest',pattern:'sweep',feel:'flow',seed:734,target:5,difficulty:'normal',world:'ink'}
test('only two alternatives exist, no migration from older recipes',()=>{
  for(const engine of ['quest','story','jump'])for(const world of ['ink','neon','dusk','alpine']){
    const c={...cfg,engine,world}
    const allowed=engine==='quest'?{ink:'waterwheel',neon:'station'}[world]:undefined
    assert.equal(visualQuestion(c)?.key,allowed)
    for(const k of [null,undefined,'original','waterwheel','station',false,42,'__proto__','custom',{},['station']]){
      const t=withComposition(c,k)
      assert.equal(compositionFor(t),allowed&&k===allowed?k:'original')
      if(!allowed||k!==allowed)assert.deepEqual(t,c)
    }
  }
  assert.equal(visualQuestion(null),null)
  assert.equal(compositionFor({...cfg,world:'neon',composition:'waterwheel'}),'original')
  assert.equal(compositionFor({...cfg,world:'ink',composition:'station'}),'original')
})
test('public plan / compact / readRecipe counterexample and an explicit extension',()=>{
  for(const [world,key] of [['ink','waterwheel'],['neon','station']]){
    const chosen=[]
    for(const [slot,rule] of [q=>q.engine==='quest',q=>q.world===world,q=>q.feel==='flow'].entries()){
      const p=profiles.find(p=>!chosen.some(q=>q.id===p.id)&&p.available[slot].some(rule))
      chosen.push({id:p.id,key:p.available[slot].find(rule).key})
    }
    const sample=plan(chosen.map(c=>c.id),{picks:chosen.map(c=>c.key),seed:734})
    assert.equal(sample.status,'ready')
    const prior=compact(sample)
    const edit=composedPlan(sample,key)
    assert.equal(edit.config.composition,key)
    assert.equal(edit.options.composition,key)
    assert.deepEqual(compact(sample),prior)
    // Current public reader silently loses an unrecognised field. A controller
    // must preserve it on both the encode and the rehydration boundary.
    const pack=compact(edit)
    const payload={...pack,options:{...pack.options,composition:edit.config.composition}}
    const read=readRecipe(payload)
    console.log('current writer and reader retain field?',world,!!pack.options.composition,!!read.config.composition)
    const restored=composedPlan(read,payload.options.composition)
    assert.deepEqual(restored.config,edit.config)
    assert.deepEqual(composedPlan(restored,'original').config,sample.config)
    assert.deepEqual(composedPlan(restored,'unsupported').options,sample.options)
  }
})
test('one simulation, fixed inputs, no scoring override, no repeated draw loop',()=>{
  let simulations=0,steps=0,draws=0
  const frames=[]
  const create=c=>{
    simulations++
    const g=createScene(c)
    return {...g,step(dt,keys){steps++;g.step(dt,keys)},draw(){draws++;frames.push(g.snapshot())}}
  }
  // Emulate the two renderers with a tiny test double in Node. Actual canvas
  // draw, fallback, mobile and export checks are in the browser suite.
  const original=globalThis.OffscreenCanvas
  try{
    globalThis.OffscreenCanvas=class {getContext(){return {}}}
    const adapter=(create,unused,make)=>c=>{
      const raw=create(c),layer=make(c,{drawScene(ctx,g){g.draw(ctx);return true}})
      return {...raw,draw(ctx){layer.drawScene(ctx,raw,0)}}
    }
    const canvas={getContext:()=>({drawImage(){}})}
    const compare=stillPair(cfg,{create,decorate:adapter,selectScene:()=>({drawScene(g,s){s.draw(g);return true}})})
    for(const [i,t] of [[0,0],[1,37],[2,61],[1,37]]){
      const p=compare(canvas,canvas,i)
      assert.equal(p.tick,t)
      assert.deepEqual(frames.at(-1),frames.at(-2))
    }
    assert.deepEqual(frames.at(-1),frames[3])
    assert.equal(simulations,1);assert.equal(steps,135);assert.equal(draws,8)
  }finally{if(original)globalThis.OffscreenCanvas=original;else delete globalThis.OffscreenCanvas}
})
test('unavailable art or wrong version uses default',()=>{
  const original={drawScene(){}}
  const c=withComposition(cfg,'waterwheel')
  assert.equal(compositionLayer(c,original,()=>null),original)
  assert.equal(compositionLayer(c,original,()=>{throw Error('cache')}),original)
  assert.equal(compositionLayer(cfg,original,()=>{throw Error('unexpected')}),original)
  assert.throws(()=>composedPlan({},'station'))
})
