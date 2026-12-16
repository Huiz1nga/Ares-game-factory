import assert from 'node:assert/strict'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {withHosts} from './hosts.mjs'
import {posts,clipFile} from '../studio/highlights/series.mjs'
import {byId} from '../studio/forge/all.mjs'
import {build} from '../games/editor/build.mjs'
import {mkdtempSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const read=p=>JSON.parse(readFileSync(p))
const manifest=read('integration/alpine/manifest.json')
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const keys=['asset_map','game_code','game_config','game_metadata','persistent_storage_config','task_plan']
const get=async(url,status=200,options={})=>{
 const r=await fetch(url,options);assert.equal(r.status,status,url)
 return Buffer.from(await r.arrayBuffer())
}
await withHosts(async({base,alpine,juice})=>{
 assert.equal((await get(base+'/health')).toString(),'zaochang-phase1')
 for(const path of ['/','/studio/','/studio/highlights/','/studio/forge/','/studio/intake/','/lab/tidebreak/play/','/studio/orchard/']){
  assert.match((await get(base+path)).toString(),/<html/i,path)
 }
 for(const path of ['/.git/config','/.env','/checks/private/coding.json','/research/private/holdout.json','/games/alpine/game/game.js','/package.json'])await get(base+path,404)
 assert.equal(new Set(posts.map(p=>p.id)).size,posts.length)
 assert.ok(posts.length>=115)
 for(const {id} of posts){
  const prefix=new URL(clipFile(id),base+'/studio/highlights/').href
  const chunk=await get(prefix+'.mp4',206,{headers:{range:'bytes=0-31'}})
  assert.equal(chunk.toString('ascii',4,8),'ftyp',id)
  assert.equal((await get(prefix+'.jpg'))[0],255,id)
 }
 for(const m of manifest.versions){
  const bytes=await get(alpine+m.path)
  assert.equal(hash(bytes),m.sha256)
  const pack=JSON.parse(gunzipSync(bytes))
  assert.deepEqual(Object.keys(pack).sort(),keys)
  assert.deepEqual(pack.game_config,m.rules)
  assert.equal(pack.game_metadata.version,m.version)
  assert.equal(hash(pack.game_code),m.gameCodeSHA256)
  for(const name of ['full.json.gz','workspace.tar.gz'])await get(alpine+m.path.replace('play.json.gz',name),404)
 }
 for(const [version,target] of [['v1',3],['v2',5]]){
  const buf=await get(juice+'snow-juice/'+version+'/play.json.gz')
  const pack=JSON.parse(gunzipSync(buf))
  assert.deepEqual(Object.keys(pack).sort(),keys);assert.equal(pack.game_config.target,target)
  await get(juice+'snow-juice/'+version+'/full.json.gz',404)
 }
 console.log('检查通过',byId.size,'条参考，',posts.length,'条视频与封面，4 个真实玩家包，2 个独立宿主')
})
const expected=read('games/editor/assets.json')
mkdirSync('.local',{recursive:true})
const out=join(mkdtempSync(resolve('.local','editor-')),'studio.html')
const built=build(undefined,out)
assert.equal(built.sha256,expected.sourceSha256)
console.log('六赛制创作室构建一致',pathToFileURL(out).href)
await import('./example.mjs')
