// Historical product modules are read from Git objects, never the live worktree.
import {registerHooks} from 'node:module'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {relative,sep} from 'node:path'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export const base='1f2755b41c2711a93097aed3d50fd6acddb9e1d7'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const dir=new URL('.',import.meta.url)
export const digest=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex')
export const read=name=>JSON.parse(readFileSync(new URL(name,dir),'utf8'))
export function record(name,value,create){
  assert(['pool.json','historical.json'].includes(name))
  if(create)writeFileSync(new URL(name,dir),JSON.stringify(value,null,2)+'\n',{flag:'wx'})
  assert.deepEqual(read(name),value)
}
export function git(path){
  assert(/^[a-z0-9_.\/-]+$/i.test(path)&&!path.includes('..'))
  return execFileSync('git',['--no-replace-objects','show',base+':'+path],{cwd:root,encoding:'utf8',maxBuffer:64*1024*1024})
}
export async function snapshot(){
  const hook=registerHooks({load(url,ctx,next){
    if(!url.startsWith('file:'))return next(url,ctx)
    const path=relative(root,fileURLToPath(url)).split(sep).join('/')
    assert(/^(?:checks\/phase5\/|studio\/forge\/|library\/|lab\/|fusion\/|production\/forge\/)/.test(path),'outside the historical module graph: '+path)
    return {format:'module',shortCircuit:true,source:git(path)}
  }})
  try{
    const library=await import('../../../library/database.mjs')
    const old=await import('../../../studio/forge/recipe.mjs')
    const current=await import('../../../studio/forge/extended.mjs')
    const discover=await import('../../../studio/forge/discover.mjs')
    const proof=await import('../../phase5/proof-200.mjs')
    return {library,old,current,discover,proof}
  }finally{hook.deregister()}
}
