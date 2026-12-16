import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {profiles,byId,plan,parseIdea,presets,compact} from '../../studio/forge/extended.mjs'
import {byId as baseline} from '../../studio/forge/recipe.mjs'
import {makeDraw} from '../../studio/forge/discover.mjs'
import {feed,remixChoices,changed,fromParams,toPath,signature} from '../../studio/highlights/model.mjs'
import {takeOver} from '../../studio/highlights/takeover.mjs'
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
const timeline=Object.assign({},...[...new Set(feed.map(r=>r.base))].map(base=>read('../../studio/highlights/'+base+'timeline.json')))
test('五类玩法适用范围与同一批全库盲抽分开计算',()=>{
  assert.equal(byId.size,320)
  assert.equal(profiles.filter(r=>r.engine).length,244)
  assert.equal(profiles.filter(r=>r.orchard).length,26)
  const {rows}=read('../phase5/first-draw.json')
  const count=m=>rows.filter(r=>r.ids.every(id=>m.has(id))&&m.get(r.ids[0]).engine).length
  assert.equal(rows.length,100)
  assert.equal(count(baseline),1);assert.equal(count(byId),1)
  const draw=makeDraw(profiles),kinds=new Set(),combos=new Set()
  let n=35
  for(let i=0;i<3000;i++){
    const ids=draw(()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296))
    assert.equal(new Set(ids).size,3)
    const p=plan(ids)
    assert.equal(p.status,'ready')
    kinds.add(p.config.engine)
    combos.add([p.config.engine,p.config.pattern,p.config.world,p.config.feel].join('/'))
  }
  assert.equal(kinds.size,5)
  console.log('weighted matching only',combos.size,'distinct configurations in 3000 draws')
})
test('输入原话，三参考分别落实，采收原型不会被当作主玩法',()=>{
  for(const [kind,text] of [['traverse','水墨，第三人称探索，平顺'],['survive','水墨，躲怪生存，平顺']]){
    const {ids}=parseIdea(text),{config:c}=plan(ids)
    assert.deepEqual([c.engine,c.world,c.feel],[kind,'ink','flow'])
    assert.equal(plan([ids[0],ids[0],ids[2]]).status,'blocked')
    assert.equal(plan(ids,{target:1}).status,'blocked')
    const source=compact(plan(presets[kind]))
    const url=new URL(toPath(source,'clip-01'),'https://local.invalid')
    assert.deepEqual(fromParams(url.searchParams).recipe,source)
  }
  assert.ok(!plan(['east-immortal-life','SKY','F1']).config)
})
test('所有季接手起点与末帧、拒绝错片、每局五个独立改版',async()=>{
  let edits=0
  for(const p of feed){
    const {createScene}=await import('../../production/forge/'+p.config.engine+'/index.mjs')
    const spec=timeline[p.id]
    assert.equal(signature(p.recipe),spec.sig)
    assert.equal(takeOver(createScene,p,timeline,0).tick,spec.firstTick)
    assert.equal(takeOver(createScene,p,timeline,spec.frames/30).tick,spec.lastTick)
    assert.throws(()=>takeOver(createScene,p,{[p.id]:{...spec,sig:'changed'}},0))
    for(const role of ['world','feel']){
      for(const next of remixChoices(p.recipe,role)){
        assert.deepEqual(changed(p.recipe,next.recipe),[role==='world'?'画面':'手感'])
        edits++
      }
    }
  }
  assert.ok(feed.length>=30)
  assert.equal(edits,feed.length*5)
})
