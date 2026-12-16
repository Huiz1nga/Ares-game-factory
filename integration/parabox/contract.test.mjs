import {test} from 'node:test'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {catalog,allowManifest,validateConfig,acceptEvent,describe} from './catalog.mjs'
import {inspect,sha} from './verify.mjs'

const [alpine,race,mech]=catalog
const player={game_code:'<!doctype html><html><head></head><body><script>window.run=function(){}</script></body></html>',
  asset_map:{},task_plan:{},persistent_storage_config:{maxBytes:0,fields:[]},
  game_metadata:{game_id:race.id,version:race.version},game_config:{acceleration:11,trafficSpeed:12,goal:4}}
const bytes=gzipSync(JSON.stringify(player))
const m=describe(race,sha(bytes))
test('Match release, adapter, version, path and explicit capabilities',()=>{
  allowManifest(race,m)
  for(const bad of [{...m,capabilities:['save']},{...m,gameId:'alice'}, {...m,adapter:'echo-crash@2'},
    {...m,artifact:{...m.artifact,path:'../play.json.gz'}},{...m,releaseId:'next'},{...m,saveSchema:'demo@1'}])
    assert.throws(()=>allowManifest(race,bad))
  assert.throws(()=>allowManifest(alpine,m))
})
test('Reject bad digests, corrupt streams, extra payload fields and unvalidated versions',()=>{
  const schema=()=>true
  assert.equal(inspect(race,m,bytes,schema).bytes,bytes.length)
  assert.throws(()=>inspect(race,m,bytes,()=>false))
  assert.throws(()=>inspect(race,m,Buffer.from('mismatch'),schema),/散列/)
  for(const data of [Buffer.from('not gzip'),gzipSync(JSON.stringify({...player,workspace:{}})),
      gzipSync(JSON.stringify({...player,game_metadata:{...player.game_metadata,version:'0'}})),
      gzipSync(Buffer.alloc(13*1024*1024))])
    assert.throws(()=>inspect(race,describe(race,sha(data)),data,schema))
})
test('Reject unsupported combinations, unknown tuning and invalid health',()=>{
  const ski={course:'free',speed:16,sport:'mtb',target:12,scene:'blue',gateWidth:9}
  validateConfig(alpine.id,ski)
  assert.throws(()=>validateConfig(alpine.id,{...ski,course:'tour'}))
  assert.throws(()=>validateConfig(alpine.id,{...ski,unknown:1}))
  assert.throws(()=>validateConfig(race.id,{...player.game_config,goal:41}))
  assert.throws(()=>validateConfig(mech.id,{hp:777,route:0}))
  assert.throws(()=>validateConfig(mech.id,{hp:100,route:2}))
})
test('Reject wrong game events, malformed pauses and invalid results',()=>{
  const pause={type:'ZAOCHANG_PAUSED',slug:race.id,paused:true}
  assert.equal(acceptEvent(race,pause),'PAUSED')
  for(const msg of [{...pause,slug:alpine.id},{...pause,paused:1},{...pause,type:'ZAOCHANG_END',win:true,score:NaN,timeMs:2},
      {...pause,type:'READY'},null])assert.equal(acceptEvent(race,msg),null)
})
