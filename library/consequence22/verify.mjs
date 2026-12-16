// Run the host previews in separate, synchronous local Node processes so
// their ESM caches cannot contaminate each other or the unmodified source test.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const dir=fileURLToPath(new URL('./',import.meta.url))
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const run=(...args)=>{
  const p=spawnSync(process.execPath,args,{cwd:dir,stdio:'inherit',windowsHide:true})
  if(p.error)throw p.error
  assert.equal(p.status,0,args.join(' '))
}
run('build.mjs')
run('--test','evidence.test.mjs')
run('source-check.mjs')
run('source-check.mjs','--all')
run('scene-check.mjs')
run('host-check.mjs')
run('host-check.mjs','--all')
const live=read('host-menu.json'),all=read('host.json')
const {menu,added}=read('coverage.json')
assert.equal(live.entry,'candidates')
assert.equal(all.entry,'reviewCandidates')
assert.equal(menu.links,live.rows.length)
assert.equal(added.links,all.rows.length)
assert.equal(live.summary.oldStrongHeadChanged,0)
assert.equal(live.summary.replaced,0)
assert.equal(live.summary.drift,0)
assert.ok(live.rows.every(row=>row.kind!=='none'))
for(const row of live.rows){
  assert.deepEqual(row,all.rows.find(x=>x.stamp===row.stamp&&x.rule===row.rule))
}
console.log('R22 verified. This is internal simulation only.')
