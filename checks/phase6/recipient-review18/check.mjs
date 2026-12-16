// Read-only. Recount the two published groups and check our actual files.
// No sample generation, old evaluations, game playback or HTML execution.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const bytes=file=>readFileSync(new URL(file,import.meta.url))
const sha=file=>createHash('sha256').update(bytes(file)).digest('hex')
const json=file=>JSON.parse(bytes(file))
const delivery='../../../output/交付/第17轮/'
const archive='../../../docs/pm/evidence/round17/'
const hashes=[
  [delivery+'造场-这一手你来.html','48596e48b86cc43831b27744dbebe94349efab2aeb7c99e389c9be69852b77f1'],
  [delivery+'造场-玩过再决定.html','b9eadd8759cd9f181352575ef36c3882b2ebd698455f20b4f5b4b522589158f1'],
  [delivery+'造场-离线工作台-第17b轮.html','8d0f8c9ada225d9cf91c3124dd6d36a6cfda4b7e9233186884a703f25c3378bc'],
  [archive+'strict.json','0538b093a695cd299cfd701f948ad7642bbd739b709d499f34c2c55c88ddfb4b'],
  [archive+'as-chosen.jsonl','9bbbc3e51ac516e895aede84e74eae122ff9d929d4fde57f2a1d9578cc2f064f'],
  [archive+'dialogues.json','45d5fe978394e660e2c6756306e7fbd92bc76ce43631366d9845d3dc8bf440d6']
]
for(const [file,want] of hashes)assert.equal(sha(file),want,file+' 已变化，请保留原结论并另验新版本')
const strict=json(archive+'strict.json')
const original=new Map(bytes(archive+'as-chosen.jsonl').toString().trim().split(/\r?\n/).map(line=>{const a=JSON.parse(line);return [a.n,a]}))
const menu=new Map(json(archive+'dialogues.json').records.map(r=>[r.n,r]))
const profiles=new Map(strict.profiles.map(r=>[r.id,r]))
const rows=strict.rows.map(r=>({n:r.n,...r.policies['as-chosen']}))
assert.equal(new Set(rows.map(r=>r.n)).size,100)
const ready=rows.filter(r=>r.ready)
console.log('原选 / 可开局 / 三项有依据',rows.length,ready.length,ready.filter(r=>r.primary).length)
for(const rule of ['story.sweep','tactics.switch']){
  const cohort=ready.filter(r=>r.rule===rule)
  const same=Object.groupBy(cohort,r=>profiles.get(r.id).measured)
  console.log(rule,'可开局 / 三项有依据 / 其中局部或核心',cohort.length,cohort.filter(r=>r.primary).length,cohort.filter(r=>r.primary&&r.partialOrCore).length)
  console.log('同反应组',Object.values(same).map(set=>set.map(r=>r.n)))
  for(const r of cohort){
    const a=original.get(r.n),d=menu.get(r.n)
    assert.deepEqual(a.ids,d.ids)
    assert.equal(a.config.engine+'.'+a.config.pattern,rule)
    assert.equal(r.order,'ABC')
    assert.deepEqual(r.proof,a.roles.map(x=>x.proof))
    const choices=d.questions.filter(q=>q.i===0).flatMap(q=>q.choices)
    console.log(r.n,r.scope,r.proof.join('/'),a.roles[0].cues.join('、'),choices.join(',')||'未问玩法')
  }
}
const a=json('decide/zaochang-roster-f2a07b96a0.json'),b=json('work/zaochang-roster-166e9739ac.json')
assert.deepEqual([a.options.target,a.applied.target,b.options.target,b.applied.target],[5,5,3,3])
const rest=({sha256,options:{target,...options},applied:{target:t,...applied},...fields})=>({...fields,options,applied})
assert.deepEqual(rest(a),rest(b))
console.log('已核对两份 JSON，除目标及摘要外其余字段相同')
for(const f of ['REPLAY.md','RESULT.md']){
  for(const m of bytes(f).toString().matchAll(/\]\((?!http)([^)]+)\)/g))assert(bytes(m[1]).length,m[1])
}
console.log('本地证据链接均可读。未进行浏览器重放。')
