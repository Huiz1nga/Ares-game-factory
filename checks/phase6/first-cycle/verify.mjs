// Read only the public AD screenshots and our own downloaded bytes. No navigation or game execution.
import {readFileSync,realpathSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const base=dirname(fileURLToPath(import.meta.url))
const manifest=JSON.parse(readFileSync(join(base,'files.json'),'utf8'))
assert.equal(manifest.screens.length,42)
assert.equal(manifest.downloads.length,7)
const seen=new Set()
for (const entry of [...manifest.downloads,...manifest.screens]) {
  assert.match(entry.path,/^(?:evidence\/[abc]-[a-z-]+\.png|local-test\/(?:drive|jump|shell|jfriend|new|sfriend)\/zaochang-remix-(?:jump|drive|expedition)-[0-9a-f]{8}\.html)$/)
  const file=join(base,entry.path)
  assert.equal(realpathSync(file),file)
  assert.ok(!seen.has(file));seen.add(file)
  const b=readFileSync(file)
  assert.equal(b.length,entry.bytes)
  assert.equal(createHash('sha256').update(b).digest('hex'),entry.sha256)
  if(entry.path.endsWith('.png')){
    assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
    assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],manifest.viewport)
  }
}
assert.equal(new Set(manifest.downloads.map(x=>x.sha256)).size,7)
console.log('AD 内部演练 · 7 个下载件与 42 张截图的大小和 SHA-256 一致。截图中 41 个不同画面。此命令没有运行产品。')
