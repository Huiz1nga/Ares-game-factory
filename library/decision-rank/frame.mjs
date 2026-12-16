// Internal, offline evidence capture. No shop text or title is persisted.
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {read,sha} from '../role-match/source.mjs'
import {assess,policy} from './rank.mjs'
import {recommend} from './index.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const byKey=new Map(records.map(r=>[stamp(r),r]))
const byId=new Map(records.map(r=>[r.id,r]))
assert.equal(byKey.size,records.length)
const local=path=>new URL(path,import.meta.url)
export const readJson=path=>JSON.parse(read(new URL(path,import.meta.url)))
export const save=(path,value)=>writeFileSync(local(path),value+'\n',{flag:'wx'})
export const group=(a,fn)=>a.reduce((m,x)=>{const k=fn(x);m[k]=(m[k]||0)+1;return m},{})
function encode(v){
 const special=['dispatch','deduce'].includes(v.engine)
 const tail={}
 if(v.mode!=='rule')tail.mode=v.mode
 if(v.decision)tail.decision=v.decision
 if(v.store){
  const {appid,lang,locale,digest,evidence}=v.store
  tail.store={appid,lang,locale,digest,evidence:special?evidence:undefined}
 }
 if(special){
  tail.witness=v.witness
  tail.archive=v.archive
 }
 const values=[v.key,v.confidence,v.proof?.decision,v.rule,v.priority??null]
 return Object.keys(tail).length?[...values,tail]:values
}
function decode([key,confidence,decision,rule,priority,extra]){
 const [engine,pattern]=key.split('.')
 return {key,confidence,engine,pattern,mode:'rule',proof:{decision},rule,priority,...extra}
}
function unpack([key,editorial,items]){
 const r=byKey.get(key)
 assert.ok(r,'Source binding missing. Freeze cannot be replayed on a changed source library.')
 const row={id:r.id,genre:r.genre,tags:r.play||[],editorial:!!editorial,available:[items.map(decode)]}
 const offers=row.available[0]
 const a=assess(row)
 if(a.suggestion){
  const {before,after}=a.suggestion
  assert.ok(!row.editorial)
  assert.equal(offers[0].key,before)
  assert.notEqual(before,after)
  const winner=a.scores.find(s=>s.key===after)
  assert.equal(winner.decision,'pass')
  assert.ok(winner.promote&&winner.witness&&winner.foreground)
  assert.ok(winner.score>=policy.minimum&&winner.score-a.scores[0].score>=policy.margin)
  assert.ok(!['core','none'].includes(a.scores[0].scope))
 }
 const reverse={...row,available:[[offers[0],...offers.slice(1).reverse()]]}
 assert.deepEqual(recommend(reverse),a.suggestion,'An alternate changed when its competitors were reversed')
 return {key,r,row,offers,...a}
}
export async function live(){
 const {profiles}=await import('../../fusion/weave/catalog.mjs')
 assert.equal(records.length,profiles.length)
 const seen=new Set()
 const list=[]
 for(const p of profiles){
   const key=stamp(byId.get(p.id))
   assert.ok(!seen.has(key))
   seen.add(key)
   const input=[key,+!!p.editorial,p.available[0].map(encode)]
   const pack=JSON.parse(JSON.stringify(input))
   const replay=unpack(pack)
   const hash=sha(p.available[0])
   const {reason,scores,suggestion}=assess(p)
   assert.deepEqual([reason,scores,suggestion],[replay.reason,replay.scores,replay.suggestion])
   assert.deepEqual(recommend(p),suggestion)
   assert.equal(sha(p.available[0]),hash)
   list.push(pack)
 }
 return list
}
export const rebuild=input=>input.map(unpack)
const counts=members=>members.reduce((sum,m)=>sum+m,0)
export function report(rows){
 const multi=rows.filter(x=>x.offers.length>1)
 const free=multi.filter(x=>x.reason!=='protected')
 const graded=rows.filter(x=>x.scores.length)
 const changes=graded.filter(x=>x.suggestion)
 const options=rows.flatMap(x=>x.offers)
 const prior=x=>x.scores[0],post=x=>x.scores.find(y=>y.key===x.suggestion?.after)||prior(x)
 const score=x=>[x.key,x.score,x.scope,x.decision,x.typeStrength,+x.anchored,+x.promote,x.witness]
 const eligible=graded.filter(x=>x.scores.slice(1).some(y=>y.decision==='pass'))
 const scorecard=a=>({
  count:a.length,
  pointsBefore:counts(a.map(x=>prior(x).score)),pointsAfter:counts(a.map(x=>post(x).score)),
  scopeBefore:group(a,x=>prior(x).scope),scopeAfter:group(a,x=>post(x).scope),
  transitions:group(a,x=>prior(x).scope+' → '+post(x).scope)
 })
 const summary={
   size:rows.length,options:options.length,engines:group(options,x=>x.engine),multi:multi.length,free:free.length,
   alternatives:counts(free.map(x=>x.offers.length-1)),passAlternatives:counts(free.map(x=>x.offers.slice(1).filter(v=>v.proof.decision==='pass').length)),
   alternateWithPassHead:eligible.length,graded:graded.length,
   directRival:graded.filter(x=>x.scores.slice(1).some(y=>y.witness)).length,
   reasons:group(rows,x=>x.reason),levels:group(changes,x=>x.suggestion.confidence),
   oldPosition:group(changes,x=>1+x.offers.findIndex(v=>v.key===x.suggestion.after)),
   allScored:scorecard(graded),proposals:scorecard(changes),policy
 }
 const lines=rows.map(x=>[x.key,x.reason,x.offers[0]?.key??null,x.suggestion?.after||x.offers[0]?.key||null,x.scores.map(score)])
 const details=changes.map(x=>{
  const i=x.offers.findIndex(y=>y.key===x.suggestion.after)
  const evidence=post(x).witness
  const source=evidence.field==='summary'?x.r.url:'https://store.steampowered.com/app/'+x.r.steamId+'/'
  const describe=i=>({position:i+1,priority:x.offers[i].priority,rule:x.offers[i].rule,grade:x.scores[i]})
  return {binding:x.key,id:x.r.id,source,...x.suggestion,prior:describe(0),proposed:describe(i)}
 })
 return {'summary.json':JSON.stringify(summary,null,2),'comparison.json':pretty(lines),'proposals.json':JSON.stringify(details,null,2)}
}
export const pretty=a=>'[\n'+a.map(x=>JSON.stringify(x)).join(',\n')+'\n]'
export const frozen=()=>rebuild(readJson('inputs.json'))
export function signatures(){
 const paths=['index.mjs','rank.mjs','decisions.mjs','sources.json','pairs.mjs','../role-match/index.mjs','../role-match/stage.mjs','../role-match/scope.mjs','../role-match/proofs.mjs','../role-match/flags.mjs','../role-match/roles.mjs','../cross-evidence/index.mjs','../cross-evidence/proofs.mjs','../actions/binding.mjs']
 return Object.fromEntries(paths.map(path=>[path,sha(read(new URL(path,import.meta.url)))]))
}
