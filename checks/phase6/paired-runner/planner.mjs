// Child only. Only the internally constructed synthetic decisions travel over the pipe.
import {allocation} from './allocation.mjs'
import {here} from './closure.mjs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
assert.ok(process.permission&&process.argv.length===2&&process.env.W_SYNTHETIC==='1')
assert.equal(process.permission.has('fs.read',join(here,'not-on-list')),false)
for(const s of ['fs.write','child','worker','addons','wasi'])assert.equal(process.permission.has(s),false)
process.stdout.write(JSON.stringify(allocation()))

