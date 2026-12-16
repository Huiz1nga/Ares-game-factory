// Public fixtures only. No case file, pool, external package, entropy or authorization flags.
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {here} from './offline.mjs'
import {load} from './analyze.mjs'
import assert from 'node:assert/strict'
if(process.argv.length!==2)throw Error('no arguments allowed')
const files=[]
function run(entry,args=[],n=-1){
  const r=spawnSync(process.execPath,[join(here,entry+'.mjs'),...args],{
    cwd:here,windowsHide:true,encoding:'utf8',maxBuffer:2e6,env:{SystemRoot:process.env.SystemRoot,ProgramFiles:process.env.ProgramFiles}})
  if(n===-1){
    if(r.status!==0)throw Error('failed '+entry)
    console.log(r.stdout.trim())
    return
  }
  const pattern=/\b(?:public|duration|guided|discrete)-[0-9a-f]{16}\.json\b/
  // The deterministic supplemental programs use exclusive file creation. An identical
  // content-addressed result may already exist, but a different or damaged one must fail.
  const exists=r.status===1&&/EEXIST: file already exists/.test(r.stderr)
  if(r.status!==0&&!exists)throw Error('failed '+entry)
  const path=(exists?r.stderr:r.stdout).match(pattern)?.[0]
  assert.ok(path)
  load(path,n)
  console.log(exists?'same digest retained':'new public record',path)
  files.push(path)
}
run('isolation')
run('allocation')
for(const [i,k] of ['exercise','duration','guided','discrete'].entries())run(k,[],i)
run('analyze',files)

