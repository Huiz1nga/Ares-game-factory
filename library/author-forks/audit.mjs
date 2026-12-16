// Full library replay. Recompute in memory, save only aggregates, engine
// signatures and a small anonymised set of phrase pairs for a second reading.
import {profiles,offer,describe} from '../../fusion/weave/catalog.mjs'
import {plan,compact,readRecipe} from '../../studio/forge/all.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {stamp} from '../actions/binding.mjs'
import {records} from '../live-catalog.mjs'
import {explainFork} from './index.mjs'
import {task} from './scenes.mjs'
import {probe,digest} from './probe.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const save=process.argv.includes('--save'),check=process.argv.includes('--check')
assert.ok(!(save&&check))
const byId=new Map(records.map(r=>[r.id,r]))
const tally=(arr,key)=>arr.reduce((o,x)=>{const k=key(x);o[k]=(o[k]||0)+1;return o},{})
const all=[],available=[],menus=[],seen=new Set()
const power={none:0,dossier:0,analogy:0,idea:0,part:1,core:2}
let total=0,selected=0,plans=0,confirm=0
// Two unrelated, deterministic support slots exercise the current planner,
// leaving the selected reference for play in the first position throughout.
const tails=[1,2].map(i=>profiles.filter(p=>!p.editorial&&p.available[i][0]?.proof.decision==='pass'))
for(const row of profiles){
 const list=row.available[0]
 const before=digest(list)
 const id=stamp(byId.get(row.id))
 const q=explainFork(row)
 const inputs=list.map(v=>[v.key,v.proof.decision,v.mode])
 menus.push([id,inputs,q])
 for(const v of list){
   seen.add(v.key)
   total++
   const result=explainFork(row,v)
   assert.deepEqual(result,explainFork(row,v.key))
   if(v===list[0])assert.deepEqual(result,q)
   if(!result){
     assert.ok(list.every(other=>task(other)===task(v)))
     continue
   }
   selected++
   assert.equal(result.selected,v.key)
   assert.equal(result.choices[0].key,v.key)
   const match=result.choices.map(x=>offer(row,0,x.key))
   assert.ok(match.every(x=>list.includes(x)))
   assert.notEqual(task(match[0]),task(match[1]))
   assert.equal(result.crossFamily,match[0].engine!==match[1].engine)
   for(const [i,x] of result.choices.entries()){
     const source=match[i]
     assert.equal(x.needsConfirmation,source.proof.decision==='confirm')
     if(x.needsConfirmation)assert.equal(x.kind,'idea')
     if(x.kind!=='idea')assert.ok(power[x.kind]<=power[decisionScope(row,source).kind])
   }
 }
 assert.equal(digest(list),before)
 if(list.length<2){assert.equal(q,null);continue}
 const pack={id,row,q}
 all.push(pack)
 if(!q)continue
 available.push(pack)
 const ids=[row.id]
 tails.forEach(group=>ids.push(group.find(p=>!ids.includes(p.id)).id))
 const configs=q.choices.map(x=>{
    const result=plan(ids,{picks:[x.key,null,null]})
    assert.equal(result.config?.engine+'.'+result.config?.pattern,x.key)
    assert.equal(result.tentative.includes(0),x.needsConfirmation)
    const restored=readRecipe(compact(result))
    assert.equal(restored.selections[0].key,x.key)
    assert.equal(restored.tentative.includes(0),x.needsConfirmation)
    assert.deepEqual(result.config,restored.config)
    plans++
    if(x.needsConfirmation)confirm++
    const {engine,pattern,...rest}=result.config
    return rest
 })
 assert.deepEqual(...configs)
}
const detail=({q})=>q.choices.map(x=>x.kind).join('+')
const cross=all.filter(x=>new Set(x.row.available[0].map(v=>v.engine)).size>1)
const seed='author-forks.N.1'
// Replay exactly the initial 35 anonymised rows. A refusal stays in the ledger.
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
const prior=read('sample-initial.json')
assert.equal(digest(prior),read('counts-initial.json').sample)
const examples=prior.map(({no,id})=>{
 const {q,row}=all.find(x=>x.id===id)
 if(!q)return {no,id,question:null,choices:[]}
 return {no,id,question:q.question,choices:q.choices.map(x=>({
    ...x,previous:describe(offer(row,0,x.key),0)
 }))}
})
const {supported,...verification}=await probe()
const summary={seed,inputAndOutput:digest(menus),records:profiles.length,offers:total,selectionVariants:seen.size,selectedAnswerable:selected,
  multi:all.length,withDifferentEngine:cross.length,answerable:available.length,
  crossFamily:available.filter(o=>o.q.crossFamily).length,sameFamily:available.filter(o=>!o.q.crossFamily).length,
  sameDespiteOtherEngine:cross.filter(o=>o.q&&!o.q.crossFamily).length,
  collapsed:tally(all.filter(x=>!x.q),x=>x.row.available[0][0].engine),
  levels:tally(available,detail),confirmations:tally(available,x=>x.q.choices.filter(y=>y.needsConfirmation).length),
  usedVariants:new Set(available.flatMap(x=>x.q.choices.map(v=>v.key))).size,
  primary:tally(available,x=>x.row.available[0][0].engine),
  plansReplayed:plans,preservedTentative:confirm,verification,examples:examples.length,declined:examples.filter(x=>!x.question).length,sample:digest(examples)}
for(const [path,value] of Object.entries({'counts.json':summary,'sample.json':examples,'probes.json':supported})){
 const file=new URL(path,import.meta.url)
 if(save)writeFileSync(file,JSON.stringify(value,null,2)+'\n',{flag:'wx'})
 if(check)assert.equal(digest(JSON.parse(readFileSync(file,'utf8'))),digest(value),path+' changed; run audit.mjs without flags for live counts')
}
console.log(summary)
console.log({
 distinctCrossAvailable:all.filter(({row})=>row.available[0].slice(1).some(v=>
   v.engine!==row.available[0][0].engine&&task(v)!==task(row.available[0][0]))).length,
 editorialKept:available.filter(({q})=>q.choices[0].editorial).length,
 bothSupported:tally(available.filter(({q})=>q.choices.every(c=>c.kind!=='idea')),x=>x.q.crossFamily?'cross':'within')
})
if(check){
 const notes=readFileSync(new URL('review.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1).map(r=>r.split('\t'))
 assert.equal(notes.length,examples.length)
 for(const [i,[no,grade,note]] of notes.entries()){
   assert.equal(+no,examples[i].no)
   assert.ok(['清楚','有限','重叠'].includes(grade)&&note?.length>=10)
 }
 console.log({firstReading:tally(notes,n=>n[1])})
}
if(process.argv.includes('--view')){
 for(const x of examples)console.log(x.no,...x.choices.map(o=>o.level+' '+o.previous+' => '+o.action+' / '+o.effect+' / '+o.cost+' / '+o.loss))
}
