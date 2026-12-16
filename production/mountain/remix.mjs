// Restore an audited project archive, apply only a creator configuration and invoke that project's own packer.
// No dynamic code from the settings file. The exact original full package must match the reviewed v1 digest.
import {createHash} from 'node:crypto'
import {readFile,mkdir,writeFile,lstat,mkdtemp,realpath} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {dirname,resolve,relative,isAbsolute,join} from 'node:path'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const here=fileURLToPath(import.meta.url)
const dir=dirname(here),project=resolve(dir,'../..')
const bundled=existsSync(resolve(dir,'versions/alpine-line/v1/full.json.gz'))
const alpine=resolve(process.env.ALPINE_BUILD_ROOT||(bundled?resolve(dir,'build-root'):resolve(project,'../燃雪山脊')))
const base=resolve(process.env.ALPINE_V1_DIR||(bundled?resolve(dir,'versions/alpine-line/v1'):resolve(alpine,'output/交付/燃雪山脊-v1/联调/v1')))
const digest=d=>createHash('sha256').update(d).digest('hex')
const pinned='06621d88a0c861aa8d8084f358328a001eb3274c982703231d9853ab5d372515'
const player='e330bd9b3603991ac6d87fd6d0fcccfdfe876c0d694204664b875fcc4695bfce'
const optKeys=['course','gateWidth','scene','speed','sport','target']
const sameKeys=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&JSON.stringify(Object.keys(obj).sort())===JSON.stringify(keys)
export async function readOptions(file){
 assert.ok((await lstat(file)).isFile()&&(await lstat(file)).size<=2048,'需要不超过 2 KiB 的普通设置文件')
 const value=JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''))
 assert.ok(sameKeys(value,optKeys),'设置需要恰好六个字段')
 const {course,sport,scene,speed,gateWidth,target}=value
 assert.ok(['summit','dash','skyline','glide','free'].includes(course)&&['ski','board','bike'].includes(sport)&&['sunset','blue'].includes(scene),'无效路线、装备或光照')
 for(const [n,min,max] of [[speed,12,36],[gateWidth,6,16],[target,4,24]])assert.ok(Number.isInteger(n)&&n>=min&&n<=max,'数值越界或格式错误')
 return {course,sport,speed,gateWidth,target,scene}
}
async function source(){
 const zip=await readFile(join(base,'full.json.gz'))
 assert.equal(digest(zip),pinned,'未经核对的工作区，拒绝执行')
 const original=JSON.parse(gunzipSync(zip))
 const map=original.workspace.files
 assert.equal(Object.keys(map).length,45)
 assert.equal(original.session_version_id,'alpine-line@v1')
 return original
}
async function restore(original,root){
 for(const [relativePath,payload] of Object.entries(original.workspace.files)){
   const f=resolve(root,relativePath),rel=relative(root,f)
   assert.ok(!isAbsolute(rel)&&!rel.startsWith('..')&&rel,'invalid path')
   const bytes=typeof payload==='string'?Buffer.from(payload):Buffer.from(payload.data,'base64')
   await mkdir(dirname(f),{recursive:true})
   await writeFile(f,bytes,{flag:'wx'})
 }
}
const getModule=(root,file)=>import(pathToFileURL(join(root,file)))
async function compare(dirA,dirB){
 for(const file of ['play.json.gz','full.json.gz','workspace.tar.gz']){
   const [a,b]=await Promise.all([readFile(join(dirA,file)),readFile(join(dirB,file))])
   assert.equal(digest(a),digest(b),file+' 重建字节不同')
 }
}
export async function derive(file,destination,exportFile){
 const options=await readOptions(file)
 const orig=await source()
 const version='remix-'+digest(JSON.stringify(options)).slice(0,16)
 const dir=join(resolve(destination),version)
 if(!existsSync(join(alpine,'node_modules','esbuild')))throw Error('请先按联调说明准备 build-root 下的 esbuild 依赖。')
 const qa=join(alpine,'qa')
 await mkdir(qa,{recursive:true})
 const root=await mkdtemp(join(qa,'mountain-remix-'))
 await restore(orig,root)
 const {configure,stampKey}=await getModule(root,'game/src/course.js')
 assert.deepEqual(configure(options),options)
 const {distribute}=await getModule(root,'tools/distribute.mjs')
 const {renderHTML}=await getModule(root,'tools/build.mjs')
 const settings=JSON.stringify(options,null,2)+'\n'
 const f=join(root,'game/game_config.json')
 await writeFile(f,settings)
 const html=await renderHTML()
 const standalone=digest(html)
 if(exportFile)assert.equal(standalone,digest(await readFile(exportFile)),'工坊导出和离线源码复建不同')
 const candidate=join(root,'generated')
 const stats=await distribute({dir:candidate,version})
 const newfull=JSON.parse(gunzipSync(await readFile(join(candidate,'full.json.gz'))))
 const play=JSON.parse(gunzipSync(await readFile(join(candidate,'play.json.gz'))))
 assert.equal(newfull.session_version_id,'alpine-line@'+version)
 assert.deepEqual(newfull.game_config,options)
 assert.equal(newfull.game_code===orig.game_code,true)
 assert.equal(newfull.workspace.files['game/game_config.json'],settings)
 const changed=Object.keys(orig.workspace.files).filter(k=>JSON.stringify(newfull.workspace.files[k])!==JSON.stringify(orig.workspace.files[k]))
 assert.ok(changed.every(k=>k==='game/game_config.json'))
 for(const key of Object.keys(play))assert.equal(JSON.stringify(play[key])===JSON.stringify(newfull[key]),true,key)
 assert.ok(play.persistent_storage_config.fields.includes(stampKey(options)+'.times'))
 const result=spawnSync(process.execPath,['--test','checks/rules.test.mjs','checks/ranking.test.mjs','checks/pack.test.mjs'],{cwd:root,encoding:'utf-8',maxBuffer:1024*1024,timeout:110000})
 await writeFile(join(root,'acceptance.txt'),result.stdout+result.stderr)
 if(result.status!==0)throw Error((result.stdout+result.stderr).slice(-1340)+'\n'+root)
 const put=await distribute({dir,version})
 await compare(candidate,dir)
 const repeated=await distribute({dir,version})
 assert.ok(repeated.reused)
 const alt=join(root,'receipt-check')
 await mkdir(alt)
 // Independent rehydration from the new package, rebuilding the three files on their own.
 await restore(newfull,alt)
 const reloaded=await getModule(alt,'tools/distribute.mjs')
 await reloaded.distribute({dir:join(alt,'rebuilt'),version})
 await compare(dir,join(alt,'rebuilt'))
 assert.equal(digest(await readFile(join(base,'full.json.gz'))),pinned)
 assert.equal(digest(await readFile(join(base,'play.json.gz'))),player)
 const proof={parent:orig.session_version_id,parentFullSha:pinned,version:newfull.session_version_id,ruleKey:stampKey(options),config:options,sourceFileCount:stats.sourceCount,changed,standalone,matchedEditor:!!exportFile,gameCodeSha256:stats.gameCodeSha256,sameEngine:true,tests:result.stdout.split(/\r?\n/).filter(s=>/ (?:tests|pass|fail|skipped) \d+$/.test(s)),sourceOnlyRebuild:true,files:stats.files}
 return {dir:await realpath(dir),qaRoot:root,proof,alreadyBuilt:put.reused}
}
if(process.argv[1]&&resolve(process.argv[1])===here){
 const [file,destination,exportFile,extra]=process.argv.slice(2)
 if(!file||!destination||extra)throw Error('node production/mountain/remix.mjs <设置.json> <版本目录> [工坊导出.html]')
 const r=await derive(file,destination,exportFile)
 console.log(JSON.stringify(r,null,2))
}
