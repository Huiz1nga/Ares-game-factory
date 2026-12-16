// 工作区集成测试。独立算法只需执行 playbook.test.mjs。
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import test from 'node:test'
import assert from 'node:assert/strict'
const fixture=JSON.parse(readFileSync(new URL('./measurements.json',import.meta.url),'utf8'))
const readOutput=script=>JSON.parse(execFileSync(process.execPath,[script],
  {cwd:new URL('.',import.meta.url),encoding:'utf8',windowsHide:true,timeout:30000}))
test('合成样本与八组对照的结果一致',()=>{
  const cards=JSON.parse(readFileSync(new URL('./contrasts.json',import.meta.url),'utf8'))
  const outputs=readOutput('examples.mjs')
  assert.deepEqual(Object.keys(outputs).sort(),cards.map(c=>c.id).sort())
  assert.deepEqual(outputs,fixture.examples)
})
test('包内测量值与当前平台公开行为一致',t=>{
  for(const file of ['studio/forge/runtime.mjs',...['drive','jump','deck'].map(e=>'production/forge/'+e+'/index.mjs')]){
    const digest=createHash('sha256').update(readFileSync(new URL('../../../'+file,import.meta.url))).digest('hex')
    if(fixture.inputSha256[file]!==digest) t.diagnostic('来源有变化，复核结果时注意版本或换行差异 '+file)
  }
  assert.deepEqual(readOutput('probe.mjs'),fixture.scene)
})
