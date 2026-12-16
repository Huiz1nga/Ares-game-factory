// The child sees only synthetic fixtures and allowlisted public routing files.
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {here} from './offline.mjs'
import assert from 'node:assert/strict'
if(process.argv.length!==2)throw Error('no external input')
const entry=join(here,'limited.mjs')
const files=['limited','offline','assembly','paired','register'].map(k=>join(here,k+'.mjs'))
for(const k of ['arrange','all'])files.push(join(here,'../../../studio/forge/'+k+'.mjs'))
const res=spawnSync(process.execPath,['--permission',...files.map(x=>'--allow-fs-read='+x),entry],{
  cwd:here,env:{SystemRoot:process.env.SystemRoot},encoding:'utf8',timeout:15000,windowsHide:true})
assert.equal(res.status,0,res.stderr?.slice(0,420))
console.log(res.stdout.trim())

