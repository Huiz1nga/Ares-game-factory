import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,statSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const id=process.argv[2]||'run-1797378146801'
assert.match(id,/^run-\d+$/)
const base=path.join(path.dirname(fileURLToPath(import.meta.url)),id)
const log=JSON.parse(readFileSync(path.join(base,'observations.json'),'utf8'))
assert(log.ended&&log.results.length===3&&log.results.every(x=>x.ran))
assert.equal(log.contexts.length,6)
assert(log.contexts.every(x=>x.offline&&x.width===390))
assert.deepEqual([...log.faults,...log.blocked,...log.checks.flatMap(x=>x.missing)],[])
assert.equal(log.checks.length,28)
assert.equal(log.files.length,3)
for(const {label} of log.checks){
  assert.match(label,/^\d+-[a-z0-9-]+$/)
  assert(statSync(path.join(base,label+'.jpg')).size>0)
}
for(const {n,file,sha256} of log.files){
  assert.match(file,/^[a-z-]+\.html$/)
  assert(log.contexts.some(c=>c.n>n&&c.file===file))
  assert.equal(createHash('sha256').update(readFileSync(path.join(base,file))).digest('hex'),sha256)
}
const lines=label=>log.checks.find(v=>v.label===label).lines.join('\n')
const score=(label,regex)=>lines(label).match(regex)?.[1]
const late=score('16-late-taken',/已接到 (\d) \/ 5 单/)
const fromFilm=score('19-film-file',/已交 (\d) \/ 5 单/)
const afterInput=score('23-low',/^(\d) \/ 5$/m)
const fromPlayer=score('27-player-file',/已交 (\d) \/ 5 单/)
assert.deepEqual([late,fromFilm,afterInput,fromPlayer],['2','1','2','2'])
assert.match(lines('22-high'),/换客扣4秒/)
assert.match(lines('28-finished'),/已交 3 单 · 10 币 · 成品 1 份/)
const {sent,opened}=log.facts.window
assert.match(sent,/游戏时间 [0-9.]+ – [0-9.]+ 秒/)
assert(sent&&sent===opened)
assert.match(lines('11-received'),/目标改动\s*5 → 3/)
const mine=score('08-lamp',/^(\d) \/ 3$/m)
const guest=score('14-own-play',/^(\d) \/ 3$/m)
console.log({photos:log.checks.length,verifiedDownloads:log.files.length,late,fromFilm,afterInput,fromPlayer,sent,opened,mine,guest,frontSeek:log.facts.teamSeek})
if(mine!=='1'||guest!=='1')console.warn('雪峰实时时序与首测不同，请对照 08、14 的画面，不能按首测直接计分。')
