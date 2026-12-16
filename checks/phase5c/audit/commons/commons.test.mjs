import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {lstatSync,readFileSync,realpathSync,unlinkSync,rmdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,resolve,dirname} from 'node:path'
import {graph,openRestricted,supported} from './isolate.mjs'
import {digest,sha} from '../bridge/plan.mjs'
import {capture,authorizeFrame,dryRun,inventory} from './host.mjs'
import {journal} from './ledger.mjs'
import {census,reviewed} from './report.mjs'
import {counters} from './counter-host.mjs'
import {fixture,count} from './rehearse.mjs'
import {checker,recomputeTown} from './transactions.mjs'

test('source-only allowlist denies canary, other reviews, output, arbitrary files and non-synthetic requests',async()=>{
  const {doc}=inventory()
  for(const p of Object.keys(doc.allowed)){
    assert.match(p,/\.mjs$/)
    assert.doesNotMatch(p,/\.private|\.scratch|frame|sealed|first-draw|commons\/(host|report|ledger)|receipts/)
  }
  const files=graph()
  assert.equal(Object.keys(files).filter(p=>p.startsWith('production/forge/')).length,21)
  assert.ok(!files['studio/forge/all.mjs'])
  assert.throws(()=>openRestricted({...files,'unauthorized.txt':'bad'}),/allowlist/)
  const c=openRestricted(files)
  try{
    assert.equal(await c.ready(),true)
    await assert.rejects(c.runOnce(null),/disabled/)
    const x=await c.queue()
    assert.equal(x.total,48)
    for(const k of ['clock','order','outcome'])assert.equal(x[k],48,k)
  }finally{await c.close()}
})
test('no grant means no reads; changed frame or repeated commitment is rejected',async()=>{
  const marks=Array.from({length:1000},(_,i)=>digest(['synthetic ordinal',i]))
  const scope={expected:'1'.repeat(64),protocols:'2'.repeat(64),frame:digest(marks),commitments:marks}
  const unexpected=()=>assert.fail('private action attempted')
  await assert.rejects(capture({...scope,permit:()=>false,read:unexpected,verifyRow:unexpected,storeEvidence:unexpected}),/no release/)
  assert.throws(()=>authorizeFrame({...scope,commitments:marks.toReversed()}),/frame commitment/)
  const repeat=Array(1000).fill(marks[0])
  assert.throws(()=>authorizeFrame({...scope,commitments:repeat,frame:digest(repeat)}),/frame commitment/)
})
test('two append-only stages retain original 1000 slots, all external evidence stays pending',async()=>{
  const x=await dryRun()
  assert.deepEqual([x.issued,x.painted,x.ordered,x.unscored],[999,999,1000,1000])
  assert.equal(x.flags['worker/interrupted synthetic slot'],1)
  const rows=Array.from({length:1000},(_,i)=>({n:i+1,issues:[]}))
  const report=reviewed(rows)
  assert.equal(report.verdict,'pending_independent_evidence')
  assert.deepEqual([report.A,report.B],[null,null])
  assert.deepEqual([report.diagnostic.A.denominator,report.diagnostic.B.denominator,report.diagnostic.supplementary.denominator],[1000,1000,1000])
  assert.throws(()=>census(rows.slice(1)),/ordinal/)
})
test('encrypted journal cannot replay under a different key, bind to a different build, or overwrite',()=>{
  const run='test-'+randomBytes(8).toString('hex')
  const key=randomBytes(32),build=digest(['mock record'])
  const dir=fileURLToPath(new URL('.private/'+run,import.meta.url))
  const store=journal({key,build,run})
  try{
    store.claim(1,null)
    const item={n:1,issues:[{stage:'synthetic',code:'demonstration-only'}]}
    store.record(1,item)
    assert.deepEqual(store.find(1).result,item)
    assert.ok(!readFileSync(join(dir,'1.result.bin')).includes('demonstration-only'))
    assert.throws(()=>store.record(1,item))
    assert.throws(()=>journal({key:randomBytes(32),build,run}).find(1))
    assert.throws(()=>journal({key,build:digest(['different']),run}).find(1))
  }finally{
    const here=fileURLToPath(new URL('.',import.meta.url))
    assert.equal(dirname(realpathSync(dir)),resolve(here,'.private'))
    assert.equal(realpathSync(dir),resolve(here,'.private',run))
    for(const k of ['1.claim.bin','1.result.bin']){
      const p=join(dir,k)
      if(lstatSync(p,{throwIfNoEntry:false})?.isFile())unlinkSync(p)
    }
    rmdirSync(dir)
  }
})
test('whole board routes run once in the restricted worker and removal of the required action changes the score',async()=>{
  const client=openRestricted(graph())
  try{
    for(const name of ['merge','settle','logic'])for(let j=0;j<3;j++){
      const v=await client.exercise(fixture(supported.indexOf(name),j))
      assert.equal(v.D.status,'deferred')
      assert.equal(v.A,'not_run');assert.equal(v.B,'not_run')
      assert.equal(v.E.status,'observed')
      assert.equal(v.E.first.score,5)
      assert.ok(v.E.first.repeat&&v.E.events.length>=2)
      assert.ok(v.E.control.noDirection.score===0)
      if(name!=='logic')assert.equal(v.E.control.noAction.score,0)
    }
  }finally{await client.close()}
})
test('cancel, remove, undo, and paired lighting source substitution stay outside earlier receipts',()=>{
  const r=counters(false)
  assert.equal(r.rows.length,9)
  assert.ok(r.rows.every(v=>!v.score))
  assert.equal(r.layer.plans,2)
  assert.ok(!r.layer.positive.plan.eligible&&r.layer.positive.E.layered)
  assert.equal(r.layer.positive.E.first.score,5)
  assert.equal(r.layer.negative.status,'pending')
})
test('unconnected grid, silent changes, duplicate movements and score-only edits are rejected',()=>{
  const s={pattern:'switch',cols:4,rows:1,tiles:['power','mine','empty','mill'],target:5}
  assert.equal(recomputeTown(s).score,0)
  assert.equal(recomputeTown({...s,tiles:['power','mine','mill','mill']}).score,2)
  const a={status:'playing',score:0,target:5,board:[1,1],moves:0}
  assert.throws(()=>checker('merge')(a,{...a,score:1},0,0),/uncommanded/)
  const l={status:'playing',score:0,target:5,turn:0,player:1,budget:8,remaining:8,lit:[],boxes:[]}
  assert.throws(()=>checker('logic')(l,{...l,player:2},0,0),/teleport/)
})
test('published synthetic evidence retains the complete design including incomplete attempts',()=>{
  const d=JSON.parse(readFileSync(new URL('rehearsal-e.json',import.meta.url)))
  assert.ok(d.fixtureOnly&&d.credit==='not_scored')
  assert.equal(d.rows.length,63)
  assert.equal(new Set(d.rows.map(r=>r.D.config.engine+'/'+r.D.config.pattern)).size,63)
  assert.deepEqual(d.stats,count(d.rows))
  assert.ok(d.rows.every((r,i)=>r.n===i+1&&r.E.credit==='pending_external'))
  assert.ok(d.rows.some(r=>r.E.first?.status==='lost')&&d.rows.some(r=>r.E.first?.status==='playing'))
})
test('a production lane discards its process even on errors, no state survives to the next request',async()=>{
  const {lane}=await import('./host.mjs')
  let created=0,closed=0
  const fake=lane(()=>{
    const n=++created
    let used=false
    return {runOnce(){assert.ok(!used);used=true;if(n===2)throw Error('mock deadline');return n},
      close(){closed++}}
  })
  assert.equal(await fake.runOnce(null),1)
  await assert.rejects(fake.runOnce(null),/mock deadline/)
  assert.equal(await fake.runOnce(null),3)
  assert.equal(created,closed)
})
test('partial traces are bound to the complete synthetic capture and retain non-wins',()=>{
  const raw=readFileSync(new URL('rehearsal-e.json',import.meta.url))
  const {partial,source}=JSON.parse(readFileSync(new URL('partial-e.json',import.meta.url)))
  const report=JSON.parse(raw)
  assert.equal(source,sha(raw))
  assert.equal(partial.length,2)
  for(const record of partial){
    const row=report.rows[record.n-1]
    assert.notEqual(record.status,'won');assert.ok(record.matched&&record.events.length>0)
    assert.equal(record.score,row.E.first.score)
    assert.equal(record.status,row.E.first.status)
  }
})
