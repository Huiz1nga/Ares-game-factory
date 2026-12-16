import test from 'node:test'
import assert from 'node:assert/strict'
import {makePortable} from './index.mjs'

const recipe={version:1,ids:['F2','west-cyberpunk-2077','F1'],options:{difficulty:'normal',seed:42,target:5}}

test('portable file keeps only the validated final configuration',async()=>{
  const result=await makePortable(recipe)
  assert.match(result.filename,/^zaochang-remix-drive-[0-9a-f]{8}\.html$/)
  assert.equal((await makePortable(recipe)).filename,result.filename)
  assert.notEqual((await makePortable({...recipe,options:{...recipe.options,target:3}})).filename,result.filename)
  assert.match(result.html,/OFFLINE REMIX/)
  assert.match(result.html,/data:text\/javascript;base64,/)
  assert.doesNotMatch(result.html,/极限竞速|赛博朋克|极品飞车/)
  assert.doesNotMatch(result.html,/https?:\/\//)
  await assert.rejects(makePortable({...recipe,ids:['F2','F2','F1']}))
  await assert.rejects(makePortable({...recipe,options:{difficulty:'wrong',seed:42,target:5}}))
})
