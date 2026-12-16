// One verified local engine, one self-contained no-network editor. No remote or user JS inputs.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,dirname} from 'node:path'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const here=dirname(fileURLToPath(import.meta.url))
const template=resolve(here,'../..')
const art=resolve(process.argv[2]||resolve(template,'../燃雪山脊/output/交付/燃雪山脊-v1'))
const dest=resolve(process.argv[3]||resolve(template,'output/交付/技术对齐-1216/一山四项-赛事工坊.html'))
const digest=b=>createHash('sha256').update(b).digest('hex')
const pinned=async(f,sha)=>{
 const data=await readFile(resolve(art,f))
 assert.equal(digest(data),sha,'Input changed: '+f)
 return data
}
const packed=await pinned('联调/v1/play.json.gz','e330bd9b3603991ac6d87fd6d0fcccfdfe876c0d694204664b875fcc4695bfce')
const full=await pinned('联调/v1/full.json.gz','06621d88a0c861aa8d8084f358328a001eb3274c982703231d9853ab5d372515')
const {game_config,game_code,game_metadata}=JSON.parse(gunzipSync(packed))
assert.equal(game_metadata.game_id,'alpine-line')
assert.equal(game_code.split('window.ALPINE_EMBED=true;').length,2)
const ref=game_code.replace('window.ALPINE_EMBED=true;','window.gameConfig=window.gameConfig||'+JSON.stringify(game_config)+';')
assert.equal(digest(ref),'683f5f5967903e3202d2ebaeb5d3ac6b8744953a2070b6084bd268d5bcf9973d')
const course=JSON.parse(gunzipSync(full)).workspace.files['game/src/course.js']
assert.ok(typeof course==='string'&&course.includes('export function courseFor(')&&!/^import /m.test(course))
const assets=JSON.parse(await readFile(resolve(here,'stills.json'),'utf8'))
const posters={}
for(const k of ['ski','board','bike','wing'])posters[k]='data:image/jpeg;base64,'+(await pinned('影像/'+k+'.jpg',assets[k])).toString('base64')
const local=f=>readFile(resolve(here,f),'utf8')
const rules='const Alpine=(()=>{\n'+course.replace(/^export /gm,'')+'\nreturn {configure,courseFor,outfits,courses,baseConfig,stampKey}})()'
let html=await local('shell.html')
for(const [key,code] of Object.entries({styles:await local('studio.css'),engine:packed.toString('base64'),logic:rules,posters:JSON.stringify(posters),ui:await local('studio.js')})){
 const k='@@'+key+'@@'
 assert.equal(html.split(k).length,2)
 html=html.replace(k,()=>code)
}
assert.ok(!html.includes('workspace.files')&&!html.includes('session_version_id')&&!html.includes('@@'))
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
assert.equal(new Set(ids).size,ids.length,'Duplicate ID in editor')
assert.ok(Buffer.byteLength(html)<4_200_000)
await mkdir(dirname(dest),{recursive:true})
await writeFile(dest,html,'utf8')
console.log('工坊',Buffer.byteLength(html),digest(html))

let field=await local('field.html')
for(const [key,value] of Object.entries({poster:posters.ski,engine:packed.toString('base64'),probe:await local('field-probe.js'),tracker:await local('field.js'),hash:digest(packed)})){
 const place='@@'+key+'@@'
 assert.equal(field.split(place).length,2)
 field=field.replace(place,()=>value)
}
assert.ok(!field.includes('@@')&&Buffer.byteLength(field)<4_000_000)
await writeFile(resolve(dirname(dest),'燃雪山脊-设备复测.html'),field,'utf8')
console.log('复测',Buffer.byteLength(field),digest(field))
