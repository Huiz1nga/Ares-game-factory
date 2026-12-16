// Replay fixed button sequences without the HUD, name, palette or options in the trace.
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
import {discover} from '../../studio/forge/discover.mjs'
import {randomTrio,plan,compact,readRecipe,defaults} from '../../studio/forge/recipe.mjs'
import {prove,repeat} from '../phase5/proof-200.mjs'
import {axes,clusters,matrix} from '../phase5/runtime.mjs'
import {digest} from '../phase5/common.mjs'
import {now,sum,stat,counts,read,save,hashFiles,modules,key,mode,empty,factories} from './lib.mjs'
const before=hashFiles(modules),start=now()
const stored=read('checks/phase5/run-200-release.json'), archived=read('checks/phase5/batch-200-live.json')
const issues=[]
const changed=Object.keys(stored.before).filter(f=>before[f]!==stored.before[f])
if(changed.length)issues.push('与 108 组合的发行版摘要不同 '+changed.join(','))
const n=x=>Math.round((x??0)*1000)
function readMotion(s){
  return [s.status,s.score,...[s.x,s.y,s.z,s.offset,s.vx,s.vy,s.distance,s.speed,s.lateralSpeed].map(n)]
}
function readMap(s){
  return [n(100*(s.curvature||0)),n(s.nextGate),n(s.gate?.x),n(s.gate?.y),n(s.gate?.z),
    ...(s.platforms||[]).flatMap(p=>[n(p.x),n(p.y),n(p.width)])]
}
function trial(c,moving){
  const scene=factories[c.engine]({...c})
  const path=[],map=[]
  let s=scene.snapshot()
  for(let i=0;i<480&&s.status==='playing';i++){
    const t=i%120
    const input=moving?{left:t>=60&&t<92,right:t<40,up:t<20,down:t>=88,action:t>=10&&t<40}:{...empty}
    scene.step(1/60,input)
    s=scene.snapshot()
    if(i%6===0||s.status!=='playing'){
      path.push(readMotion(s))
      map.push(readMap(s))
    }
  }
  return {motion:sum(path),layout:sum(map),score:s.score,terminal:s.status}
}
const measurements={}
for(const c of matrix){
  const k=key(c)
  try{
    const idle=trial(c,false),played=trial(c,true)
    const old=archived.proofs[k],priorTape=repeat(factories[c.engine]({...c}),old.runs)
    const p=prove(c)
    const geometry=stored.runtime.evidence[k]
    const independent=sum([idle.motion,played.motion,idle.layout,played.layout])
    const summary={idle,played,independent,mode:mode(c),recipe:k,priorWon:priorTape.status==='won'&&priorTape.score===5,
      oldScores:same(priorTape.scores,old.live.scores),oldStateHash:priorTape.finalHash===old.live.finalHash,
      scoreFrames:p.live?.scores.map(x=>x[0]),firstPoint:p.live?.scores[0]?.[0]/60,won:p.ok,replayed:same(p.live,p.replay),
      tape:p.inputHash,distinctInput:idle.motion!==played.motion,geometryReplay:geometry.replay.samePixels&&geometry.replay.samePath}
    if(!summary.won||!summary.replayed||!summary.distinctInput||!summary.geometryReplay)issues.push({k,why:p.issue||'反馈或重放异常'})
    measurements[k]=summary
  }catch(e){issues.push({k,why:e.message.slice(0,160)})}
}
function draw(selector,seed,full=false){
  let state=seed,calls=0
  const rng=()=>{calls++;return (state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296}
  const rows=[],ready=[]
  for(let i=1;i<=1000;i++){
    const row={n:i}
    rows.push(row)
    try{
      row.ids=selector(rng)
      assert.equal(new Set(row.ids).size,3)
      const p=plan(row.ids,defaults)
      assert.equal(p.status,'ready')
      assert.deepEqual(p.ids,row.ids)
      if(full){
        const again=readRecipe(JSON.parse(JSON.stringify(compact(p))))
        assert.deepEqual(again.config,p.config)
        assert.deepEqual(again.ids,row.ids)
      }
      const k=key(p.config)
      assert(measurements[k]?.won)
      ready.push({status:'ready',key:k,ids:row.ids})
    }catch(e){row.issue=e.message.slice(0,160)}
  }
  const behavior=stat(ready.map(r=>measurements[r.key].independent))
  const base={seed,calls,ready:ready.length,rejected:rows.filter(r=>r.issue),first:rows[0],sequence:digest(rows),
    measuredClasses:behavior.unique,measuredPeak:behavior.top?.[1],peakPct:behavior.maxPercent}
  if(!full)return base
  const byRole=[0,1,2].map(i=>stat(ready.map(r=>r.ids[i])))
  return {...base,rows,byRole,mode:stat(ready.map(r=>measurements[r.key].mode)),behavior,
    configs:stat(ready.map(r=>r.key)),fromRelease:clusters(ready,stored.runtime.evidence),
    names:stat(ready.flatMap(r=>r.ids)),uniqueInputs:new Set(ready.map(r=>r.ids.join('|'))).size}
}
const strategies={}
for(const [name,f] of [['uniform',randomTrio],['grouped',discover]]){
  const sample=draw(f,42,true)
  const others=Array.from({length:20},(_,i)=>draw(f,i+1))
  const peaks=others.map(s=>s.measuredPeak)
  strategies[name]={sample,others,range:[Math.min(...peaks),Math.max(...peaks)]}
  if(sample.ready!==1000||others.some(x=>x.ready!==1000))issues.push(name+' 存在编排或重放问题')
}
const originalSequence=same(strategies.uniform.sample.rows,read('checks/phase5/random-200-first.json').rows)
if(!originalSequence)issues.push('原抽号漂移')
const values=Object.values(measurements)
const totals={tested:values.length,won:values.filter(x=>x.won&&x.replayed).length,
  replayOldTape:values.filter(x=>x.priorWon).length,sameOldScoreFrames:values.filter(x=>x.oldScores).length,
  sameOldStateHashes:values.filter(x=>x.oldStateHash).length,
  movementClasses:new Set(values.map(x=>sum([x.idle.motion,x.played.motion]))).size,
  withLayout:new Set(values.map(x=>x.independent)).size,
  distinctWinningInputs:new Set(values.map(x=>x.tape)).size,
  idleScores:counts(values.map(x=>x.idle.score)),fixedTapeScores:counts(values.map(x=>x.played.score)),
  firstPointTimes:Object.fromEntries(Object.keys(factories).map(e=>{
    const times=values.filter(x=>x.mode.startsWith(e+'/')).map(x=>x.firstPoint)
    return [e,[Math.min(...times),Math.max(...times)]]
  }))}
const after=hashFiles(modules)
if(!same(before,after))issues.push('运行中摘要变化')
const record={synthetic:true,humanEvidence:false,start,finish:now(),before,after,changed,originalSequence,
  releaseAxes:axes(stored.runtime.evidence),measurements,totals,strategies,issues}
save(process.argv[2],record)
console.log(JSON.stringify({totals,originalSequence,issues:issues.slice(0,3),...Object.fromEntries(Object.entries(strategies).map(([k,v])=>[k,
  {modes:v.sample.mode.unique,peak:v.sample.mode.top,measured:v.sample.measuredClasses,max:v.sample.measuredPeak,
    first:v.sample.first,range:v.range,profiles:v.sample.byRole.map(x=>x.top),config:v.sample.configs.unique,full:v.sample.fromRelease.withGeometry.unique}]))}))
if(issues.length)process.exitCode=1
