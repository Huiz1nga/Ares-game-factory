// 生成时只读取公开生产模块与本目录模板。默认只读核对。
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const file=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(file(name),'utf8').replace(/\r\n/g,'\n').trim()
const hash=text=>createHash('sha256').update(text).digest('hex')
function layer(name,names){
  const code=read('../'+name+'/index.mjs')
  assert.deepEqual(Array.from(code.matchAll(/^export function (\w+)/gm),m=>m[1]),names)
  return '// '+name+' · '+hash(code)+'\n'+code.replace(/^export function /gm,'function ')
}
const output=[
  '// 换个规矩。由 node build.mjs --write 生成，修改 guest.template 后重建。',
  'const guestLayers=(()=>{',
  layer('budget',['budgetFor','wrapBudget']),
  layer('consequence',['withConsequence']),
  'return {budgetFor,wrapBudget,withConsequence}\n})()',
  read('guest.template'),''
].join('\n')
assert.deepEqual(Array.from(output.matchAll(/^export function (\w+)/gm),m=>m[1]),['guestFor','wrapGuest'])
assert.doesNotMatch(output,/\b(?:import|require|fetch|document|window|WebSocket|eval|makeDriver)\b|<\/script/i)
const dest=file('index.mjs')
if(process.argv[2]==='--write')writeFileSync(dest,output,'utf8')
else if(process.argv[2]&&process.argv[2]!=='--check')throw Error('使用 --check 或 --write')
const actual=readFileSync(dest,'utf8').replace(/\r\n/g,'\n')
assert.equal(hash(actual),hash(output),'生成文件与上游或模板有差异，请先复核')
console.log('guest/index.mjs',Buffer.byteLength(actual),'bytes',hash(actual))
