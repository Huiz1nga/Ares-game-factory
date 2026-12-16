// No call to seal, assess, or approvedPacket. Subjects below are artificial, with a different population.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,realpathSync,rmSync,readdirSync,readFileSync} from 'node:fs'
import {resolve,join,dirname,basename} from 'node:path'
import {randomBytes} from 'node:crypto'
import {digest,local,safeDir,write,verifyH,H,root} from './paths.mjs'
import {draw,uniform} from './sample.mjs'
import {classify,summarize} from './summary.mjs'
import {processFault,reason} from './screen.mjs'
import {parse,accept} from './run.mjs'
import {journal,localProtection,exclusive,mac} from './privacy.mjs'
import {permitted} from './lane.mjs'
import {engines,delta,productGraph} from './bundle.mjs'

function temp(fn){
  const folder=mkdtempSync(join(safeDir(local),'trial-'))
  try{return fn(folder)}finally{
    if(realpathSync(folder)===resolve(folder)&&dirname(folder)===local&&/^trial-[a-z0-9]+$/i.test(basename(folder)))
      rmSync(folder,{recursive:true,maxRetries:4,retryDelay:250})
  }
}
test('independent mock sequence is deterministic, unordered sampling tail rejected',()=>{
  const seed=randomBytes(32),context=digest('artificial universe of 47')
  const a=draw(seed,context,47)
  assert.equal(a.length,1000)
  assert.equal(digest(a),digest(draw(seed,context,47)))
  assert.notEqual(digest(a),digest(draw(seed,digest('unrelated trial'),47)))
  assert.equal(new Set(a.map(x=>x.token)).size,1000)
  assert(a.every(x=>new Set(x.refs).size===3&&x.refs.every(i=>i>=0&&i<47)))
  assert.equal(uniform(10,k=>[4294967295,4294967290,9][k]),9)
  seed.fill(0)
})
test('unapproved CLI, partial mode, wrong expectation rejected',()=>{
  assert.equal(parse([]),'verify')
  for(const a of [['assess'],['assess','now'],['assess','9'.repeat(64),'--filter'],['reroll'],['seal','again']])
    assert.throws(()=>parse(a))
  assert.throws(()=>accept({x:1},{record:{x:2}},digest({x:1})))
})
test('host records and private material cannot enter worker list',()=>{
  const approved=verifyH(),entries=permitted(approved)
  assert.equal(entries.length,94)
  assert(entries.every(k=>k.endsWith('.mjs')&&!k.includes('aggregate/')&&!k.includes('custody/')))
  assert.throws(()=>permitted({...approved,'private/trap.mjs':'bad'}))
  assert.equal(Object.keys(productGraph(H)).length,73)
})
test('new factory and dependency are discovered, external code is rejected',()=>temp(dir=>{
  for(const p of ['studio/forge/finish','studio/forge/runtime','fusion/weave/catalog','library/live-catalog'])
    write(join(dir,p+'.mjs'),'export const fake=true')
  write(join(dir,'studio/forge/all.mjs'),"import './new-file.mjs'")
  write(join(dir,'studio/forge/new-file.mjs'),'export const mode=0')
  write(join(dir,'production/forge/orbit/index.mjs'),'export function createScene(){}')
  const files=productGraph(dir)
  assert.deepEqual(engines(files),['orbit'])
  assert(files['studio/forge/new-file.mjs'])
  write(join(dir,'production/forge/reject/index.mjs'),"import 'node:fs';export function createScene(){}")
  assert.throws(()=>productGraph(dir))
}))
test('different, removed and added identities cannot substitute',()=>{
  const v=delta([['a',4],['b',3],['c',5]],[['b',4],['c',5],['d',4]])
  assert.deepEqual(v.counts,{original:3,same:1,missing:1,changed:1,added:1})
  assert.deepEqual([...v.bad],['a','b'])
})
test('authenticated item records refuse replay, overwrite and changed builds',()=>temp(dir=>{
  const key=randomBytes(32),scope=digest('synthetic scope'),token=mac(key,'artificial'),bind=digest('binding')
  const j=journal(dir,key,scope),r={value:'DO-NOT-RELEASE'}
  assert.equal(j.start(token,'motion',bind).state,'fresh')
  assert.equal(j.start(token,'motion',bind).state,'interrupted')
  assert.throws(()=>j.start(token,'motion',scope))
  assert.deepEqual(j.finish(token,'motion',bind,r),r)
  assert.deepEqual(j.start(token,'motion',bind),{state:'done',value:r})
  assert.throws(()=>j.finish(token,'motion',bind,r))
  assert.throws(()=>journal(dir,key,digest('other')).start(token,'motion',bind))
  assert(readdirSync(dir).every(p=>!readFileSync(join(dir,p)).includes('DO-NOT-RELEASE')))
  key.fill(0)
}))
test('local OS protection with artificial material and independent run mutex',async()=>{
  const b=randomBytes(32),k=digest(b)
  const wrapped=localProtection('Protect',b,k)
  assert(localProtection('Unprotect',wrapped,k).equals(b))
  assert.throws(()=>localProtection('Unprotect',wrapped,digest('unused')))
  await exclusive(k,async check=>{check();await assert.rejects(exclusive(k,async()=>{}));check()})
  b.fill(0)
})
test('diagnostics distinguish inability to render, unfinished play and input shortage',()=>{
  const row={runtime:'mock',E:{layered:{config:{}},first:{status:'lost'}},D:{config:null}}
  assert.equal(reason(row),'lost_no_tape')
  row.E.first.status='playing'
  assert.equal(reason(row),'unfinished_no_tape')
  row.E.artInput={ticks:[]};row.E.art={screenWorld:{error:'short_tape'}}
  assert.equal(reason(row),'short_tape')
  assert.equal(processFault({error:{code:'ENOMEM'}}),'memory_error')
  assert.equal(processFault({error:{code:'ETIMEDOUT'}}),'render_timeout')
  assert.equal(processFault({status:1}),'renderer_exit')
})
test('paired totals retain gains, losses and unavailable evidence, no identifiers',()=>{
  const r={issues:[],I:{actionError:'worker_timeout'},note:'DO-NOT-RELEASE'}
  const a=classify(r,[false,false,false],['invented'])
  const v=(strict,interpretable)=>({...a,strict,interpretable})
  const pairs=Array.from({length:1000},(_,i)=>({token:'mock-'+i,before:v(i%4<2,true),after:v(i%2===0,i%5!==0)}))
  const report=summarize(pairs,['invented'])
  assert.deepEqual(report.paired.strict,{both:250,gained:250,lost:250,neither:250})
  assert.deepEqual(report.strictBothMeasured,{both:200,gained:200,lost:200,neither:200})
  assert.deepEqual(report.strictNotBothMeasured,{both:50,gained:50,lost:50,neither:50})
  assert.doesNotMatch(JSON.stringify(report),/mock-|DO-NOT-RELEASE/)
  assert.equal(report.next.display.worker_timeout,1000)
  assert.throws(()=>summarize(pairs.slice(1),['invented']))
  assert.throws(()=>summarize(pairs.with(2,pairs[0]),['invented']))
})
test('unregistered mechanism has its own status and cannot pass joint gates',()=>{
  const a=classify({issues:[],I:{unregistered:true,interfaceReplay:true},D:{config:{engine:'future'}}},[false,false,false],['future'])
  assert.equal(a.engine,'future');assert.equal(a.unknown,true)
  assert(!a.strict&&!a.hJoint&&a.interfaceReplay)
})

test('typed first selection and confidence remain distinct from support and identity',()=>{
  const claims=['play','art','feel'].map((role,i)=>({role,mode:i===0?'dossier':'rule'}))
  const roles=claims.map(({mode},slot)=>({slot,mode,offer:'b'.repeat(64),decision:'pass'}))
  const r={plan:{status:'ready',claims},D:{roles,bound:true,config:{engine:'drive'}},issues:[],
    I:{selected:['dossier','measured','strong']}}
  const m=classify(r,[false,false,false],['drive'])
  assert.equal(m.weakest,'strong')
  assert(m.bound&&m.confident&&!m.strict)
  r.I.selected[1]='confirm';r.D.roles[1].decision='confirm'
  const n=classify(r,[false,false,false],['drive'])
  assert(n.bound&&!n.confident&&n.weakest==='confirm')
  const altered=classify(r,[false,false,true],['drive'])
  assert(!altered.bound&&altered.weakest==='pending')
})
test('a lost rendering claim is separately counted even without an input tape',()=>{
  const r=classify({issues:[],E:{art:{screenWorld:{error:'paint_interrupted'}}}},[false,false,false],[])
  assert(r.fault&&r.interrupted&&r.failure==='paint_interrupted')
})
