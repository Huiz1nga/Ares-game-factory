import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,offer,plan,question} from '../../../studio/forge/all.mjs'
import {actionMenu,previewAction,manualAction,actionList} from '../../../studio/forge/action-menu.mjs'
import {entryKey} from '../../../studio/forge/refine.mjs'
import {goalsFor} from '../../../production/goals/index.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {inspectGameplay} from '../../role-evidence/index.mjs'
import {scopeFor} from '../../role-match/index.mjs'
import {mergeActions,verifiedChoice,effects,activeHint} from './index.mjs'
import {demonstrate} from './probes.mjs'
import {open,trio} from './inputs.mjs'

const candidate=profiles.findIndex(r=>{
 const key=inspectGameplay(r,{decisionScope,scopeFor}).alternate
 return key&&actionList(r).findIndex(x=>x.code===key)>0
})
const noMove=({groups,context},expect)=>{
 const result=mergeActions(groups,context)
 assert.equal(result.advice,null)
 assert.equal(result.groups,groups)
 if(expect)assert.equal(result.reason,expect)
}
test('public preview consumes the same group, slot and item, leaves the draft untouched',()=>{
 assert.ok(candidate>=0,'The optional move is no longer present in the public catalogue')
 const {groups,context,plan:p}=open(trio(candidate))
 const initial=groups.map(g=>g.options.map(o=>o.code))
 const output=mergeActions(groups,context),{group,item}=output.advice
 const {versions,index,edits}=context
 assert.equal(output.groups[0],group)
 assert.equal(group.options[0],item)
 assert.equal(group.index,index)
 const next=previewAction(versions,edits,group,item)
 assert.deepEqual(next.trial.plan.ids,p.ids)
 assert.deepEqual(next.trial.plan.selections.slice(1),p.selections.slice(1))
 assert.equal(next.trial.plan.selections[0],item.value)
 assert.notEqual(next.trial.plan.config.engine,p.config.engine)
 assert.equal(next.edits.size,1)
 assert.equal(edits.size,0)
 assert.deepEqual(initial,groups.map(g=>g.options.map(o=>o.code)))
 assert.equal(groups[0].options.findIndex(x=>x.active),group.options.findIndex(x=>x.active))
 assert.deepEqual(actionMenu(versions,index,edits),groups)
})
test('all eight author lock states processed explicitly; unspecified state blocks',()=>{
 const ids=trio(candidate)
 for(let mask=1;mask<8;mask++)noMove(open(ids,{pinned:[1,2,4].map(x=>!!(mask&x))}),'locked')
 const current=open(ids)
 const {pinned,...rest}=current.context
 noMove({...current,context:rest},'context')
 noMove({...current,context:{...rest,pinned,locked:true}},'locked')
 assert.ok(mergeActions(current.groups,current.context).advice)
})
test('manual, saved, role-specific drafts, and a non-default play choice remain protected',()=>{
 const ids=trio(candidate),current=open(ids)
 const first=current.plan.selections[0].key
 for(const key of [first,current.groups[0].options[0].value.key,'~deck.switch']){
   const saved=plan(ids,{picks:[key,null,null]})
   noMove(open(ids,{base:saved}),'locked')
   const edits=new Map([[entryKey(current.plan,0),key]])
   noMove(open(ids,{edits}),'locked')
 }
 for(const [slot,key] of [[1,'~neon.base'],[2,'~weight.standard']]){
   noMove(open(ids,{edits:new Map([[entryKey(current.plan,slot),key]])}),'locked')
 }
 const {versions,index}=current.context
 const group=manualAction(versions,index,current.groups[0].options[0].code)
 assert.equal(group.options[0].value.mode,'custom')
 noMove({groups:[group],context:current.context},'stale')
})
test('actual challenge and author answer give no advice',()=>{
 const ci=profiles.findIndex(p=>p.engine&&goalsFor({...offer(p,0),target:5}))
 assert.ok(ci>=0)
 const challenge=plan(trio(ci),{challenge:'decision'})
 const exercise=open(challenge.ids,{base:challenge})
 noMove(exercise,'challenge')
 assert.equal(exercise.groups.length,0)
 const qi=profiles.findIndex(r=>question(r,0)?.choices.some(c=>offer(r,0,'?'+c.value)))
 assert.ok(qi>=0)
 const q=profiles[qi],answer=question(q,0).choices.find(c=>offer(q,0,'?'+c.value))
 const base=plan(trio(qi),{picks:['?'+answer.value,null,null]})
 assert.equal(base.selections[0].mode,'custom')
 noMove(open(base.ids,{base}),'locked')
})
test('different versions, stale permutations, copied titles and lost edits all fail closed',()=>{
 const item=open(trio(candidate)),{groups,context,plan:p}=item
 const g=groups[0],r=p.rows[0]
 const pretend={...g,row:{...r,title:r.title}}
 noMove({groups:[pretend],context},'different-order')
 noMove({groups:[{...g,order:[g.order[0],g.order[2],g.order[1]]}],context},'stale')
 const stale=context.versions.map((v,i)=>i===context.index?{...v,lost:[1]}:v)
 noMove({groups,context:{...context,versions:stale}},'locked')
 noMove({groups:groups.slice(1),context},'different-order')
 const other=open(trio((candidate+1)%profiles.length))
 noMove({...other,groups})
})
test('same engine, label or localized UI alone cannot endorse an analogy',()=>{
 const {groups,context}=open(trio(candidate))
 const {item,group}=mergeActions(groups,context).advice
 assert.ok(verifiedChoice(group.row,item))
 for(const patch of [{origin:'idea'},{origin:'author'},{extra:{tag:'same'}},{value:{...item.value}},
   {rule:{...item.rule,choice:'文字不同'}}])
   assert.ok(!verifiedChoice(group.row,{...item,...patch}))
 assert.ok(!verifiedChoice({...group.row},item))
 const weak=profiles.find(r=>actionList(r).some(v=>v.origin==='source'&&scopeFor(r,v.value).kind==='analogy'))
 const localized=actionList(weak).find(v=>v.origin==='source'&&scopeFor(weak,v.value).kind==='analogy')
 assert.ok(!verifiedChoice(weak,localized))
})
test('an actual offer on the same work with A kept but B and C exchanged cannot be reused',()=>{
 let example
 for(let i=0;i<profiles.length;i++){
   const p=open(trio(i,'ring'))
   if(p.groups.some(g=>g.row===p.plan.rows[0]&&g.index!==p.context.index)){example=p;break}
 }
 assert.ok(example)
 noMove(example)
})
test('input-only paired trials on all attested branches: four worlds, three responses, levels and targets',()=>{
 let count=0
 for(const code of Object.keys(effects)){
   const [engine,pattern]=code.split('.')
   for(const world of ['alpine','ink','neon','dusk'])
    for(const feel of ['flow','weight','snap'])
     for(const difficulty of ['easy','normal','hard'])
      for(const target of [3,5,7]){
       const config={engine,pattern,world,feel,difficulty,target,seed:1+count*19%9999}
       const result=demonstrate(config)
       assert.notDeepEqual(result.a,result.b)
       count++
      }
 }
 assert.equal(count,432)
})


test('a second column already showing the same move is not duplicated',()=>{
 const {context,groups}=open(trio(candidate))
 const x=mergeActions(groups,context).advice
 const another={...groups[1],options:[x.item]}
 noMove({context,groups:[groups[0],another]},'duplicate-first')
})
test('current move on a later slide is reachable by the shortest arrow path',()=>{
 const example=profiles.findIndex(row=>actionList(row).findIndex(v=>v.value===offer(row,0))>=3)
 assert.ok(example>=0)
 const {context,groups,plan:p}=open(trio(example))
 const hint=activeHint(groups,context.index),size=groups[0].options.length
 assert.equal(hint.key,p.selections[0].key)
 assert.equal((hint.delta+size)%size,hint.position)
 assert.ok(Math.abs(hint.delta)<=size/2)
 assert.equal(activeHint([],context.index),null)
})

