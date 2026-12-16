import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {lookup} from '../../../studio/highlights/model.mjs'
import {takeOver} from '../../../studio/highlights/takeover.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {chooseFeel} from '../../../studio/forge/feel-meter.mjs'
import {createScene} from '../../../production/forge/traverse/index.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {approach,windowFor} from './lesson.mjs'

const post=lookup.get('clip-90')
const timeline=JSON.parse(await readFile(new URL('../../../studio/highlights/season13/timeline.json',import.meta.url)))
const tick=232,t=timeline[post.id],prefix=[]
let left=tick
for(const [mask,n] of t.runs){
  const count=Math.min(n,left)
  prefix.push([mask,count]);left-=count
  if(!left)break
}
assert.equal(left,0)
const cut=takeOver(createScene,post,timeline,((tick-t.firstTick)/t.stride+.5)/30)
assert.deepEqual(cut.scene.snapshot(),approach(createScene,post.config,prefix).snapshot())
const editions={}
for(const feel of ['flow','weight']){
  const recipe=structuredClone(post.recipe)
  if(feel!=='flow')recipe.options.picks[2]=chooseFeel(post.config,feel).key
  const config=readRecipe(recipe).config
  assert.deepEqual(config,{...post.config,feel})
  const point=batonKit().seal(createScene,config,prefix)
  assert.ok(point)
  editions[feel]={config,recipe,point,window:windowFor(createScene,config,prefix)}
}
export {editions,prefix,createScene}
export const portable=feel=>makePortable(editions[feel].recipe,undefined,{point:editions[feel].point})
