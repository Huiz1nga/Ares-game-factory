// Internal, read-only recheck. Only --record creates a local, non-overwriting artifact.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {blind,opts,digest} from '../../phase5/common.mjs'
import {trace,apply,buttons,factory} from '../../phase5c/playback.mjs'
import {plan,readRecipe,compact} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {arrangements} from '../../../studio/forge/arrange.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../../studio/forge/runtime.mjs'

const names=['as-chosen','lock-a','all-roles']
const source=blind()
const total=source.rows.length
const distinct=xs=>new Set(xs).size
const count=(xs,test)=>xs.filter(test).length
const rate=(n,d)=>({n,d,pct:d?+(n*100/d).toFixed(2):null})
const groups=xs=>{
  const m=new Map()
  for(const x of xs)m.set(x,1+(m.get(x)||0))
  return Object.fromEntries([...m].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)))
}
const file=p=>new URL(p,import.meta.url)
const edition=Number(process.env.ZC_REVIEW_EDITION||'15')
assert([15,16,17,18,19,20,21,22].includes(edition),'Choose a known edition for this review')
const next=edition>=16
const original=names.map(k=>JSON.parse(readFileSync(file('../../../docs/pm/evidence/round'+(edition-1)+'/'+k+'.json'),'utf8')))
assert.equal(total,100)
assert.equal(digest(source.rows),source.drawHash)
assert.deepEqual(source.opts,opts)
assert.equal(source.humanEvidence,false)
for(const report of original){
  assert.equal(report.drawHash,source.drawHash)
  assert.equal(report.humanEvidence,false)
  assert.equal(report.summary.total,total)
}
const identity={
  drawHash:source.drawHash,options:opts,questions:total,
  ordered:distinct(source.rows.map(r=>digest(r.ids))),
  unordered:distinct(source.rows.map(r=>digest([...r.ids].sort())))
}
assert.equal(distinct(source.rows.map(x=>x.n)),total)
const configs=new Map()
const records=source.rows.map(({n,ids})=>{
  const base=plan(ids,opts)
  const lock=arrangements(ids,{playSource:ids[0]})
  const free=arrangements(ids)
  assert.equal(lock.length,2)
  assert.equal(free.length,6)
  assert.deepEqual(lock.map(x=>x.order),free.filter(x=>x.order[0]===0).map(x=>x.order))
  assert.deepEqual(compact(base),compact(free.find(x=>!x.changes).plan))
  assert.equal(base.selections[0]?.key,lock[0].plan.selections[0]?.key)
  return [{plan:base,order:[0,1,2]},lock[0],free[0]].map(({plan:p,order},j)=>{
    assert.deepEqual(p.ids,order.map(i=>ids[i]))
    assert.deepEqual([...p.ids].sort(),[...ids].sort())
    if(j<2)assert.equal(p.ids[0],ids[0])
    assert.deepEqual(p.options,opts)
    const ready=p.status==='ready'
    const proof=p.selections.map(x=>x?.proof?.decision??(x?'other':'missing'))
    const scope=p.selections[0]?decisionScope(p.rows[0],p.selections[0]).kind:'none'
    const primary=ready&&proof.every(x=>x==='pass')&&p.selections.every(x=>x.mode!=='custom')
    const row={n,order:order.map(i=>'ABC'[i]).join(''),ready,scope,proof,primary,
      partialOrCore:primary&&['core','part'].includes(scope),core:primary&&scope==='core'}
    if(ready){
      const c=p.config
      assert.deepEqual(readRecipe(compact(p)).config,c)
      for(const k in opts)assert.equal(c[k],opts[k])
      const hash=digest(c)
      if(!configs.has(hash))configs.set(hash,{id:configs.size+1,c})
      else assert.deepEqual(configs.get(hash).c,c)
      Object.assign(row,{id:configs.get(hash).id,engine:c.engine,rule:c.engine+'.'+c.pattern})
    }
    return row
  })
})
const pool=[...configs.values()]
const tapes=new Map()
const masks=Array.from({length:32},(_,i)=>buttons(i))
const verdict=s=>s.status+'/'+s.score
// Discover successful public controls first. The scoring probe below never adapts to a tested run.
for(const item of pool){
  const c=item.c,make=await factory(c),t=await trace(c)
  const play=(change)=>apply(make(c),t.runs,change)
  const {ticksExecuted,...end}=play()
  const idle=play(()=>0),held=play(()=>16),button=play(m=>m&16),dirs=play(m=>m&15)
  const pass=t.status==='won'&&t.score===c.target&&t.reset&&ticksExecuted===t.frame&&
    digest(end)===t.end&&idle.score<c.target&&held.score<c.target
  const tape=digest(t.runs)
  if(!tapes.has(tape))tapes.set(tape,t.runs)
  Object.assign(item,{make,logic:{pass,frames:t.frame,tape,reset:t.reset,repeated:digest(end)===t.end,
    original:verdict(end),idle:verdict(idle),held:verdict(held),buttonOnly:verdict(button),directionsOnly:verdict(dirs)}})
}
const nativeTapes=tapes.size
// Sensitivity only. Keep spatial/world parameters. Never score these counterfactuals as trials.
const counter=new Map()
for(const item of pool){
  const c={...item.c,feel:'flow',tempo:'steady'}
  const k=digest(c)
  if(!counter.has(k)){
    const t=await trace(c)
    assert.equal(t.status,'won','Unsupported control in sensitivity check')
    const tape=digest(t.runs)
    if(!tapes.has(tape))tapes.set(tape,t.runs)
    counter.set(k,{c,make:item.make,tape})
  }
  item.standard=counter.get(k)
}
const probes=[...tapes.values()]
// Compare all configurations under the same exogenous tape bank. The input offset is absolute.
// No variant name, wrapper, cosmetic data, input hash, title or hint enters these signatures.
function probe(item,runs,wall){
  const {c,make}=item
  const scene=make(c)
  if(!wall){
    for(const [mask,n] of runs)for(let i=0;i<n;i++)scene.step(1/60,masks[mask])
    return verdict(scene.snapshot())
  }
  let debt=0,award=0,score=scene.snapshot().score
  const buffer=edgeBuffer()
  for(const [mask,n] of runs)for(let i=0;i<n;i++){
    const rate=clockRate(c,!!mask,award)
    award=Math.max(0,award-1000/60)
    buffer.push(mask)
    debt=advanceClock(debt,rate/60,dt=>scene.step(dt,masks[buffer.take()]))
    // Outside strike, rate does not use award, so no extra snapshot is needed.
    if(c.tempo==='strike'){
      const s=scene.snapshot()
      if(s.score>score)award=124
      score=s.score
      if(s.status!=='playing')return verdict(s)
    }
  }
  return verdict(scene.snapshot())
}
// Orthogonal probe for spatial/control responses under equal display time. Only changing
// mechanical values enter. Discard static metadata and movement also seen during idling.
const keys='x y z vx vy vz selected lane active cursor position fuel jumps held turn moves hp offset steering speed phaseTick charges crystals coins population power homes streets capture misses stars cooldown'.split(' ')
function motion(item,active){
  const {c,make}=item,scene=make(c),buffer=edgeBuffer(),samples=[]
  let award=0,debt=0,s=scene.snapshot()
  const schedule=[[2,18],[0,12],[18,9],[0,15],[4,12],[0,15],[1,15],[0,20],[16,20],[0,32],[8,18],[0,32]]
  for(const [key,n] of schedule){
    const mask=active?key:0
    for(let tick=0;tick<n&&s.status==='playing';tick++){
      const rate=clockRate(c,!!mask,award)
      award=Math.max(0,award-1000/60)
      buffer.push(mask)
      debt=advanceClock(debt,rate/60,dt=>scene.step(dt,masks[buffer.take()]))
      const next=scene.snapshot()
      if(next.score>s.score)award=124
      s=next
    }
    samples.push(Object.fromEntries(keys.filter(k=>Number.isFinite(s[k])).map(k=>[k,s[k]])))
  }
  return samples
}
function movement(item){
  const rest=motion(item,false)
  return motion(item,true).map((sample,i)=>Object.fromEntries(Object.entries(sample)
    .filter(([k])=>k in rest[i]).map(([k,v])=>[k,Math.round(100*(v-rest[i][k]))/100]).filter(([,v])=>v)))
}
for(const control of counter.values()){
  const sim=probes.map(t=>probe(control,t,false))
  assert.equal(sim[[...tapes.keys()].indexOf(control.tape)],'won/'+control.c.target)
  control.result=digest([sim,movement(control)])
}
for(const item of pool){
  const sim=probes.map(t=>probe(item,t,false))
  const real=probes.map(t=>probe(item,t,true))
  const delta=movement(item)
  assert.equal(sim[[...tapes.keys()].indexOf(item.logic.tape)],item.logic.original)
  Object.assign(item,{sim,real,delta,
    fixed:digest(sim),clocked:digest(real),measured:digest([sim,real,delta])})
}

const pooled=records.flat().filter(x=>x.ready)
const ref=x=>pool[x.id-1]
const metrics={
  engine:x=>x.engine,rule:x=>x.rule,exact:x=>x.id,
  normalized:x=>ref(x).standard.result,fixed:x=>ref(x).fixed,
  clocked:x=>ref(x).clocked,measured:x=>ref(x).measured
}
function concentration(rows){
  return Object.fromEntries(Object.entries(metrics).map(([field,key])=>{
    const dist=groups(rows.map(key)),list=Object.entries(dist).sort((a,b)=>b[1]-a[1])
    if(!list.length)return [field,{classes:0,peak:rate(0,0),per100:rate(0,total),within10:null}]
    const [winner,n]=list[0]
    const top=rows.filter(x=>String(key(x))===winner)
    return [field,{classes:list.length,peak:rate(n,rows.length),per100:rate(n,total),
      within10:10*n<=rows.length,tied:list.filter(x=>x[1]===n).length,
      onePeak:{rules:groups(top.map(r=>r.rule)),questions:top.map(x=>x.n)}}]
  }))
}
const cohort={
  playable:x=>x.ready&&ref(x).logic.pass,
  threeProof:x=>x.primary,
  threeProofPlayable:x=>x.primary&&ref(x).logic.pass,
  scoped:x=>x.partialOrCore,
  scopedPlayable:x=>x.partialOrCore&&ref(x).logic.pass,
  corePlayable:x=>x.core&&ref(x).logic.pass,
  scopedKeepA:x=>x.partialOrCore&&x.order[0]==='A'&&ref(x).logic.pass
}
function checkColumn(j){
  const a=records.map(v=>v[j]),report=original[j],s=report.summary
  const ready=a.filter(x=>x.ready),playable=a.filter(cohort.playable)
  const base={
    total,ready:ready.length,needsQuestion:total-ready.length,primary:count(a,x=>x.primary),
    tentative:count(ready,x=>!x.primary),engines:groups(ready.map(x=>x.engine)),
    variants:groups(ready.map(x=>x.rule)),distinct:distinct(ready.map(x=>x.rule)),
    weakByRole:[0,1,2].map(i=>count(a,x=>!['pass','missing'].includes(x.proof[i]))),
    missingByRole:[0,1,2].map(i=>count(a,x=>x.proof[i]==='missing')),
    onlyTimedButtonCanWin:count(ready,x=>ref(x).logic.buttonOnly==='won/'+opts.target)
  }
  const drift=Object.keys(base).filter(k=>digest(base[k])!==digest(s[k]))
  const scope=Object.fromEntries(['core','part','dossier','analogy','none'].map(k=>[k,count(a,x=>x.scope===k)]))
  if(report.gameplayScope&&digest(scope)!==digest(report.gameplayScope))drift.push('scope')
  const changed=count(a,x=>x.order!=='ABC'),sourceChanged=count(a,x=>x.order[0]!=='A')
  if(changed!==(report.changed??report.rolesChanged??0))drift.push('changed')
  const historical=Object.fromEntries(['ready','primary','offlineWithResetAndNegativeInputs','primaryWithPlay',
    'visualChangeWithControl','responseChange','bothChangedPlusPlay','bothChangedPrimaryPlusPlay',
    'errors','requests','onlyTimedButtonCanWin'].map(k=>[k,s[k]]))
  const subsets=Object.entries(cohort).map(([label,test])=>{
    const rows=a.filter(test)
    return [label,{ofAll:rate(rows.length,total),ofReady:rate(rows.length,ready.length),
      keptA:count(rows,x=>x.order[0]==='A'),keptOrder:count(rows,x=>x.order==='ABC'),
      scope:groups(rows.map(x=>x.scope))}]
  })
  const details={
    ready,playable,threeProofPlayable:a.filter(cohort.threeProofPlayable),scopedPlayable:a.filter(cohort.scopedPlayable),
    corePlayable:a.filter(cohort.corePlayable)
  }
  const merged=Object.entries(groups(ready.map(metrics.measured))).flatMap(([k,n])=>{
    const g=ready.filter(x=>metrics.measured(x)===k)
    return distinct(g.map(x=>x.rule))>1?[{n,rules:groups(g.map(x=>x.rule)),questions:g.map(x=>x.n)}]:[]
  })
  return {
    historical,recordDigest:report.recordDigest,aggregateDifferences:drift,
    current:base,changed,sourceChanged,orders:groups(a.map(x=>x.order)),scope,
    cohorts:Object.fromEntries(subsets),
    concentration:Object.fromEntries(Object.entries(details).filter(([label])=>label!=='ready'||ready.length!==playable.length)
      .map(([k,v])=>[k,concentration(v)])),
    mixedRuleResponseGroups:merged,
    failures:ready.filter(x=>!ref(x).logic.pass).map(x=>x.n),
    timedButtonOnly:ready.filter(x=>ref(x).logic.buttonOnly==='won/'+opts.target).map(x=>({n:x.n,rule:x.rule})),
    directionsOnly:groups(ready.filter(x=>ref(x).logic.directionsOnly==='won/'+opts.target).map(x=>x.rule)),
    blocked:a.filter(x=>!x.ready).map(x=>x.n)
  }
}
const result=Object.fromEntries(names.map((k,i)=>[k,checkColumn(i)]))
function transitions(a,b){
  const pairs=records.map(r=>[r[a],r[b]])
  const both=pairs.filter(([l,r])=>l.ready&&r.ready)
  const changes=Object.entries({ready:x=>x.ready,...cohort}).map(([k,test])=>[k,{
    gain:pairs.filter(([l,r])=>!test(l)&&test(r)).map(([l])=>l.n),
    loss:pairs.filter(([l,r])=>test(l)&&!test(r)).map(([l])=>l.n)
  }])
  return {
    changedOrder:count(pairs,([l,r])=>l.order!==r.order),
    changedSource:count(pairs,([l,r])=>l.order[0]!==r.order[0]),
    bothReady:both.length,
    same:Object.fromEntries(Object.entries(metrics).map(([k,f])=>[k,count(both,([l,r])=>f(l)===f(r))])),
    differentOrderSameMeasured:both.filter(([l,r])=>l.order!==r.order&&metrics.measured(l)===metrics.measured(r)).map(([l])=>l.n),
    transitions:Object.fromEntries(changes)
  }
}
function partition(rows,left,right){
  const split=(f,g)=>Object.values(Object.groupBy(rows,f)).filter(group=>distinct(group.map(g))>1).length
  return {leftSplit:split(left,right),rightSplit:split(right,left)}
}
const cross={
  ruleVsNormalized:partition(pooled,metrics.rule,metrics.normalized),
  ruleVsMeasured:partition(pooled,metrics.rule,metrics.measured),
  readyObservations:pooled.length,uniqueReadyQuestions:count(records,v=>v.some(x=>x.ready)),
  primaryObservations:count(pooled,x=>x.primary),uniquePrimaryQuestions:count(records,v=>v.some(x=>x.primary)),
  byQuestion:Object.fromEntries(Object.entries(metrics).map(([k,key])=>{
    const perRow=records.map(v=>distinct(v.filter(x=>x.ready).map(key)))
    return [k,{allQuestions:distinct(pooled.map(key)),questionThenValue:perRow.reduce((n,v)=>n+v,0),
      uniqueValuesPerQuestion:groups(perRow)}]
  })),
  originalToLock:transitions(0,1),lockToFree:transitions(1,2),originalToFree:transitions(0,2)
}
// One counterexample per distinction, chosen mechanically. Do not use record identity in the test.
function example(match){
  for(let j=0;j<3;j++){
    const col=records.map(x=>x[j]).filter(x=>x.ready)
    for(const a of col)for(const b of col){
      if(a.n>=b.n||!match(a,b))continue
      const q={policy:names[j],questions:[a.n,b.n],rules:[a.rule,b.rule],profiles:[a.id,b.id]}
      for(const k of ['sim','real']){
        const l=ref(a)[k],r=ref(b)[k],at=l.findIndex((v,i)=>v!==r[i])
        if(at>=0)q[k]={tapeIndex:at,results:[l[at],r[at]]}
      }
      return q
    }
  }
  return null
}
const examples={
  sameRuleDifferentResult:example((a,b)=>a.rule===b.rule&&ref(a).fixed!==ref(b).fixed),
  sameSimulationDifferentClock:example((a,b)=>a.rule===b.rule&&ref(a).fixed===ref(b).fixed&&ref(a).clocked!==ref(b).clocked),
  differentConfigSameMeasured:example((a,b)=>a.id!==b.id&&ref(a).measured===ref(b).measured),
  differentRuleSameClocked:example((a,b)=>a.rule!==b.rule&&ref(a).clocked===ref(b).clocked),
  differentRuleSameMeasured:example((a,b)=>a.rule!==b.rule&&ref(a).measured===ref(b).measured)
}
const evidence={
  synthetic:true,humanEvidence:false,graphicsRerun:false,identity,
  sourceHashes:original.map(digest),historicalRowDigestReverified:false,
  probeBank:{nativeTapes,withControls:tapes.size,hashes:[...tapes.keys()],configurations:pool.length,
    controls:counter.size,normalization:{feel:'flow',tempo:'steady'},wallHz:60},
  result,cross,examples,
  rows:records.map((r,i)=>({n:i+1,policies:Object.fromEntries(r.map(({n,...v},j)=>{
    assert.equal(n,i+1)
    return [names[j],v]
  }))})),
  profiles:pool.map(({id,c,logic,standard,fixed,clocked,measured})=>({id,
    rule:c.engine+'.'+c.pattern,world:c.world,feel:c.feel,tempo:c.tempo??null,
    configDigest:digest(c),logic,normalized:standard.result,fixed,clocked,measured}))
}
const dest=file(next?'../../../docs/pm/evidence/round'+edition+'/strict.json':'./audit.json')
const args=process.argv.slice(2)
assert.ok(args.length<=1&&[undefined,'--record','--current'].includes(args[0]))
if(args[0]==='--record')writeFileSync(dest,JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
if(!args.length){
  const expected=JSON.parse(readFileSync(dest,'utf8'))
  assert.equal(digest(evidence),digest(expected),'Current public replay differs. Use --current to inspect without replacing the evidence.')
}
console.table(names.map(k=>{
  const r=result[k],c=r.cohorts,d=r.concentration.playable
  return {policy:k,ready:r.current.ready,logic:c.playable.ofAll.n,primary:c.threeProofPlayable.ofAll.n,
    scoped:c.scopedPlayable.ofAll.n,core:c.corePlayable.ofAll.n,rulePeak:d.rule.peak.n,normalizedPeak:d.normalized.peak.n,
    measuredPeak:d.measured.peak.n,aggregateDrift:r.aggregateDifferences.join(',')}
}))
console.log('synthetic only, digest',digest(evidence))
if(args[0]==='--current')console.log(JSON.stringify({result,cross,examples}))
