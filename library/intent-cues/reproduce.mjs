import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../live-catalog.mjs'
import {facts as zh} from '../store-zh/facts.mjs'
import {facts as en} from '../semantics/facts.mjs'
import {byId, plan, compact, readRecipe} from '../../studio/forge/all.mjs'
import {choose} from './sample.mjs'
import {intentCues} from './index.mjs'
import {sources} from './sources.mjs'

const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const hash=s=>createHash('sha256').update(s).digest('hex')
const counts=xs=>xs.reduce((r,x)=>({...r,[x]:(r[x]||0)+1}),{})
const {sample,eligible,noSummary,total,fingerprint}=read('sample.json')
const log=read('attempts.json')
const frozen=choose(records,byId,zh)
assert.equal(hash(JSON.stringify(sample)),fingerprint)
assert.equal(log.sampleSha256,fingerprint)
assert.equal(total,records.length)
assert.equal(noSummary,records.filter(r=>!r.summary).length)
assert.equal(eligible,frozen.pool.length)
assert.deepEqual(sample,frozen.sample,'目录首选已变，请新建批次重新对比，不覆盖旧样本。')
const lookups=new Map(records.map(r=>[r.id,r]))
const queries=new Set(log.queries.map(q=>q.id))
const pages=log.policyRequests+log.attempts.length+log.queries.length+log.queries.reduce((s,q)=>s+q.links,0)
assert.ok(pages<=300)
assert.equal(new Set(log.attempts.map(a=>a.url)).size,log.attempts.length)
assert.equal(log.attempts.filter(a=>a.reason==='evidence').length,sources.length)
for (const row of sources) {
  assert.ok(log.attempts.some(a=>a.reason==='evidence'&&a.id===row.id&&a.url===row.source.url))
  assert.ok(sample.some(x=>x.id===row.id))
  assert.ok(row.hits.length && row.source.accessed===log.date)
}
const proofs=[]
async function playBridge(id,pick) {
  const tails=Array.from(byId.values()).filter(r=>r.id!==id && r.available[1].length && r.available[2].length).slice(0,2)
  const ids=[id,...tails.map(o=>o.id)]
  const base=plan(ids)
  const p=plan(ids,{picks:[pick,null,null]})
  assert.equal(p.status,'ready')
  assert.equal(p.selections[0].mode,'custom')
  assert.equal(p.selections[0].confidence,'manual')
  const recipe=compact(p)
  assert.equal(recipe.options.picks[0],pick)
  const replayed=readRecipe(JSON.parse(JSON.stringify(recipe)))
  assert.deepEqual(p.config,replayed.config)
  const {engine,pattern}=p.config
  assert.equal(pick,'~'+engine+'.'+pattern)
  assert.ok(['logic','workshop','collect','traverse','quest'].includes(engine))
  const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
  const driver=await import('../../production/forge/'+engine+'/tests/replay.mjs')
  const input=driver.makeDriver ? driver.makeDriver(p.config) : snapshot=>driver.route(snapshot)
  const scene=createScene(replayed.config), start=scene.snapshot()
  assert.equal(start.score,0)
  const steps=[],metrics={train:0,rest:0,gates:0,fuel:0}
  const nextMetrics=(before,after,keys)=>{
    if(engine==='quest'&&keys.action&&before.phase==='supply'&&after.phase!==before.phase)
      metrics[before.options[before.selected].kind]++
    if(engine==='logic'&&before.closed!==after.closed)metrics.gates++
    if(engine==='traverse'&&after.fuel>before.fuel)metrics.fuel++
  }
  let s=start,tick=0
  while(s.status==='playing'&&tick<9000){
    const keys=input(s,tick)
    const held=['left','right','up','down','action'].filter(k=>keys[k])
    if(held.length)steps.push([tick,...held])
    scene.step(1/60,keys)
    const after=scene.snapshot()
    nextMetrics(s,after,keys)
    s=after
    tick++
  }
  assert.ok(steps.length>0)
  assert.equal(s.status,'won',pick)
  assert.equal(s.score,s.target)
  const changes={
    quest:{training:metrics.train,levelUps:s.levelUps},
    logic:{gateChanges:metrics.gates,lit:s.lit?.length},
    workshop:{picked:s.picked,level:s.level,invested:s.upgrade?.invested},
    collect:{placed:s.decor?.length,turns:s.turn},
    traverse:{refillFrames:metrics.fuel,springs:s.springs?.length}
  }[engine]
  assert.ok(Object.values(changes).every(n=>Number.isFinite(n)&&n>0))
  scene.reset()
  assert.deepEqual(scene.snapshot(),start)
  for(let i=0;i<tick&&scene.snapshot().status==='playing';i++)scene.step(1/60,{})
  assert.equal(scene.snapshot().score,0)
  assert.deepEqual(plan(ids),base)
  return {base:base.status,pick,changes,recipe,status:s.status,score:s.score,tick,active:steps.length,inputs:hash(JSON.stringify(steps)),idle:scene.snapshot().status}
}
const rows=[]
for(const x of sample){
  const record=lookups.get(x.id)
  const {items}=intentCues(record,x.prior)
  const attempts=log.attempts.filter(a=>a.id===x.id)
  const state=items.length?'evidence':attempts.length?'no-evidence':queries.has(x.id)?'unverified-search':'not-checked'
  const evidence=items.map(i=>i.comparison)
  const row={title:x.title,topic:x.topic,prior:x.state,existingEnglish:Object.keys(en.get(x.steamId)?.hits||{}),
    state,attempts:attempts.map(o=>o.reason),codes:items.map(i=>i.code),evidence}
  rows.push(row)
  for(const cue of items)if(cue.bridge)proofs.push({title:x.title,comparison:cue.comparison,...await playBridge(x.id,cue.bridge.pick)})
}
const found=rows.filter(x=>x.state==='evidence')
assert.equal(rows.flatMap(x=>x.codes).length,sources.flatMap(x=>x.hits).length)
assert.equal(found.length,new Set(sources.map(r=>r.id)).size)
const stats={total,noSummary,eligible,sample:sample.length,pages,opened:log.attempts.length,requests:counts(log.attempts.map(a=>a.reason)),
  states:counts(rows.map(r=>r.state)),foundByPrior:counts(found.map(x=>x.prior)),topics:counts(found.map(r=>r.topic)),
  newVsEnglish:found.filter(r=>!r.existingEnglish.length).length,steps:counts(found.flatMap(x=>x.evidence)),
  different:found.filter(r=>r.evidence.includes('different')).length,
  related:found.filter(r=>r.evidence.includes('related')).length,
  same:found.filter(r=>r.evidence.includes('same')).length,
  questionsOnly:found.filter(r=>r.evidence.every(e=>e==='question')).length,
  won:proofs.length,inputs:proofs.map(({pick,tick,active,score,idle,changes})=>({pick,tick,active,score,idle,changes}))}
if(process.argv.includes('--write')){
  writeFileSync(new URL('../../.local/intent-cues/replay.json',import.meta.url),JSON.stringify({stats,proofs,rows},null,2)+'\n')
}
console.log(JSON.stringify(stats,null,2))

