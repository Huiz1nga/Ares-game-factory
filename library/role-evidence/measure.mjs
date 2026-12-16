// Aggregate only. No old trials or per-title decisions are read or serialized.
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {profiles,plan} from '../../studio/forge/all.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {arrangements,quality,standing,compareQuality,permutations} from '../../studio/forge/arrange.mjs'
import {scopeFor} from '../role-match/index.mjs'
import {describeMechanism} from '../decision-contracts/index.mjs'
import {inspectGameplay,compareOffers,advise} from './index.mjs'

const readers = {decisionScope,scopeFor,describeMechanism,arrangements}
const groups = new Map(), counts = {profiles:profiles.length,head:{},eligible:0,anyPassPartAfterRuleAnalogy:0,anyPassPartAfterDossier:0}
const fit = x => ['part','core'].includes(x)
const bump = (bag,k,w=1) => {bag[k]=(bag[k]||0)+w}
for (const row of profiles) {
  const e = inspectGameplay(row,readers)
  const [head,...others] = row.available[0]
  const any = others.some(x=>standing(x)==='grounded' && decisionScope(row,x).kind==='part')
  if (any && e.match === 'dossier') ++counts.anyPassPartAfterDossier
  if (any && e.match === 'analogy' && head.mode === 'rule') ++counts.anyPassPartAfterRuleAnalogy
  if (e.alternate) ++counts.eligible
  bump(counts.head,e.match)
  // Those are all fields inspected by quality and compareOffers. The key itself is not scored.
  const fields = {...e,alternate:!!e.alternate,levels:row.available.map(xs=>standing(xs[0]))}
  const signature = JSON.stringify(fields)
  if (!groups.has(signature)) groups.set(signature,{...fields,n:0,rows:[]})
  const g = groups.get(signature)
  ++g.n
  if (g.rows.length<3) g.rows.push(row.id)
}
const buckets = [...groups.values()]
function suggestion(orders,es,allow) {
  const pick = compareOffers(orders,es,allow)
  if (!pick) return orders[0]
  return {...pick.source,match:'part',alternate:!!pick.key}
}
const measurements = {}
const transitions = {}
const ok = q => q.grounded===3 && fit(q.match)
function statistics(name,q,w,es) {
  const b = measurements[name] ??= {total:0,direct:0,grounded:0,qualified:0,core:0,confirmedByBoth:0,changed:0,alternate:0}
  b.total += w
  if(q.direct) b.direct += w
  if(q.grounded===3) b.grounded += w
  if(ok(q)) {
    b.qualified += w
    if(q.match==='core') b.core += w
    if(q.alternate || es[q.order[0]].supported) b.confirmedByBoth += w
  }
  if(q.changes) b.changed += w
  if(q.alternate) b.alternate += w
}
function changes(name,a,b,w) {
  const v = transitions[name] ??= {gain:0,loss:0,coreLoss:0,rawFitLoss:0,directLoss:0,groundedLoss:0,moreIdeas:0,moreUndecided:0,
    fewerIdeas:0,changedPrimary:0,moreRoleEdits:0,fewerRoleEdits:0,alternate:0}
  if(!ok(a) && ok(b)) v.gain+=w
  if(ok(a) && !ok(b)) v.loss+=w
  if(a.match==='core' && b.match!=='core') v.coreLoss+=w
  if(fit(a.match) && !fit(b.match)) v.rawFitLoss+=w
  if(a.direct && !b.direct) v.directLoss+=w
  if(a.grounded===3 && b.grounded!==3) v.groundedLoss+=w
  if(b.ideas>a.ideas) v.moreIdeas+=w
  if(b.ideas+b.gaps>a.ideas+a.gaps) v.moreUndecided+=w
  if(b.ideas<a.ideas) v.fewerIdeas+=w
  if(a.order[0]!==b.order[0]) v.changedPrimary+=w
  if(b.changes>a.changes) v.moreRoleEdits+=w
  if(b.changes<a.changes) v.fewerRoleEdits+=w
  if(b.alternate) v.alternate+=w
}
let testedStates=0,liveChecks=0,liveOffers=0
const checkedReasons = new Set()
// Sample the live pipeline on deterministic, freshly composed representatives and all proposal types.
function verify(es,ordered,checkAll) {
  const ids = es.map((g,i)=>g.rows[es.slice(0,i).filter(h=>g===h).length])
  for(const [allowRoles,allowAlternate,allowMoreChanges] of [[true,false,false],[true,false,true],[true,true,true],[false,true,false]]) {
    const permitted = allowRoles ? ordered : ordered.filter(o=>!o.changes)
    const orders = allowMoreChanges ? permitted : permitted.filter(q=>q.changes<=permitted[0].changes)
    const expected = compareOffers(orders,es,allowAlternate)
    const tag = [allowRoles,allowAlternate,allowMoreChanges,expected?.reason,expected?.source.order.join('')].join(':')
    if(!checkAll && checkedReasons.has(tag)) continue
    checkedReasons.add(tag)
    const request = {ids,pinned:[false,false,false],context:'fresh-trio',allowRoles,allowAlternate,allowMoreChanges}
    const actual = advise(request,readers)
    ++liveChecks
    assert.equal(actual?.reason,expected?.reason)
    if (!actual) continue
    ++liveOffers
    assert.deepEqual(actual.proposedIds,expected.source.order.map(n=>ids[n]))
    assert.deepEqual(actual.baselineIds,orders[0].order.map(n=>ids[n]))
    const p = plan(actual.proposedIds,{picks:[actual.to.key,null,null]})
    assert.equal(p.status,'ready')
    assert.equal(p.selections[0].key,actual.to.key)
    assert.ok(p.selections.every(x=>standing(x)==='grounded'))
    assert.equal(decisionScope(p.rows[0],p.selections[0]).kind,'part')
    assert.ok(fit(scopeFor(p.rows[0],p.selections[0]).kind))
  }
}
for(const a of buckets) for(const b of buckets) for(const c of buckets){
  const w = a.n * (b.n-Number(a===b)) * (c.n-Number(c===a)-Number(c===b))
  if(!w) continue
  assert.ok(Number.isSafeInteger(w) && w>0)
  const es=[a,b,c]
  const ordered=permutations.map(order=>({...quality(order.map((n,i)=>es[n].levels[i]),order,es[order[0]].match),order}))
  const fixed=ordered[0]
  ordered.sort(compareQuality)
  const base=ordered[0]
  const fixedPlus=suggestion([fixed],es,true)
  const locked=ordered.find(q=>q.order[0]===0)
  const tied=suggestion(ordered,es,false)
  const noExtra=suggestion(ordered.filter(q=>q.changes<=base.changes),es,false)
  const extended=suggestion(ordered,es,true)
  for(const [name,q] of Object.entries({fixed,fixedPlus,locked,base,noExtra,tied,extended})) statistics(name,q,w,es)
  for(const [name,x,y] of [['rolePermission',fixed,base],['fixedPlus',fixed,fixedPlus],['noExtra',base,noExtra],
      ['tied',base,tied],['extended',base,extended],['afterTie',tied,extended]]) changes(name,x,y,w)
  verify(es,ordered,++testedStates%1021===1)
}
const n=profiles.length
for(const b of Object.values(measurements))assert.equal(b.total,n*(n-1)*(n-2))
for(const [name,t] of Object.entries(transitions)) {
  if(name==='rolePermission')continue
  for(const field of ['loss','coreLoss','rawFitLoss','directLoss','groundedLoss','moreIdeas','moreUndecided']) assert.equal(t[field],0)
}
assert.equal(transitions.noExtra.moreRoleEdits,0)
assert.equal(transitions.fixedPlus.changedPrimary,0)
assert.equal(measurements.fixed.changed,0)
assert.equal(measurements.extended.core,measurements.base.core)
const result={counts,signatures:groups.size,testedStates,liveChecks,liveOffers,measurements,transitions}
if(process.argv.includes('--verify'))assert.deepEqual(result,JSON.parse(readFileSync(new URL('./aggregate.json',import.meta.url),'utf8')))
if(process.argv.includes('--write'))writeFileSync(new URL('./aggregate.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(result,null,2))
