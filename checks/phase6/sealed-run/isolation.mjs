import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {here,owned} from './paths.mjs'
import {bind} from './inline.mjs'
import {engines} from './common.mjs'
import {modes} from './register.mjs'
// This adapter receives public *source bytes*, never the package path or a result path.
export function planner(work,sources,trio=null){
  const simulate=work===here&&trio===null?false:owned(work)!==join(here,'state')
  const files=['planner','common','register','paired','config'].map(k=>join(here,k+'.mjs'))
  const result=spawnSync(process.execPath,['--permission','--no-warnings','--experimental-vm-modules',
    '--max-old-space-size=896',...files.map(k=>'--allow-fs-read='+k),files[0]],{
    input:JSON.stringify({sources,trio,synthetic:simulate}),encoding:'utf8',maxBuffer:trio?65536:4*1024*1024,
    cwd:work,timeout:60000,windowsHide:true,env:{SystemRoot:process.env.SystemRoot},stdio:['pipe','pipe','ignore']})
  if(result.status!==0)throw Error(result.error?.code==='ETIMEDOUT'?'timeout':'no-response')
  const out=JSON.parse(result.stdout)
  if(trio){
    assert.ok(Array.isArray(out)&&out.length===3&&out.every((q,i)=>q===null||q.mode===modes[i]))
  }else{
    assert.ok(out.ids.length===(simulate?9:3341))
    for(const k of engines)bind(sources,k)
  }
  return out
}
