import test from 'node:test'
import assert from 'node:assert/strict'
import {fieldPack} from './field.mjs'

test('Golden Field Parabox player is inline and declares no storage',async()=>{
  const pack=await fieldPack()
  assert.deepEqual(Object.keys(pack).sort(),['asset_map','game_code','game_config','game_metadata','persistent_storage_config','task_plan'])
  assert.deepEqual(pack.game_config,{route:0,hp:100})
  assert.deepEqual(pack.persistent_storage_config,{namespace:'zaochang.golden-field',maxBytes:0,fields:[]})
  assert.equal(pack.game_metadata.game_id,'golden-field')
  assert.equal(pack.game_metadata.version,'1.5.0')
  assert.match(pack.game_code,/window\.run=kind/)
  assert.match(pack.game_code,/type:'ZAOCHANG_'\+name/)
  for(const event of ['READY','STARTED','PAUSED','END'])assert.ok(pack.game_code.includes('"'+event+'"'),event)
  assert.doesNotMatch(pack.game_code,/href="(Tidebreak|Stacks)[.]html"/)
  assert.match(pack.game_code,/ZAOCHANG_DISPOSE/)
  assert.doesNotMatch(pack.game_code,/<script[^>]+src=|<link[^>]+stylesheet/i)
})
