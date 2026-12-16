// 在项目根目录执行。无参数复核来源与已保存的正式交付，--check 另做媒体和浏览器验证。
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,copyFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {digest,dir,film} from './sources.mjs'
const mode=process.argv.slice(2).join(' ')
if(!['','--check','--record'].includes(mode))throw Error('用法 node rebuild.mjs [--check|--record]')
const run=(name,...args)=>execFileSync(process.execPath,[fileURLToPath(new URL(name+'.mjs',import.meta.url)),...args],
  {stdio:'inherit',windowsHide:true})
const record=mode==='--record',args=record?['--save']:[]
if(record)run('build','--record')
run('sources')
if(mode){
  run('verify',...args)
  run('return',...args)
}
const local=rel=>new URL('./'+rel,import.meta.url)
const read=name=>JSON.parse(readFileSync(local(name+'.json')))
const qa=read('checks'),back=read('return'),src=read('evidence')
assert.deepEqual(back.results.map(r=>[r.id,r.href,r.tick]),src.traces.map(r=>[r.id,r.href,r.handoffTick]))
assert.equal(qa.sha256,back.videoSha256)
assert.ok(back.watch.ended&&back.watch.seconds===src.seconds)
const caption=join(dir,'配文.txt')
if(record)copyFileSync(local('copy.txt'),caption)
if(existsSync(film)){
  assert.equal(digest(caption),digest(local('copy.txt')))
  assert.equal(digest(film),qa.sha256)
  for(const img of qa.stills)assert.equal(digest(join(dir,img.path)),img.sha256)
  for(const k of ['phone','motion'])assert.equal(digest(join(dir,k+'.jpg')),qa[k+'SheetSha256'])
  console.log('PASS local film, poster, stills, caption, source and return links')
}else console.log('本机未生成成片，可用 --record 重建。来源与已存报告一致。')
