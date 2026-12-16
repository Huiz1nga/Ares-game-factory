// Only compares the stored synthetic evidence and public regression fixtures. No web or product writes.
import {readFile} from 'node:fs/promises'
import {execFileSync,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const home=new URL('./',import.meta.url),cwd=fileURLToPath(new URL('../../../',home))
const load=async f=>JSON.parse(await readFile(new URL(f,home),'utf8'))
const cases=await load('cross-reference-cases.json')
const live=await load(process.argv[2]||'cross-reference-live.json')
const stable=cases.origin
assert(live.synthetic && cases.synthetic && live.stable===stable)
const publicTests=execFileSync('git',['ls-tree','-r','--name-only',stable,'--','fusion','studio','production','library/capabilities'],{cwd,encoding:'utf8'}).trim().split('\n')
  .filter(f=>/\/tests\/[^/]+\.(?:mjs|json)$/.test(f))
const needles=[cases.deck.text,cases.grid.text,cases.deck.picks[0][2],cases.grid.picks[0][2]]
const compare=spawnSync('git',['grep','-l','-F',...needles.flatMap(s=>['-e',s]),stable,'--',...publicTests],{cwd,encoding:'utf8'})
assert.equal(compare.status,1,'check baseline test matches: '+compare.stdout+compare.stderr)
const result={synthetic:true,stable,publicTests,needles,matches:[],issues:live.errors,changes:live.changed,
  recordSha:createHash('sha256').update(await readFile(new URL(process.argv[2]||'cross-reference-live.json',home))).digest('hex'),pairs:[]}
const {deck,grid,only,online,conflict}=live.results
for(const item of [deck,grid,only,online,conflict]) {
  assert(!item.obstacles)
  assert.equal(item.text,item.planner.idea)
  assert.deepEqual(item.picks,item.review.refs)
  // Planner groups multiple selections by title, while the actual transport preserves selection order.
  const group=list=>list.slice().sort((a,b)=>a.momentId.localeCompare(b.momentId))
  assert.deepEqual(group(item.picks),group(item.planner.priorities))
  assert(item.arrival.saved.equal&&item.return.saved.equal)
  assert.equal(new Set(item.picks.map(p=>p.gameId)).size,3)
}
for(const item of [deck,grid]){
  assert(item.planner.offered && !item.planner.bypass)
  assert.equal(item.planner.removals.length,3)
  for(const key of ['v1','v2','restoredPair']){
    const p=item[key]
    assert(p.matches&&p.paired&&p.sameInput)
    assert.deepEqual(p.cli.config.params,p.authored.params)
    assert.equal(p.cli.humanEvidence,false)
    assert.equal(p.cli.win.status,'won')
    assert.equal(p.cli.win.score,p.authored.params.target)
    if(key!=='restoredPair'){
      assert(p.byteEqual && p.actual.offline)
      assert.equal(p.actual.reset,p.actual.before)
      assert.notEqual(p.actual.before,p.actual.after)
    }
    result.pairs.push({id:item.id,version:key,name:p.html.name,sha256:p.html.sha256,exactRebuild:p.byteEqual??null})
  }
  assert(item.restoredMatchesInitial && item.v1.html.sha256!==item.v2.html.sha256)
}
assert.equal(deck.reopened.goal,deck.changed.goal)
assert.equal(grid.reopened.score,grid.changed.score)
assert(deck.dirtyDownloadsDisabled && deck.opened.controls.find(o=>o.field==='forgiving').excluded.includes('true'))
for(const v of [deck.v1,deck.v2]){
  assert.equal(v.cli.config.params.forgiving,false)
  assert(v.actual.second.includes('燃料不足'))
}
for(const c of grid.opened.controls){
  if((c[0]==='palette'&&c[1]!=='霓虹')||(c[0]==='target'&&c[1]==='7'))assert(c[3])
}
assert.equal(only.v1.html.sha256,grid.v1.html.sha256)
assert.equal(only.v1.cli.exit,1)
assert.equal(only.v1.built.exit,1)
for(const v of [online,conflict]){
  assert(!v.planner.offered && !v.return.standard && !v.return.deck && !v.arrival.standard && !v.arrival.deck)
  assert.equal(v.return.saved.cli.exit,1)
}
result.designOnly={sameAsGrid:true,paired:only.v1.paired,edition:only.v1.cli,build:only.v1.built}
result.deck={intakeHint:deck.suggestions[0].hint,previewScope:deck.arrival.saved.doc.references[0].scope,delivered:deck.v1.cli.config}
console.log(JSON.stringify(result,null,2))
