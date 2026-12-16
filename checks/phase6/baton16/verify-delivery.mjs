// Read-only check of the files actually handed off and the separate browser receipts.
import assert from 'node:assert/strict'
import {existsSync, readFileSync, readdirSync, statSync, createReadStream} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve, dirname, join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const output = join(root,'output/交付/第16轮')
const pm = join(root,'docs/pm')
const evidence = name => join(pm,'evidence/round16',name)
const read = file => readFileSync(file,'utf8')
const proof = name => JSON.parse(read(evidence(name+'.json')))
const hashes = new Map()
const names = readdirSync(output, {recursive:true})
  .filter(name => name !== 'SHA256SUMS.txt' && statSync(join(output,name)).isFile())
  .map(name => name.replaceAll('\\','/')).sort()
for (const line of read(join(output,'SHA256SUMS.txt')).trimEnd().split(/\r?\n/)) {
  const [,digest,name] = /^([a-f0-9]{64})  (.+)$/.exec(line)
  assert(names.includes(name) && !hashes.has(name), name)
  const hash = createHash('sha256')
  for await (const bytes of createReadStream(join(output,name))) hash.update(bytes)
  assert.equal(hash.digest('hex'),digest,name)
  hashes.set(name,digest)
}
assert.deepEqual([...hashes.keys()].sort(),names)
const board = proof('board'), demo = proof('demo-recipient'), archive = proof('archive')
assert.equal(hashes.get('造场-下一步你来.html'),demo.sha256)
assert.equal(hashes.get('造场-百题实机复审台.html'),board.sha256)
assert.equal(hashes.get(archive.archive),archive.sha256)
assert.equal(archive.extractMatch,true)
for (const row of proof('samples').proof) assert.equal(hashes.get('单局试玩/'+row.file),row.sha256)
assert.equal(demo.results.length,9)
const cases = proof('samples').proof
assert.equal(new Set(demo.results.map(x => x.width+'-'+x.game)).size,9)
for(const x of demo.results) {
  assert(x.edited && x.opened && x.exactFile && x.branches===2)
  assert.equal(x.recipientScore,'0/3')
  assert.equal(x.sha256,cases[x.game-1].sha256)
  assert.match(x.editedHash,/^[a-f0-9]{64}$/)
  assert.notEqual(x.sha256,x.editedHash)
}
for (const name of ['relay-web','relay-kit','relay-zip','demo-delivery','demo-recipient','archive-browser','openings','board-ui','find-kit','find-web','goal-kit','goal-web','remix-kit','remix-web']) {
  const report = proof(name)
  assert.equal(report.humanEvidence,false,name)
  assert.deepEqual(report.errors,[],name)
  assert.deepEqual(report.network ?? report.external ?? report.requests,[],name)
  if (name.startsWith('relay-')) {
    assert.equal(report.receipts.length,22,name)
    assert.equal(report.receipts.filter(x=>x.attached).length,11,name)
  }
}
assert.equal(proof('openings').checks,board.files)
assert.equal(proof('openings').sha256,board.sha256)
assert.equal(proof('board-ui').sha256,board.sha256)
for (const {code,summary:s,recordDigest} of board.stats) {
  assert.equal(proof(code).recordDigest,recordDigest)
  assert.equal(proof(code).drawHash,code==='official' ? 'unscored-preset-check' : board.drawHash)
  const rows = read(evidence(code+'.jsonl')).trimEnd().split(/\r?\n/).map(x=>JSON.parse(x))
  assert.equal(rows.length,s.total)
  assert.equal(s.total,code==='official'?25:100)
  assert.equal(s.primary+s.unsure+s.blocked,s.total)
  assert.equal(s.played,s.primary+s.unsure)
}
const report = join(pm,'handoff-16.md')
const links = [...read(report).matchAll(/\]\(([^)]+)\)/g)].map(m=>m[1]).filter(s=>!/^https?:/.test(s))
for(const file of links) assert(existsSync(resolve(dirname(report),file)),file)
console.log('OK',names.length,'delivery files,',demo.results.length,'demo receipts,',board.files,'openings,',board.stats.length,'separate cohorts,',links.length,'local report links')
