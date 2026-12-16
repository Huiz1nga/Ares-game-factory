import {fileURLToPath} from 'node:url'
import {dirname,resolve,basename,join} from 'node:path'
import {lstatSync,realpathSync,readFileSync,rmSync} from 'node:fs'
import assert from 'node:assert/strict'
export const here=dirname(fileURLToPath(import.meta.url))
export const root=resolve(here,'../../..')
export const state=join(here,'state')
export function regular(path){
  const st=lstatSync(path)
  assert.ok(st.isFile()&&!st.isSymbolicLink()&&st.nlink===1&&realpathSync(path)===path)
  return readFileSync(path)
}
export function owned(dir){
  assert.equal(realpathSync(here),here)
  assert.ok(dirname(dir)===here&&(dir===state||/^practice-[a-z0-9]{6}$/i.test(basename(dir))))
  assert.ok(lstatSync(dir).isDirectory()&&realpathSync(dir)===dir)
  return dir
}
export function dropProfile(parent,dir){
  assert.ok(dirname(dir)===owned(parent)&&/^profile-[a-z0-9]{6}$/i.test(basename(dir)))
  assert.ok(realpathSync(dir)===dir&&lstatSync(dir).isDirectory())
  rmSync(dir,{recursive:true,maxRetries:8,retryDelay:250})
}
