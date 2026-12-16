// 仅可选读取已登记的本地组件正文，不启动生产组件。
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const bridge=JSON.parse(readFileSync(new URL('bridge.json',import.meta.url),'utf8'))
const allowed=new Set(["circuit","collect","deck","deduce","dispatch","drive","idle","jump","logic","merge","pulse","quest","settle","story","traverse","workshop"])
for (const row of bridge.rows){
  if(row.fit==='none'){assert.equal(row.path,null);continue}
  assert.ok(allowed.delete(row.engine))
  assert.equal(row.path,'production/forge/'+row.engine+'/index.mjs')
  const buf=readFileSync(new URL('../../../'+row.path,import.meta.url))
  assert.equal(createHash('sha256').update(buf).digest('hex'),row.sha256,row.engine+' 已变更，请重新确认适用范围')
  const lines=buf.toString('utf8').split(/\r?\n/)
  for(const range of row.ranges){
    const [first,last]=range.split('-').map(Number)
    assert.ok(first>0&&first<=last&&last<=lines.length)
  }
  const [first,last]=row.ranges.at(-1).split('-').map(Number)
  const snapshot=lines.slice(first-1,last).join('\n')
  for(const key of row.fields)assert.ok(snapshot.includes(key),row.engine+' '+key)
}
assert.equal(allowed.size,0)
console.log('16 份本地入口的哈希、行段与字段名称一致，未执行组件')
