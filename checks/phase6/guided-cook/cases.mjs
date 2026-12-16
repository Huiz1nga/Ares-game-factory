import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
// Restore exactly the original PowerShell here-string line endings across Git checkouts.
const original=readFileSync(new URL('expected.json',import.meta.url),'utf8')
  .replaceAll('\r\n','\n').replace(/\n$/,'\r\n')
export const caseSHA=createHash('sha256').update(original).digest('hex')
assert.equal(caseSHA,'9783ef8b5cf943eb787ac37f238a18200cf6f4b432b9af7c755458c8d5f7f2a4','预先保存的公开对照发生变化')
export const cases=JSON.parse(original).cases
assert.equal(cases.length,18)
assert.equal(new Set(cases.map(item=>item.id)).size,18)

