// Only invented integer pools, scenes and roles. No link to published games or private data.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sample,uniform,commitment,jsonHash} from './draw.mjs'
import {playback,edges,visualDifference,clusters} from './signals.mjs'
import {evaluate,ticket} from './rubric.mjs'

test('numeric rejection is unbiased and unrelated to the availability of a game',()=>{
  const words=[2**32-1,2**32-2,2**32-3,19]
  assert.equal(uniform(7,i=>words[i]),5)
  assert.equal(uniform(8,()=>2**32-1),7)
  assert.throws(()=>uniform(0,()=>1))
  assert.throws(()=>uniform(2,()=>-1))
})
test('replay, ordered triplets, allowed repeated rows and commitments',()=>{
  const key=Buffer.alloc(32,6),frame={size:3,count:70,domain:'fake'}
  const rows=sample(3,70,key,'fake')
  assert.equal(rows.length,70)
  assert.equal(new Set(rows.map(JSON.stringify.bind(JSON))).size,6)
  assert.deepEqual(sample(3,70,key,'fake'),rows)
  assert.notDeepEqual(sample(3,70,key,'other'),rows)
  const result=commitment(key,rows,frame)
  assert.notDeepEqual(result,commitment(key,[...rows].reverse(),frame))
  assert.throws(()=>commitment(key,rows.slice(1),frame))
  assert.throws(()=>commitment(key,[[0,0,2],...rows.slice(1)],frame))
})
function toy(auto=false,frozen=false,leaky=false){
  let t=0,x=0,n=0
  return {step(dt,input){
    assert.equal(dt,1/60)
    if(!frozen)x+=.002*(Number(input.right)-Number(input.left))
    if(auto||input.action)t++
    if(t%10===0&&t>n*10)n++
  },snapshot:()=>({target:5,score:n,status:n===5?'won':'playing',x}),
  reset(){t=n=0;if(!leaky)x=0}}
}
const take=make=>playback(make,s=>[s.x,0],Array(50).fill(18))
test('replay requires an effect, deterministic reset and no automatic idle success',()=>{
  assert.equal(take(()=>toy()).mutedSame,false)
  assert.throws(()=>take(()=>toy(true)),/idle win/)
  assert.throws(()=>take(()=>toy(false,true)),/no control effect/)
  assert.throws(()=>take(()=>toy(false,false,true)),/reset/)
  assert.throws(()=>playback(()=>toy(),s=>[s.x,0],[0,0]),/inputs/)
  assert.throws(()=>playback(()=>toy(),s=>[s.x,0],[2]),/unfinished/)
})
test('flat palettes, frame duplicates and single cuts do not establish new geometry',()=>{
  const surface=(cut,value)=>edges(Uint8Array.from({length:64*36*4},(_,j)=>
    Math.floor(j/4)%64>=cut?value:0),64,36)
  const a=surface(20,120),b=surface(20,220),c=surface(38,220),f=surface(0,120)
  assert.equal(visualDifference([a,a,a],[b,b,b]).changed,false)
  assert.equal(visualDifference([a,a,a],[b,b,c]).changed,false)
  assert.equal(visualDifference([a,a,a],[b,c,c]).changed,true)
  assert.equal(visualDifference([a,a,a],[f,f,f]).changed,false)
})
function sig(x=0,d=0){
  return {mechanic:'toy',layout:Array.from({length:5},(_,i)=>[x,i/5]),
    response:take(()=>toy()).signal.map(p=>p?[p[0]+d,p[1]]:null)}
}
test('cluster ignores labels, seed and small perturbations, conservatively joins chains',()=>{
  const s=[sig(),{...sig(.035),title:'other',seed:303},sig(.07),sig(.5),sig(0,.2)]
  assert.deepEqual(clusters(s),{n:5,unique:3,maxShare:.6,repeated:2,pairCollision:.3})
  assert.equal(clusters([]).maxShare,null)
  assert.throws(()=>clusters([{...sig(),response:[]}] ))
})
const build=jsonHash('reviewer fixture')
function fixture(categories){
  const questions=[],attempts=[],receipts=new Map()
  for(const [j,kind] of categories.entries()){
    const n=j+1,ids=['toy-a','toy-b','toy-c'],used=ids.slice()
    questions.push(ids)
    if(kind==='missing')continue
    if(['yes','silent'].includes(kind))used[1]='toy-new'
    const s=sig()
    const add=(slot,type,data=null)=>{
      const key=ticket(build,n,ids,slot,slot==='row'?used:used[slot],type,data)
      receipts.set(key,jsonHash(['witness',key]))
    }
    attempts.push({n,original:ids,used,status:kind==='error'?'error':'ready',signal:s})
    for(const i of [0,1,2]){
      if(kind==='gap'&&i===2)continue
      if(kind==='idea'&&i===0){add(i,'specificIdea');continue}
      for(const k of ['sourceFact','fieldAblation','limit'])add(i,k)
      if(kind==='rule'&&i===1){add(i,'ruleTrace');continue}
      add(i,'profile');add(i,'roleDossier')
    }
    if(kind==='yes'){add(1,'priorConsent');add(1,'replacementTrace')}
    for(const k of ['coherentPlan','roleLock','realInput','observedObjective','noIdleWin','rendered','threeEffects','visualControl'])add('row',k)
    if(kind!=='noReplay')add('row','replay',s)
  }
  return [questions,attempts,{build,receipts}]
}
test('no self-reported success, replacement laundering, cherry-picking or hidden failures',()=>{
  const args=fixture(['direct','rule','yes','silent','idea','gap','missing','error','noReplay'])
  const r=evaluate(...args)
  assert.deepEqual(r.rows,{direct:2,rule:1,consented:1,idea:1,gap:4})
  assert.equal(r.n,9)
  assert.equal(Object.values(r.labels).reduce((a,b)=>a+b),27)
  assert.equal(r.violations,1)
  assert.equal(r.missing,1)
  assert.equal(r.errors,1)
  assert.equal(r.originalPlan,3)
  assert.equal(r.originalPlayable,2)
  assert.equal(r.directPlayable,1)
  assert.equal(r.partialPlayable,1)
  assert.equal(r.consentedPlayable,1)
  assert.equal(r.clusterOriginal.maxShare,1)
  assert.equal(r.originalGoal.variety,false)
  assert.throws(()=>evaluate(args[0],[...args[1],args[1][0]],args[2]))
})
test('foreign builds, changed signal or a missing reviewer have no authority',()=>{
  const [q,a,m]=fixture(['direct'])
  assert.equal(evaluate(q,a,{...m,build:jsonHash('tweaked')}).originalPlayable,0)
  assert.equal(evaluate(q,a,{build,receipts:new Map()}).originalPlan,0)
  a[0].signal=sig(.2)
  assert.equal(evaluate(q,a,m).originalPlayable,0)
})


import {verifyReceipts} from './receipts.mjs'
import {hash} from './draw.mjs'
test('a missing artifact or reused receipt invalidates the reviewed evidence ledger',()=>{
  const store=new Map(),put=x=>{
    const data=Buffer.from(JSON.stringify(x)),id=hash(data)
    store.set(id,data)
    return id
  }
  const key=jsonHash('key')
  const file=put(['example trace']),ref=put({ticket:key,files:[file],verdict:'verified',basis:'isolated mock'})
  const read=ledger=>verifyReceipts(ledger,jsonHash(ledger),h=>store.get(h))
  assert.equal(read([ref]).get(key),ref)
  assert.throws(()=>read([ref,ref]))
  store.set(file,Buffer.from('new data'))
  assert.throws(()=>read([ref]))
})
