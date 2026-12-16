import {profiles,readRecipe,available} from '../../../all.mjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const engines=Array.from(available)
export const sha=s=>createHash('sha256').update(s).digest('hex')
export function sample(engine,world='ink',composition){
  const picks=[]
  for(const [i,match] of [
    v=>v.engine===engine&&(engine!=='quest'||v.pattern==='switch'),
    v=>v.world===world&&v.grade&&v.look!=='spectrum',
    v=>v.feel==='flow'&&v.tempo
  ].entries()){
    const r=profiles.find(p=>!picks.some(x=>x.id===p.id)&&p.available[i].some(match))
    assert.ok(r,'No eligible local option '+engine+'/'+i)
    picks.push({id:r.id,key:r.available[i].find(match).key})
  }
  const recipe={version:1,ids:picks.map(item=>item.id),options:{picks:picks.map(item=>item.key),seed:8321,target:7,difficulty:'hard'}}
  if(engine==='quest')recipe.options.challenge='decision'
  if(composition)recipe.options.composition=composition
  assert.equal(readRecipe(recipe).config.engine,engine)
  return recipe
}
