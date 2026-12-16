// Verifies a single saved run. --keep materializes byte-identical copies under new names, never overwrites.
import {readFile,writeFile,realpath} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {dirname,join,resolve} from 'node:path'
import assert from 'node:assert/strict'
const dir=await realpath(dirname(fileURLToPath(import.meta.url)))
const cwd=resolve(dir,'../../..')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const draw=JSON.parse(await readFile(join(dir,'random-06-draw.json'),'utf8'))
const data=JSON.parse(await readFile(join(dir,'random-06-live.json'),'utf8'))
assert(draw.synthetic && data.synthetic && draw.seed===data.seed)
assert.deepEqual(data.errors,[])
for(const [name,v] of Object.entries(data.results)){
  assert(!v.issue)
  assert.deepEqual(v.rows,draw.draws[name].rows)
  assert(v.arrival.saved.equal)
  if(name!=='byRole')assert(!v.arrival.deck && !v.arrival.standard && v.arrival.saved.cli.exit!==0)
}
const r=data.results.byRole
assert(r.planner.offered && !r.planner.bypass && !r.compareError)
assert(r.approved.saved.equal)
assert.deepEqual(r.planner.priorities,r.picks)
assert.equal(r.reopened.score,r.changed.score)
assert.equal(r.restoredHash,r.initialPair.html.sha256)
const cases=[]
for(const [tag,p,n] of [['v1',r.initialPair,5],['v2',r.editedPair,3]]){
  assert(p.sameInput && p.matches && p.paired && p.byteEqual && p.cli.humanEvidence===false)
  assert.deepEqual(p.cli.config,{engine:'route',params:{palette:'neon',pace:'brisk',forgiving:true,target:n}})
  assert.equal(p.cli.win.score,n)
  for(const trial of [p.actual,p.rebuilt]){
    assert(trial.offline && trial.initial===trial.restart && trial.earned==='穿环 1 / '+n)
  }
  // Reconstitute the exact JSON text using the recorded selection, order and parameters.
  // Refuse even a one-byte change from the original browser digest.
  const doc=structuredClone(r.approved.saved.doc)
  doc.prototype.params=p.authored.params
  const source=JSON.stringify(doc,null,2)
  const jsonFile=join(dir,'random-06-'+tag+'.json'),webFile=join(dir,'random-06-'+tag+'.html')
  assert.equal(hash(source),p.design.sha256)
  if(process.argv.includes('--keep')){
    await writeFile(jsonFile,source,{flag:'wx'})
    execFileSync(process.execPath,['production/pipeline/harness.mjs','build',jsonFile,'--atlas','--out',webFile],{cwd,windowsHide:true})
  }
  assert.equal(hash(await readFile(jsonFile)),p.design.sha256)
  assert.equal(hash(await readFile(webFile)),p.html.sha256)
  cases.push({tag,expected:n,originalHTML:p.html.name,originalJSON:p.design.name,html:p.html.sha256,design:p.design.sha256})
}
console.log(JSON.stringify({synthetic:true,seed:data.seed,cases},null,2))
