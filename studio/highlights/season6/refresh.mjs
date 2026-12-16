// 第六季调度定向重录。只替换调度素材；复验仍覆盖本季全部原片与分岔。
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {basename,dirname} from 'node:path'
import {sha} from './performance.mjs'
import {stories} from '../branches3/manifest.mjs'

const mode=process.argv.slice(2).join(' ')
assert.ok(['','--check','--record'].includes(mode),'用法 node refresh.mjs [--check|--record]')
const path=name=>fileURLToPath(new URL(name,import.meta.url))
const json=name=>JSON.parse(readFileSync(path(name)))
const hash=name=>sha(readFileSync(path(name)))
const fingerprint=data=>sha(JSON.stringify(data))
const saved=json('./preserved.json')
const production='../../../production/forge/dispatch/index.mjs',original=hash(production)
const metadata=()=>json('./reels/metadata.json').clips
const pairs=()=>json('../branches3/replays.json').pairs
function guard(){
  assert.equal(hash(production),original,'录制期间生产源码变化')
  assert.equal(hash('../../../.local/directors2/造场-别被第一眼骗了.mp4'),saved.film,'第二集成片变化')
  for(const [name,digest] of Object.entries(saved.files))assert.equal(hash('../'+name),digest,name)
  assert.equal(fingerprint(metadata().filter(c=>c.config.engine==='deduce')),saved.deduceRecords)
  const routes=pairs(),keep=routes.find(p=>p.source.config.engine==='deduce')
  assert.equal(fingerprint(keep),saved.pair57)
  assert.equal(fingerprint(stories.find(s=>s.id===keep.id)),saved.story57)
  const fork=routes.find(p=>p.source.config.engine==='dispatch')
  assert.equal(fingerprint(['a','b'].map(k=>fork.branches[k].runs)),saved.dispatchInputs)
}

guard()
const record=mode==='--record',temp=mode?mkdtempSync(path('./capture-')):null
const run=(file,...args)=>execFileSync(process.execPath,[path(file+'.mjs'),...args],{
  env:{...process.env,...(temp?{ZC_S6_TEMP:basename(temp)}:{})},windowsHide:true,stdio:'inherit'
})
try{
  if(record){
    assert.ok(Date.now()-statSync(path(production)).mtimeMs>=120000,'调度源码最近两分钟仍在改动')
    run('build','--dispatch')
    guard()
    run('../branches3/build','--dispatch')
    guard()
  }
  if(mode){
    const save=record?['--save']:[]
    run('verify','--dispatch',...save)
    if(record){run('mobile');run('board')}
    run('../branches3/verify',...save)
    if(record)run('../branches3/board')
    run('../branches3/entry','--merged',...save)
  }
  run('replay')
  run('pack',...(record?['--save']:[]))
  run('../branches3/audit',...(record?['--save']:[]))
  const updates=metadata().filter(c=>c.config.engine==='dispatch')
  assert.equal(updates.length,3)
  for(const c of updates)assert.equal(c.moduleSha256,original)
  const pair=pairs().find(p=>p.source.config.engine==='dispatch')
  assert.equal(pair.source.moduleSha256,original)
  assert.equal(pair.source.videoSha256,hash('./reels/'+pair.id+'.mp4'))
  guard()
  console.log('PASS dispatch',original,'3 originals and 1 pair')
  console.log('PASS preserved',Object.keys(saved.files).length,'files, deduce records, branch inputs, film',saved.film)
}finally{
  if(temp&&dirname(temp)===path('.').slice(0,-1)&&/^capture-[a-zA-Z0-9]+$/.test(basename(temp)))
    rmSync(temp,{recursive:true,force:true,maxRetries:3})
}
