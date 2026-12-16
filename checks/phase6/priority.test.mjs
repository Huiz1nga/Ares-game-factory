import {test} from 'node:test'
import assert from 'node:assert/strict'
import {inspectIdea} from '../../production/authoring/plan.mjs'
import {arrangements} from '../../studio/forge/arrange.mjs'
import {presets,readRecipe,byId} from '../../studio/forge/all.mjs'
import {feed,toPath,fromParams} from '../../studio/highlights/model.mjs'
import {editsFor} from '../../studio/highlights/quick-edits.mjs'
import {changed} from '../../studio/highlights/share/index.mjs'
const ids=presets.jump
const brief=(extra={})=>({version:1,references:ids,allocation:'suggest',...extra})
test('explicit play source stays put across either choice; unrestricted still has all six',()=>{
  assert.equal(arrangements(ids).length,6)
  assert.equal(arrangements(ids,{playSource:'not-here'}).length,0)
  for(const [i,id] of ids.entries()){
    const list=arrangements(ids,{playSource:id})
    assert.equal(list.length,2)
    assert.equal(new Set(list.map(x=>x.order.join(''))).size,2)
    for(const a of list){
      assert.equal(a.order[0],i)
      assert.equal(a.plan.ids[0],id)
      assert.deepEqual([...a.plan.ids].sort(),[...ids].sort())
    }
    for(const raw of [id,byId.get(id).title]){
      const {report}=inspectIdea(brief({playSource:raw}))
      assert.equal(report.playSource.id,id);assert.equal(report.playSource.explicit,true)
      assert.equal(report.rows[0].id,id)
      if(report.alternate)assert.equal(report.alternate.order[0],id)
      assert.deepEqual(report.original,ids)
    }
  }
})
test('incompatible or malformed choices cannot silently fall back',()=>{
  for(const raw of ['H5',false,88,[],null,'没有这款游戏X6']){
    assert.throws(()=>inspectIdea(brief({playSource:raw})))
  }
  assert.throws(()=>inspectIdea(brief({playSource:ids[1],allocation:'fixed'})))
  assert.throws(()=>inspectIdea({version:1,playSource:'A3',prompt:'攀登'}))
  assert.equal(inspectIdea(brief()).report.playSource,undefined)
})
test('every featured clip provides two distinct single edits with its original three references',()=>{
  const keys=new Set(),totals={}
  assert.ok(feed.length>=91)
  for(const clip of feed){
    const actions=editsFor(clip)
    assert.equal(actions.length,2)
    for(const a of actions){
      assert.ok(!keys.has(a.key));keys.add(a.key)
      const p=readRecipe(a.recipe)
      assert.deepEqual(p.ids,readRecipe(clip.recipe).ids)
      const label=changed(clip.recipe,a.recipe)
      assert.equal(label.length,1)
      totals[label[0]]=(totals[label[0]]??0)+1
      const href=new URL(toPath(a.recipe,clip.id),'http://localhost/')
      assert.equal(href.pathname,'/studio/forge/')
      const decoded=fromParams(href.searchParams)
      assert.equal(decoded.postId,clip.id)
      assert.deepEqual(readRecipe(decoded.recipe).config,p.config)
    }
  }
  assert.equal(keys.size,feed.length*2)
  console.log('one-change distribution',totals)
})
