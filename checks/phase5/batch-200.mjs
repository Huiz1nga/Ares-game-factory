// Join the immutable questions, the actual recipe selector, the geometry probes
// and step-by-step controller runs. No blind question is replaced by a suggested order.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {profiles,byId,plan,compact,readRecipe} from '../../studio/forge/recipe.mjs'
import {compose} from '../../fusion/forge/index.mjs'
import {archive,blind,digest,distribution,opts,readJSON,save} from './common.mjs'
import {checkTriple,scenario} from './compose.mjs'
import {matrix,clusters} from './runtime.mjs'
import {trigger,frame200} from './draw-200.mjs'
import {prove} from './proof-200.mjs'
const [input='run-200-stable.json',output]=process.argv.slice(2)
assert.match(input,/^run-200-[a-z0-9-]+\.json$/)
if(output){
  assert.match(output,/^batch-200-[a-z0-9-]+\.json$/)
  assert(!existsSync(new URL(output,import.meta.url)),'保留已有记录')
}
const run=readJSON(input),old=readJSON('run-03.json')
assert.equal(run.status,'technical_checks_completed')
const names=[...Object.keys(run.before),'studio/forge/recipe.mjs','production/forge/drive/tests/driver.mjs',
  'production/forge/jump/tests/replay.mjs','production/forge/fly/tests/replay.mjs']
const stamp=()=>Object.fromEntries(names.map(f=>[f,digest(readFileSync(new URL('../../'+f,import.meta.url)))]))
const before=stamp(),start=new Date().toISOString()
for(const [f,v] of Object.entries(run.before))assert.equal(before[f],v,'取证后源码变化，请按原题另存新批次 '+f)
const first=readJSON('random-200-first.json'),actual=trigger()
assert.deepEqual(actual.rows,first.rows,'工作台随机输出改变，保留首次结果')
assert.equal(actual.calls,first.calls)
assert.equal(actual.profileHash,run.composition.stats.hash)
const b=blind(),a=archive(),f=frame200()
const proofs=Object.fromEntries(matrix.map(c=>[scenario(c),prove(c)]))
const issues=[]
for(const [key,p] of Object.entries(proofs))if(!p.ok)issues.push({key,why:p.issue})
function attempt({n,ids}){
  const missing=ids.filter(id=>!byId.has(id))
  try{
    assert.equal(new Set(ids).size,3)
    const check=checkTriple(compose,ids.map(id=>byId.get(id)||null))
    if(missing.length){
      assert.equal(check.status,'blocked')
      assert.throws(()=>plan(ids))
      return {n,ids,missing,status:'blocked',why:check.gaps[0]}
    }
    const x=plan(ids)
    assert.deepEqual(x.ids,ids)
    assert.deepEqual(x.rows.map(p=>p.id),ids)
    assert.deepEqual(x.options,opts)
    assert.equal(check.status,x.status)
    if(x.status==='blocked'){
      assert(x.config==null)
      assert.throws(()=>readRecipe(compact(x)))
      return {n,ids,status:x.status,why:x.gaps[0]}
    }
    assert.deepEqual(x.config,check.config)
    const back=readRecipe(JSON.parse(JSON.stringify(compact(x))))
    assert.deepEqual(back.config,x.config)
    assert.deepEqual(back.ids,ids)
    assert.deepEqual(x.contributions,check.contributions)
    const evidence=run.runtime.evidence[check.key]
    return {n,ids,status:x.status,key:check.key,reloaded:true,
      verified:!!evidence&&!evidence.issue,won:!!proofs[check.key]?.ok}
  }catch(e){issues.push({n,ids,why:e.message.slice(0,160)});return {n,ids,status:'issue'}}
}
function hit(rows){
  const result=rows.map(attempt)
  const accepted=result.filter(x=>x.status==='ready')
  const won=accepted.filter(x=>x.won&&x.verified)
  const keys=won.map(x=>x.key)
  const grouped=clusters(won,run.runtime.evidence)
  const frequency=fn=>Object.fromEntries(distribution(keys.map(fn)).top)
  const largest=x=>({count:x.top[0]?.[1]||0,ofAll:100*(x.top[0]?.[1]||0)/result.length,
    ofSuccessful:won.length?100*(x.top[0]?.[1]||0)/won.length:null})
  const detailed=distribution(keys), sources=distribution(won.flatMap(x=>x.ids))
  return {total:result.length,ready:accepted.length,blocked:result.filter(x=>x.status==='blocked').length,
    won:won.length,wonOfAll:100*won.length/result.length,wonOfReady:accepted.length?100*won.length/accepted.length:null,
    uniqueInputs:new Set(result.map(x=>x.ids.join('/'))).size,defaultControl:keys.filter(k=>k.endsWith('/flow')).length,
    groups:grouped,top:detailed.top[0],topShare:largest(grouped.withGeometry),topInteraction:largest(grouped.interaction),
    topSource:sources.top[0],sourceShare:largest(sources),profileReach:[0,1,2].map(i=>new Set(won.map(x=>x.ids[i])).size),
    counts:Object.fromEntries(['engine','world','pattern','feel'].map((key,i)=>[key,frequency(k=>k.split('/')[i])])),
    sequenceHash:digest(rows.map(x=>x.ids)),first:result[0],result}
}
const batches={full:hit(b.rows),prior30:hit(a.rows),archive200:hit(f.rows),
  priorStrict:hit(old.composition.selected),strict200:hit(run.composition.selected),workbench:hit(first.rows)}
for(const [key,source] of [['full','full'],['prior30','within'],['strict200','selected']]){
  assert.deepEqual(batches[key].result.map(x=>[x.ids,x.status,x.key]),run.composition[source].map(x=>[x.ids,x.status,x.key]))
}
const delta=Object.fromEntries([['full','full'],['prior30','within'],['priorStrict','selected']].map(([k,src])=>[k,
  batches[k].result.filter((x,i)=>x.status!==old.composition[src][i].status||x.key!==old.composition[src][i].key).map(x=>x.n)]))
const after=stamp()
if(digest(before)!==digest(after)||digest(profiles)!==actual.profileHash)issues.push('运行过程中模块或档案变化')
const report={synthetic:true,humanEvidence:false,input,inputDigest:digest(run),before,after,start,finish:new Date().toISOString(),
  firstDraws:[b.drawHash,a.drawHash,f.drawHash,first.sequenceHash],profileHash:actual.profileHash,
  attempts:matrix.length,passed:Object.values(proofs).filter(x=>x.ok).length,proofs,batches,delta,issues}
if(output)save(output,report)
console.log(JSON.stringify({synthetic:true,delta,attempts:report.attempts,passed:report.passed,issues:issues.slice(0,2),
  batches:Object.fromEntries(Object.entries(batches).map(([k,x])=>[k,{total:x.total,ready:x.ready,won:x.won,inputs:x.uniqueInputs,
    interactions:x.groups.interaction.unique,geometry:x.groups.withGeometry.unique,top:x.top,topShare:x.topShare.ofSuccessful}]))},null,2))
if(issues.length)process.exitCode=1
