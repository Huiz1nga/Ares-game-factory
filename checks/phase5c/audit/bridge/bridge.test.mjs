import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,unlinkSync,rmdirSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {inspectPlan,loadPublic,loadOne,options,digest} from './plan.mjs'
import {dispatch,scratchLedger} from './batch.mjs'
import {journal} from './ledger.mjs'
import {one} from './join.mjs'
import {mounted,verifyReplay} from './clock.mjs'
import {controller} from './control.mjs'
import {fakeApi,fakeIds} from './synthetic.mjs'
import {reduceBoth} from './receivers.mjs'
import {jsonHash} from '../draw.mjs'

const ids=fakeIds(0),shell=await loadPublic()
function alter(update){
  const a=fakeApi({},ids),before=a.plan
  a.plan=(...args)=>{
    const x=structuredClone(before(...args))
    update(x)
    return x
  }
  return inspectPlan(ids,a)
}
test('13 ordinary synthetic roles accepted mechanically without audit credit',()=>{
  for(let i=0;i<13;i++){
    const list=fakeIds(i)
    const x=inspectPlan(list,fakeApi({},list))
    assert(x.eligible)
    assert.deepEqual(x.claims.map(c=>c.mode),['rule','rule','rule'])
  }
})
test('default offer is checked independently, including the optional look and tempo',()=>{
  for(const mutation of [p=>p.ids.reverse(),p=>p.rows.reverse(),p=>p.config.look='other',
    p=>delete p.config.tempo,p=>p.config.seed++,p=>p.options.target=7,p=>p.selections[1].reason='invented',
    p=>p.selections[2].key='@fill',p=>p.coverage='dossier',p=>p.selections[0].mode='custom']){
    assert.equal(alter(mutation).eligible,false)
  }
})
test('blocked, absent and exceptional plans stay distinguishable',()=>{
  const a=alter(p=>{p.status='blocked';p.selections[0]=null;p.coverage='gap'})
  assert(a.issues.some(x=>x.code==='blocked_has_config'))
  assert.equal(inspectPlan(ids,{}).issues[0].code,'plan_unavailable')
  assert.match(inspectPlan(ids,{plan(){throw Error('rejected')}}).issues[0].code,/throw_/)
  assert.equal(inspectPlan([ids[0],ids[0],ids[1]],{}).issues[0].code,'invalid_question')
})
test('unregistered engines are quarantined without attempting a runtime',async()=>{
  for(const e of ['sport','quest','stealth','idle']){
    const q=['mock/'+e+'/sweep',...ids.slice(1)]
    const r=await one(1,q,fakeApi({},q),{loadEngine:()=>{throw Error('should never execute')}})
    assert.equal(r.plan.status,'ready')
    assert.deepEqual(r.issues.map(i=>i.code),['unregistered_engine'])
    assert.equal(r.B,'not_run')
  }
})
test('an in-place change to the shared offer cannot rewrite its own prior evidence',()=>{
  const a=fakeApi({},ids),original=a.plan
  a.plan=(...args)=>{const p=original(...args);p.selections[0].reason='changed';return p}
  assert(inspectPlan(ids,a).issues.some(i=>i.code==='not_default_offer'))
})
test('actual keyboard shell accounts for zero-step, multi-step and award slowdown with fresh replay',async t=>{
  if(shell.missing.length){t.skip('pending runtime');return}
  const before=globalThis.performance
  const runtime=(await loadOne('production/forge/tactics/index.mjs')).api
  const base={...options,engine:'tactics',pattern:'sweep',world:'ink',look:'paper',feel:'flow'}
  for(const tempo of ['relaxed','quick','think','watch','strike','steady']){
    const c={...base,tempo}
    const row=mounted(shell,runtime.createScene,c,controller(c),{sampled:true})
    assert.equal(row.status,'won')
    assert.deepEqual(row.drift,[])
    assert(verifyReplay(shell,runtime.createScene,c,row))
    if(tempo==='quick')assert(row.ticks.some(n=>n>1))
    else if(tempo==='steady')assert(row.ticks.every(n=>n===1))
    else assert(row.ticks.includes(0))
  }
  assert.equal(globalThis.performance,before)
})
test('a latched tap on a zero-step wall frame arrives on the next real tick',async t=>{
  if(shell.missing.length){t.skip('pending runtime');return}
  const create=(await loadOne('production/forge/tactics/index.mjs')).api.createScene
  const config={...options,engine:'tactics',pattern:'sweep',world:'ink',feel:'flow',tempo:'relaxed'}
  const row=mounted(shell,create,config,[2,0,0],{cap:3})
  assert.equal(row.ticks[0],0)
  assert.equal(row.actual[0],2)
})
test('the two independent replay reducers use the same effective tape',async t=>{
  if(shell.missing.length){t.skip('pending runtime');return}
  const q=fakeIds(0),r=await one(1,q,fakeApi(shell,q))
  assert.equal(r.A,'mechanical_replay')
  assert.equal(r.B,'mechanical_replay')
  assert.equal(r.screen.steps,r.motion.frameCount)
  assert.equal(r.action.frameCount,r.motion.frameCount)
  assert.equal(r.credit,'pending_independent_review')
})
test('timeout and a thrown exception consume one attempt each, intact rows are not retried',async()=>{
  const ledger=scratchLedger(),jobs=new Set()
  const config={size:7,concurrency:2,ledger,timeoutMs:25,read:n=>[n],open:async()=>({
    async runOnce([i]){
      assert(!jobs.has(i));jobs.add(i)
      if(i===2)return new Promise(()=>{})
      if(i===5)throw Error('broken')
      return {n:555,issues:[]}
    },close(){}})}
  const rows=await dispatch(config)
  assert.equal(jobs.size,7)
  assert.deepEqual(rows.map(r=>r.n),[1,2,3,4,5,6,7])
  assert.deepEqual(rows.flatMap(r=>r.issues.map(x=>x.code)),['worker deadline','broken'])
  assert.deepEqual(await dispatch(config),rows)
})
test('orphan claim is isolated, never made into a replacement attempt',async()=>{
  const ledger=scratchLedger()
  ledger.claim(1)
  const rows=await dispatch({size:1,ledger,read(){throw Error('unexpected read')},open(){throw Error('unexpected open')}})
  assert.equal(rows[0].issues[0].code,'orphan_claim')
})
test('independent encrypted scratch journal is write-once and rejects wrong build or changed question',async()=>{
  const run='mock-'+randomBytes(6).toString('hex'),build=digest('test'),key=randomBytes(32)
  const a=journal({run,build,key})
  const dir=new URL('.private/'+run+'/',import.meta.url)
  try{
    a.claim(1,ids)
    assert.throws(()=>a.claim(1,ids))
    a.record(1,{n:1,note:'synth-only'})
    assert.equal(a.find(1).result.note,'synth-only')
    assert(!readFileSync(new URL('1.result.bin',dir)).includes('synth-only'))
    assert.throws(()=>journal({run,build:digest('drift'),key}).find(1))
    await assert.rejects(dispatch({size:1,ledger:a,read:()=>['other']}),/different frozen question/)
  }finally{
    for(const k of ['claim','result'])try{unlinkSync(new URL('1.'+k+'.bin',dir))}catch{}
    rmdirSync(dir)
  }
})
test('no producer claims or synthetic completions become independent credit',()=>{
  const originals=Array.from({length:1000},(_,i)=>fakeIds(i+1))
  const commitments=originals.map(q=>digest(q))
  const empty={build:digest('fixture'),index:[],indexHash:jsonHash([]),reader:()=>null}
  const rows=[{n:1,plan:{status:'ready',eligible:true},A:'mechanical_replay',B:'mechanical_replay'}]
  const args={originals,commitments,rows,reviews:new Map(),primary:empty,additional:empty}
  const {A,B}=reduceBoth(args)
  assert.equal(A.n,1000);assert.equal(B.total,1000)
  assert.equal(A.missing,999);assert.equal(B.missing,999)
  assert.equal(A.originalPlayable,0);assert.equal(B.secondaryVerified,0)
  assert.throws(()=>reduceBoth({...args,rows:[...rows,...rows]}),/duplicate/)
})

