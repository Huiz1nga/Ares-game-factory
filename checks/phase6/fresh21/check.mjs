import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {digest} from '../fresh20/browser.mjs'
const dir=process.argv[2]||'run-1797370535717'
assert.match(dir,/^run-\d+$/)
const out=path.join(path.dirname(fileURLToPath(import.meta.url)),dir)
const log=JSON.parse(fs.readFileSync(path.join(out,'observations.json'),'utf8'))
assert.equal(log.steps.length,3)
assert(log.steps.every(x=>x.completed))
assert.deepEqual([...log.blocked,...log.faults,...log.checks.flatMap(x=>[...x.unexpected,...x.missing])],[])
assert.equal(log.contexts.length,9)
assert(log.contexts.every(x=>x.offline))
assert.equal(log.files.length,6)
for(const f of log.files){
  assert.match(f.file,/^[a-z-]+\.html$/)
  assert.equal(digest(path.join(out,f.file)),f.sha256)
  assert(log.contexts.some(x=>x.file===f.file&&x.n>f.n))
}
assert.equal(log.checks.length,33)
for(const {label} of log.checks){
  assert.match(label,/^[0-9a-z-]+$/)
  assert(fs.statSync(path.join(out,label+'.jpg')).size>0)
}
const line=label=>log.events.find(x=>x.photo===label+'.jpg').visible.join('\n')
assert.match(line('18-won'),/小挑战完成/)
assert.match(line('20-return'),/3 → 5/)
assert.match(line('21-return-played'),/1 \/ 5/)
assert.match(line('31-shop-saved'),/已交 1 \/ 5 单/)
assert.match(line('32-shop-question'),/随附挑战/)
assert.match(line('33-shop-played'),/小挑战完成/)
console.log({screens:log.checks.length,validatedFiles:log.files.length,offlineContexts:log.contexts.length,observed:log.observed})
