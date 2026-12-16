import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {here,vdir,root} from './closure.mjs'
export function syntheticOnly(manifest){
  const reads=[...['planner','closure','allocation'].map(k=>join(here,k+'.mjs')),
    ...['register','paired','assembly','offline'].map(k=>join(vdir,k+'.mjs')),
    ...['all','arrange'].map(k=>join(root,'studio/forge/'+k+'.mjs'))]
  const r=spawnSync(process.execPath,['--permission',...reads.map(x=>'--allow-fs-read='+x),reads[0]],
    {timeout:20000,cwd:here,windowsHide:true,encoding:'utf8',maxBuffer:300000,
      env:{SystemRoot:process.env.SystemRoot,W_SYNTHETIC:'1'}})
  if(r.status!==0)throw Error('synthetic routing failed')
  const result=JSON.parse(r.stdout)
  for(const k of ['all','arrange'])assert.equal(result.files[k],manifest.files['studio/forge/'+k+'.mjs'].hash)
  assert.equal(result.groups.length,25)
  return result.groups
}
