// Simulate a stale author choice after changing games. Compare the actual
// output, including embedded base64 game modules, with the clean recipe.
import {sample,engines,sha} from './recipes.mjs'
import {readRecipe} from '../../../all.mjs'
import {makePortable} from '../../../../highlights/portable/index.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const forbidden=/withQuestArt|data-composition|installQuestChoices|waterwheel|quest-art-note/
function check(source){
  assert.doesNotMatch(source,forbidden)
  for(const [,data] of source.matchAll(/data:text\/javascript;base64,([a-zA-Z0-9+/=]+)/g))check(Buffer.from(data,'base64').toString('utf8'))
}
const rows=[]
const ordinary=engines.filter(k=>k!=='quest')
for(const engine of [...ordinary,...(ordinary.includes('relay')?[]:['relay'])]){
  const recipe=sample(engine==='relay'?'drive':engine)
  if(engine==='relay')recipe.options.picks[0]='~relay.switch'
  assert.equal(readRecipe(recipe).config.engine,engine)
  const base=await makePortable(recipe)
  check(base.html)
  for(const composition of ['waterwheel','station']){
    const page=await makePortable({...recipe,options:{...recipe.options,composition}})
    assert.ok(page.html===base.html&&page.filename===base.filename,engine+' / '+composition)
  }
  rows.push({engine,file:base.filename,hash:sha(base.html)})
}
console.log(rows.length,'unrelated engines,',rows.length*2,'stale selections had no effect')
if(process.argv.includes('--save'))await writeFile(new URL('evidence/isolation.json',import.meta.url),JSON.stringify(rows,null,2)+'\n',{flag:'wx'})
