// Run from anywhere with Node. Only --emit can write, exclusively into this directory.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {profiles,offer,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {actionList,actionMenu,previewAction} from '../../../studio/forge/action-menu.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {scopeFor} from '../../role-match/index.mjs'
import {inspectGameplay} from '../../role-evidence/index.mjs'
import {publicPath} from '../public.mjs'
import {entryKey} from '../../../studio/forge/refine.mjs'
import {mergeActions,verifiedChoice,activeHint} from './index.mjs'
import {trio,open} from './inputs.mjs'
import {demonstrate,priorWithInputs} from './probes.mjs'
const digest=s=>createHash('sha256').update(s).digest('hex')
const seal=x=>digest(JSON.stringify(x))
const count=(bag,key)=>bag[key]=(bag[key]||0)+1
const terms=row=>row.available[0].map(x=>[x.key,x.mode,x.confidence,x.rule,x.proof,x.archive,x.store?.digest])
const valid=k=>['core','part'].includes(k)
const n=profiles.length
assert.equal(n,3341)
assert.equal(new Set(profiles.map(x=>x.id)).size,n)
const total={works:n,menuCount:0,options:0,wide:0,activeBeyondThree:0,sourceButWeak:0,weakKinds:{},
 sourceBackups:0,twoReaderBackups:0,twoReaderWorks:0,locatedEffect:0,
 locations:{},effectCodes:{},roleEvidence:0,sameTierAlternatives:0,sameTierOverlap:0}
const cap={outsideByOrigin:{},total:0,original:0,manual:0,weakNow:0,late:0,located:0,protected:0},examples={},stats=[],samples=[],publicRows=[],tags=[]
const keep=(label,value)=>{if(!Object.hasOwn(examples,label))examples[label]=value}
for(const [i,r] of profiles.entries()){
 const initial=offer(r,0)
 const menu=actionList(r)
 const {alternate}=inspectGameplay(r,{decisionScope,scopeFor})
 const ac=publicPath(r)
 const idx=menu.findIndex(o=>o.value===initial)
 total.options+=menu.length
 if(menu.length)total.menuCount++
 if(menu.length>3)total.wide++
 if(idx>=3){
   total.activeBeyondThree++
   keep('currentFourth',{row:i+1,active:initial.key,index:idx,options:menu.map(v=>v.value.key)})
 }
 if(alternate)total.roleEvidence++
 if(ac.suggestion){
   total.sameTierAlternatives++
   if(alternate)total.sameTierOverlap++
   keep('wordSuggestionOnly',{row:i+1,key:ac.after,term:ac.suggestion.source.term,
    ui:decisionScope(r,offer(r,0,ac.after)).kind,strict:scopeFor(r,offer(r,0,ac.after)).kind})
 }
 const strict=new Set(),attested=new Set(),sources=new Set()
 for(const [j,x] of menu.entries()){
   if(x.value===initial||x.origin!=='source')continue
   total.sourceBackups++
   sources.add(x.code)
   const k=scopeFor(r,x.value).kind
   if(x.value.proof?.decision==='pass'&&valid(k)&&valid(x.scope.kind)){
     total.twoReaderBackups++
     strict.add(x.code)
     count(total.locations,j+1)
     if(j===2)keep('thirdSlot',{row:i+1,keys:menu.map(v=>v.code),strict:[...strict],key:x.code})
   }else{
     total.sourceButWeak++
     count(total.weakKinds,k)
     keep('uiIsNotEnough',{row:i+1,key:x.code,ui:x.scope.kind,strict:k,rule:x.value.rule})
   }
   if(verifiedChoice(r,x)){
      assert.ok(strict.has(x.code))
      total.locatedEffect++
      attested.add(x.code)
      count(total.effectCodes,x.code)
   }
 }
 if(strict.size)total.twoReaderWorks++
 if(alternate)assert.ok(attested.has(alternate))
 publicRows.push([r.id,terms(r),menu.map(v=>v.value.key)])
 tags.push({sources,strict,attested,alternate})
}
function box(){return {first:0,firstThree:0,full:0}}
function sheet(){return {source:box(),strict:box(),attested:box(),role:box(),active:box()}}
function visible(tally,group,terms){
 for(const [i,v] of (group?.options??[]).entries()){
   const kinds={source:terms.sources.has(v.code),strict:terms.strict.has(v.code),
     attested:terms.attested.has(v.code),role:v.code===terms.alternate,active:v.active}
   for(const [k,ok] of Object.entries(kinds)){
     if(!ok)continue
     if(i===0)tally[k].first++
     if(i<3)tally[k].firstThree++
     tally[k].full++
   }
 }
}
const matrix=['mode\trow\toriginalSlots\tfirst\tchecked\tcheckedPosition\tproposedFirst\tstatus']
const position=g=>g?.options[0]?.code||'-'
const sign=g=>g?.options.map(x=>x.value.key).join('|')
const parseState=(groups,ctx)=>JSON.stringify([ctx.versions.map(v=>[v.plan.ids,v.order,v.key,v.match,v.lost,v.plan.options,v.plan.selections.map(x=>x?.key)]),
   groups.map(g=>[g.index,g.slot,g.order,sign(g)]),[...ctx.edits]])
function prove(rowIndex,group,output,ctx,before){
 const item=group.options.find(v=>v.code===output.checked.key)
 const {versions,edits,index}=ctx
 const trial=previewAction(versions,edits,group,item)
 const plan=trial.trial.plan
 assert.equal(trial.index,index)
 assert.equal(trial.edits.size,1)
 assert.deepEqual(plan.ids,before.ids)
 assert.deepEqual(plan.selections.slice(1),before.selections.slice(1))
 assert.equal(plan.selections[0],item.value)
 assert.equal(before.status,'ready')
 assert.equal(plan.status,'ready')
 assert.deepEqual(plan.tentative,before.tentative)
 assert.notEqual(before.config.engine,plan.config.engine)
 assert.deepEqual(plan.config,{...before.config,engine:item.value.engine,pattern:item.value.pattern})
 for(const p of [before,plan]){
   const again=readRecipe(compact(p))
   assert.deepEqual(again.ids,p.ids)
   assert.deepEqual(again.config,p.config)
   assert.deepEqual(again.selections.map(x=>x.key),p.selections.map(x=>x.key))
 }
 assert.equal(edits.size,0)
 const demo=demonstrate(plan.config)
 const snapshot={row:rowIndex+1,reason:output.reason,offer:output.checked.key,position:output.checked.position+1,
   current:before.selections[0].key,originalFirst:group.options[0].code,
   proof:item.value.rule,issue:item.value.proof.issue??'',source:item.value.origin,
   witness:item.value.store?.evidence||item.value.archive,sourceDigest:item.value.store?.digest,
   visible:output.checked.effect,demo}
 if(output.advice){
   const a=output.advice
   const ask=previewAction(versions,edits,a.group,a.item)
   assert.deepEqual(ask.trial.plan.config,plan.config)
   assert.ok(a.requiresChoice)
   const old=previewAction(versions,edits,group,group.options[0]).trial.plan
   snapshot.originalFirstProof=group.options[0].value.rule
   snapshot.previousA=priorWithInputs(old.config,demo.left)
   snapshot.previousB=priorWithInputs(old.config,demo.right)
 }
 samples.push(snapshot)
}

function coverage(group,ctx,p){
 for(const x of group.options.slice(3)){
   count(cap.outsideByOrigin,x.origin)
   cap.total++
   if(x.active){cap.original++;continue}
   cap.manual++
   const edits=new Map([[entryKey(p,0),x.value.key]])
   const changed=actionMenu(ctx.versions,ctx.index,edits)
   const c=changed.find(g=>g.index===ctx.index)
   const pos=c?.options.findIndex(v=>v.active)??-1
   assert.ok(pos>=0)
   const choice=c.options[pos]
   assert.equal(choice.value.key,x.value.key)
   if(x.value.mode==='custom')assert.ok(['author','design'].includes(choice.origin))
   if(x.origin==='idea')assert.equal(choice.origin,'idea')
   const preview=previewAction(ctx.versions,edits,c,choice)
   assert.deepEqual(preview.trial.plan.ids,p.ids)
   assert.deepEqual(preview.trial.plan.selections.slice(1),p.selections.slice(1))
   if(choice.value.proof?.decision==='confirm'){
      cap.weakNow++
      assert.ok(preview.trial.plan.tentative.includes(0))
   }
   verifyHint(changed,ctx.index)
   const merged=mergeActions(changed,{...ctx,edits})
   assert.equal(merged.reason,'locked')
   assert.equal(merged.groups,changed)
   cap.protected++
   if(pos>=3)cap.late++
 }
}
function verifyHint(groups,index){
 const hint=activeHint(groups,index)
 const g=groups.find(g=>g.index===index)
 const pos=g?.options.findIndex(x=>x.active)??-1
 if(pos<3){assert.equal(hint,null);return}
 assert.equal(hint.key,g.options[pos].value.key)
 assert.equal((hint.delta+g.options.length)%g.options.length,pos)
 assert.equal(Math.abs(hint.delta),Math.min(pos,g.options.length-pos))
 cap.located++
}
for(const mode of ['ring','ready','recommended']){
 const s={mode,total:n,assignedGroup:0,otherOrder:0,aboveThree:0,allGrounded:0,missing:0,
    reasons:{},before:sheet(),after:sheet(),orderChanges:0,changes:[],protectedActive:0}
 for(let i=0;i<n;i++){
   const ids=trio(i,mode==='recommended'?'ring':mode)
   const {groups,context:ctx,plan:p}=open(ids,{best:mode==='recommended'})
   const index=ctx.index
   assert.deepEqual(p.ids,ctx.versions[index].order.map(k=>ids[k]))
   const rank=mode==='recommended'?profiles.indexOf(p.rows[0]):i
   assert.equal(p.rows[0],profiles[rank])
   if(mode!=='recommended')assert.deepEqual(p.ids,ids)
   const group=groups.find(g=>g.index===index)
   const similar=groups.find(g=>g.row===p.rows[0]&&g.index!==index)
   if(mode==='ready'&&group){
      verifyHint(groups,index)
      coverage(group,ctx,p)
   }
   if(group)s.assignedGroup++
   if(group?.options.length>3)s.aboveThree++
   if(similar){
     s.otherOrder++
     keep('sameLeadDifferentOrder',{mode,row:i+1,order:ctx.versions[index].order,other:similar.order,
        missing:p.missing,otherMissing:ctx.versions[similar.index].plan.missing})
   }
   if(p.status==='ready'&&!p.tentative.length)s.allGrounded++
   if(p.status!=='ready')s.missing++
   const prior=parseState(groups,ctx)
   const result=mergeActions(groups,ctx)
   assert.equal(prior,parseState(groups,ctx))
   assert.equal(result.groups.length,groups.length)
   for(const [j,old] of groups.entries()){
     const fresh=result.groups[j]
     assert.equal(fresh.index,old.index)
     assert.equal(fresh.slot,old.slot)
     assert.equal(fresh.row,old.row)
     assert.equal(fresh.order,old.order)
     assert.equal(fresh.options.length,old.options.length)
     assert.ok(old.options.every(v=>fresh.options.includes(v)))
     assert.equal(fresh.options.findIndex(x=>x.active),old.options.findIndex(x=>x.active))
     if(old!==group||!result.advice)assert.equal(old,fresh)
   }
   const next=result.groups.find(g=>g.index===index)
   if(similar)assert.equal(result.advice,null)
   if(group&&group.options.some(v=>v.active))s.protectedActive++
   count(s.reasons,result.reason)
   if(result.advice){
     assert.equal(result.advice.key,tags[rank].alternate)
     assert.equal(next.options[0],result.advice.item)
     assert.equal(result.advice.group,next)
     assert.notEqual(position(group),position(next))
     s.changes.push({row:i+1,from:position(group),to:position(next),current:p.selections[0].key})
   }
   if(sign(next)!==sign(group))s.orderChanges++
   visible(s.before,group,tags[rank]);visible(s.after,next,tags[rank])
   matrix.push([mode,i+1,ctx.versions[index].order.join(''),position(group),result.checked?.key||'-',
      result.checked?result.checked.position+1:'-',position(next),result.reason].join('\t'))
   if(result.checked&&mode==='ready')prove(i,group,result,ctx,p)
 }
 assert.equal(s.changes.length,s.orderChanges)
 for(const k of Object.keys(s.before)){
   assert.equal(s.before[k].full,s.after[k].full)
   assert.equal(s.before[k].firstThree,s.after[k].firstThree)
 }
 assert.deepEqual(s.before.active,s.after.active)
 stats.push(s)
}
const matrixText=matrix.join('\n')+'\n'
const short={inventory:total,truncation:cap,manifest:seal(publicRows),matrix:digest(matrixText),trials:stats,
  replays:samples.length,roundTrips:samples.length*2,examples}
const json=x=>JSON.stringify(x,null,2)+'\n'
const files={'report.json':json(short),'replay.json':json(samples),'rows.tsv':matrixText}
const url=f=>new URL('./'+f,import.meta.url)
if(process.argv.includes('--emit')){
  for(const f of Object.keys(files))assert.ok(!existsSync(url(f)),f+' already exists')
  for(const [f,value] of Object.entries(files))writeFileSync(url(f),value,{flag:'wx'})
}
const drift=Object.entries(files).filter(([f,v])=>!existsSync(url(f))||readFileSync(url(f),'utf8').replaceAll('\r\n','\n')!==v).map(([f])=>f)
console.log(JSON.stringify({...short,drift}))
if(drift.length&&!process.argv.includes('--observe'))process.exitCode=1

