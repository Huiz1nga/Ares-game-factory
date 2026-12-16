import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {locked,plans,groups} from './freeze.mjs'
import {decisionClip,availableClips,createPair} from './index.mjs'
import {decorate} from '../../../studio/forge/finish.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
const file=f=>new URL(f,import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const json=f=>JSON.parse(readFileSync(file(f)))
const o=json('observations.json'),visual=json('visual.json')
const makers=new Map()
for(const g of groups){
 const {createScene}=await import('../../../production/forge/'+g.engine+'/index.mjs')
 makers.set(g.engine,decorate(wrapGoal(createScene)))
}
const create=c=>makers.get(c.engine)(c)
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
test('locked group, intact references and explicitly distinct origins',()=>{
 assert.deepEqual(locked,o.locked)
 assert.equal(plans.length,75)
 assert.equal(groups.length,25)
 for(const g of groups){
   assert.equal(new Set(g.ids).size,3)
   assert.ok(g.plans.every(p=>same(p.recipe.ids,g.ids)))
   assert.equal(new Set(g.plans.map(p=>JSON.stringify({...p.config,pattern:null}))).size,1)
   for(const p of g.plans)assert.deepEqual(JSON.parse(JSON.stringify(readRecipe(p.recipe).config)),p.config)
 }
})
test('API independently replays both complete screen traces, even when the clocks differ',()=>{
 assert.equal(availableClips().length,o.stats.verified)
 for(const p of plans){
   const c=p.config,m=o.entries.find(x=>x.key===p.key)
   if(!m.valid){assert.equal(decisionClip(c),null);continue}
   const pair=createPair(c,create)
   const initial=pair.snapshot()
   assert.deepEqual(initial[0],initial[1])
   const traces=[[],[]]
   let first=-1
   while(pair.step()){
     const snapshots=pair.snapshot()
     if(first<0&&!same(...snapshots.map(s=>s.pressed)))first=pair.frame-1
     snapshots.forEach((s,i)=>{
       assert.doesNotMatch(s.line,/undefined|NaN/)
       traces[i].push(JSON.stringify(s.state))
     })
   }
   assert.equal(first,m.first,p.key)
   assert.ok(m.duration>=30&&m.persisted>=30&&m.frames<=3600)
   assert.notDeepEqual(m.matched[0],m.matched[1])
   assert.deepEqual(traces.map(t=>sha(t.join('\n'))),m.digestTakes,p.key)
   const end=pair.snapshot()
   assert.notEqual(end[0].line,end[1].line,p.key)
   assert.deepEqual(end.map(x=>x.line),visual.ends.find(x=>x.key===p.key).lines,p.key)
   assert.deepEqual(pair.seek(0),initial)
   assert.deepEqual(pair.seek(m.frames),end)
   pair.reset()
   assert.deepEqual(pair.snapshot(),initial)
 }
})
test('a different seed or target cannot silently borrow the demonstration',()=>{
 for(const p of plans){
   const c=p.config
   assert.equal(decisionClip({...c,seed:c.seed%9999+1}),null)
   assert.equal(decisionClip({...c,target:3}),null)
   assert.equal(decisionClip({...c,challenge:'decision'}),null)
 }
})
test('longer identical inputs distinguish the initially tied mechanics in this group',()=>{
 const {uncovered,trialsByEngine}=json('extended.json')
 assert.equal(o.cross.length,150)
 assert.ok(o.stats.matchingTrace.length>0)
 assert.deepEqual(uncovered,[])
 for(const [a,b] of o.stats.matchingTrace)assert.ok(trialsByEngine.some(t=>t.opened.some(([x,y])=>x===a&&y===b)))
})
test('offline bundle and touch evidence relate to the same bytes',()=>{
 const report=json('bundle.json')
 assert.equal(sha(readFileSync(file('index.html'))),report.sha256)
 assert.equal(visual.sha,report.sha256)
 assert.equal(visual.ends.length,75)
 assert.ok(visual.offline&&!visual.errors.length&&!visual.requests.length)
 assert.ok(visual.ends.every(x=>!x.wide&&!x.overflow))
})

