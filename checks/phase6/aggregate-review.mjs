// Verify only the two public, final outputs. No runner import or question-level access.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const args = process.argv.slice(2)
assert(args.length === 0 || (args.length === 1 && args[0] === '--archive'))
const archive = new URL('../../docs/pm/evidence/phase6j/', import.meta.url)
const output = args.length ? new URL('./sealed-run/state/', import.meta.url) : archive
const hash = data => createHash('sha256').update(data).digest('hex')
const publicFiles = {
  commitment: 'aa3e89e974d6dcd702cb42ddb6c46559ba9c6ecbbe1d1aa762511325897e27fd',
  aggregate: '93316bcabe24edc70070223b129d8b6b4372cbfed8691b0273563f3791c11924'
}
const read = (dir, name, digest) => {
  const bytes = readFileSync(new URL(name+'.json', dir))
  assert.equal(hash(bytes), digest, 'changed '+name)
  return { bytes, json: JSON.parse(bytes) }
}
const admission = 'af0b664c71cc52a8ad60be1459d9c852b657f56933c5768c991bec938bead7b4'
const {json: approval} = read(archive, 'approval', admission)
const {json: closure} = read(archive, 'closure', approval.manifestSha256)
const commitment = read(output, 'commitment', publicFiles.commitment)
const aggregate = read(output, 'aggregate', publicFiles.aggregate)
const a = aggregate.json
const b = a.binding
const n = 1000
const modes = ['original','auto','lockPlay']
assert.equal(a.format,'J-aggregate-1')
assert.equal(b.format,'J-custody-1')
assert.equal(b.admission,admission)
assert.deepEqual(b, commitment.json.binding)
assert.equal(a.sealDigest, publicFiles.commitment)
for(const field of ['n','modes','seed','target','difficulty','simulatedConsent','candidateDigest','manifestSha256','pool','methodDigest','hostDigest']) {
  assert.deepEqual(b[field],approval[field],field)
}
assert.deepEqual(b.pool, closure.pool)
assert.equal(b.candidateDigest, closure.digest)
assert.equal(b.pool.count,3341)
assert.deepEqual(b.modes,modes)
assert.deepEqual(a.modes,modes)
assert.equal(a.primary,'jointProgress')
assert.equal(a.groups,n)
assert.equal(b.n,n)
assert.equal(a.firstSlots,n*modes.length)
assert.equal(a.roleSlotsPerMode,n*3)
assert.equal(a.simulatedConsent,true)
assert.equal(a.human,'unknown')
const shape = (object, fields, message) => {
  if (fields) assert.deepEqual(Object.keys(object).sort(), [...fields].sort(), message)
  const counts = Object.values(object)
  assert(counts.every(x => Number.isSafeInteger(x) && x>=0 && x<=n), message)
  assert.equal(counts.reduce((s,x) => s+x,0), n, message)
}
const keys = Object.keys(a.totals.original.flags).sort()
const summary = []
for (const mode of modes) {
  const t = a.totals[mode]
  assert.equal(t.n,n)
  assert.equal(t.humanUnknown,n)
  assert.equal(t.roles.length,3)
  for (const table of [...t.roles, t.scope, t.burden, t.stages]) shape(table,null,mode)
  assert.deepEqual(Object.keys(t.flags).sort(),keys)
  for (const key of keys) shape(t.flags[key],['yes','no','unknown'],mode+'.'+key)
  const y = key => t.flags[key].yes
  assert.equal(y('ready'), t.stages.measured)
  assert(y('supported') <= y('threeClaims') && y('threeClaims') <= y('ready'))
  assert(y('jointProgress')<=y('joint') && y('longJointWin')<=y('longWin'))
  assert(y('longJointWin')<=y('joint') && y('joint')<=y('supported'))
  if (mode!=='auto') assert.equal(y('changedPlay'),0)
  summary.push({mode,...Object.fromEntries(['ready','swapped','changedPlay','threeClaims','supported','trial','progress','joint','jointProgress','longWin','longJointWin'].map(k=>[k,y(k)])),primaryUnknown:t.flags.jointProgress.unknown})
}
const pairs = [['original','auto'],['original','lockPlay'],['lockPlay','auto']]
assert.equal(Object.keys(a.differences).length,pairs.length)
for (const [from,to] of pairs) {
  const pair = a.differences[from+'_'+to]
  assert.equal(pair.n,n)
  assert.deepEqual(Object.keys(pair.table).sort(),keys)
  for (const k of keys) {
    const table = pair.table[k]
    const note = from+' -> '+to+' '+k
    shape(table,['both','gain','loss','neither','unknown'], note)
    const {both,gain,loss,neither,unknown}=table
    const x=a.totals[from].flags[k], y=a.totals[to].flags[k]
    assert(both+loss<=x.yes && neither+gain<=x.no && both+gain<=y.yes && neither+loss<=y.no, note)
    assert(Math.max(x.unknown,y.unknown)<=unknown && unknown<=x.unknown+y.unknown,note)
  }
}
if(args.length) {
  for (const [name,data] of Object.entries({commitment,aggregate})) {
    const dest = new URL(name+'.json', archive)
    if (!existsSync(dest)) writeFileSync(dest, data.bytes, {flag:'wx'})
    assert.equal(hash(readFileSync(dest)),publicFiles[name])
  }
}
console.table(summary)
console.log('J verified', n,'groups,',keys.length,'flags per mode,',pairs.length,'paired comparisons. Human acceptance unknown.')
