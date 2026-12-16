// Public J interpretation. No runner, dynamic module loading, private state, or writes.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const archive = new URL('../../../docs/pm/evidence/phase6j/', import.meta.url)
const publicRead = (name, expected) => {
  const bytes = readFileSync(new URL(name, archive))
  assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, name)
  return JSON.parse(bytes)
}
// Final public checksums from aggregate-review.mjs. Importing that module would read extra files.
const commitmentSha = 'aa3e89e974d6dcd702cb42ddb6c46559ba9c6ecbbe1d1aa762511325897e27fd'
const aggregateSha = '93316bcabe24edc70070223b129d8b6b4372cbfed8691b0273563f3791c11924'
const c = publicRead('commitment.json', commitmentSha)
const a = publicRead('aggregate.json', aggregateSha)
const n = 1000
const modes = ['original','auto','lockPlay']
assert.deepEqual(a.binding,c.binding)
assert.equal(a.sealDigest,commitmentSha)
assert.equal(a.primary,'jointProgress')
assert.equal(a.groups,n)
assert.equal(a.binding.n,n)
assert.equal(a.firstSlots,n*3)
assert.deepEqual(a.modes,modes)
assert.deepEqual(a.binding.modes,modes)
assert.equal(a.simulatedConsent,true)
assert.equal(a.binding.simulatedConsent,true)
assert.equal(a.human,'unknown')
const fields = ['ready','entered','trial','threeClaims','supported','strict','progress','jointProgress',
  'win5','longGain','longWin','longJointWin','changedPlay','originalCore']
const sum = obj => {
  const values = Object.values(obj)
  assert.ok(values.every(v=>Number.isSafeInteger(v)&&v>=0))
  assert.equal(values.reduce((s,v)=>s+v,0),n)
}
const table = {}
for (const field of fields) {
  table[field] = {}
  for (const m of modes) {
    const t = a.totals[m]
    assert.equal(t.n,n)
    assert.equal(t.humanUnknown,n)
    const f = t.flags[field]
    assert.deepEqual(Object.keys(f).sort(),['no','unknown','yes'])
    sum(f)
    table[field][m] = [f.yes,f.no,f.unknown].join('/')
  }
}
for (const m of modes) {
  const {flags:f,reasons:r}=a.totals[m]
  assert.equal(f.entered.unknown,r.blocked)
  assert.equal(f.strict.unknown,r.blocked+r['ended-before-frame'])
  assert.ok(f.supported.yes<=f.threeClaims.yes&&f.threeClaims.yes<=f.ready.yes)
  assert.ok(f.jointProgress.yes<=f.joint.yes&&f.joint.yes<=f.supported.yes)
  assert.ok(f.longJointWin.yes<=f.longWin.yes)
}
const pairs = a.differences.original_auto.table
for (const name of fields) {
  const row = pairs[name]
  sum(row)
  const {both,gain,loss,neither,unknown}=row
  const x=a.totals.original.flags[name],y=a.totals.auto.flags[name]
  assert.ok(both+gain<=y.yes&&both+loss<=x.yes&&neither+loss<=y.no&&neither+gain<=x.no)
  assert.ok(Math.max(x.unknown,y.unknown)<=unknown&&unknown<=x.unknown+y.unknown)
}
assert.deepEqual(pairs.longWin,{both:603,gain:89,loss:68,neither:127,unknown:113})
assert.deepEqual(pairs.jointProgress,{both:37,gain:52,loss:0,neither:906,unknown:5})
console.log('每种分工均为 1,000 组，按达到 / 未达到 / 待验排列。换位仅为模拟同意，真人反馈全部未知。')
console.table(table)
console.log('原顺序与自动分工配对，gain 为新增，loss 为回落。')
console.table({jointProgress:pairs.jointProgress,longWin:pairs.longWin})

