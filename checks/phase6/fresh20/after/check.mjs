import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {digest} from '../browser.mjs'
const folder=process.argv[2]||'run-1797364578766'
assert.match(folder,/^run-\d+$/)
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),folder)
const log=JSON.parse(fs.readFileSync(path.join(root,'observations.json'),'utf8'))
assert(log.ended&&log.stages.length===6&&log.stages.every(x=>x.ran),'run did not complete')
assert.deepEqual([...log.faults,...log.blocked,...log.checks.flatMap(t=>t.problem)],[])
const hash={}
for(const {file,sha256} of log.files){
  assert.match(file,/^[a-z0-9-]+\.html$/)
  assert.equal(hash[file]=digest(path.join(root,file)),sha256)
  assert(log.contexts.some(x=>x.offline&&x.file===file))
}
const line=label=>{
  const photo=label+'.jpg'
  assert(fs.existsSync(path.join(root,photo)))
  return log.events.find(e=>e.photo===photo).visible.join('\n')
}
for(const {label} of log.checks)line(label)
for(const [label,score] of [['15-picked-a',2],['15-picked-b',2],['16-followup-a',2],['16-followup-b',3]]){
  assert.match(line(label),new RegExp('^'+score+' / 5$','m'))
}
const equal=(a,b)=>hash[a+'.html']===hash[b+'.html']
assert(!equal('after-update','before-update'))
const observation={
  contexts:log.contexts.length,downloads:log.files.length,photos:log.checks.length,
  savedBeforeChoiceReused:equal('before-update','upgrade'),
  reExportEqualsCleanStart:equal('removed','next-player'),
  sameScoreDisplay:log.sameScoreDisplay,
  followUpScores:[2,3]
}
console.log(observation)
if(observation.savedBeforeChoiceReused&&!/尚未更新|未附上|尚未附|未保存|换牌前|升级前|未同步/.test(log.sameScoreDisplay.join('\n'))){
  console.warn('请核对 04-same-score.jpg。已换牌，仍导出同一份升级前的文件。')
}
