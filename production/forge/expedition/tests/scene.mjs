// 用同一份现版运行时单独复核短暂路过即入库的旧假设。仅对照模式改变这一常量。
import {readFile} from 'node:fs/promises'
import {createScene as current} from '../index.mjs'
import assert from 'node:assert/strict'
export const instant=process.argv.includes('--instant')
async function before(){
  const source=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  const line='const unloadFrames=48'
  assert.equal(source.split(line).length,2)
  const code=source.replace(line,'const unloadFrames=1')
  return (await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'))).createScene
}
export const createScene=instant?await before():current
