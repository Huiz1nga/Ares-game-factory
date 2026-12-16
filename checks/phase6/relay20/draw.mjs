// Prespecify a new order before changing the selector. No previous gameplay role
// is reused. Earlier descriptive research on the catalogue is NOT a blinded user test.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {blind,digest,opts,distribution} from '../../phase5/common.mjs'
import {profiles,plan,compact} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
const dir=new URL('../../../docs/pm/evidence/round20/',import.meta.url)
const read=p=>JSON.parse(readFileSync(new URL(p,dir),'utf8'))
const named=blind(), used=new Set(named.rows.flatMap(t=>t.ids))
const prior=read('../round18/census.json')
assert.equal(named.drawHash,prior.fixedDrawHash)
assert.equal(prior.rows.length,1019)
const salt='zaochang/relay/20/rotate-twice-before-extraction/v1'
const pools=[2,0,1].map(j=>prior.rows.map(r=>r.ids[j]).sort((a,b)=>digest([salt,j,a]).localeCompare(digest([salt,j,b]),'en')))
const triples=prior.rows.map((_,n)=>pools.map(xs=>xs[n]))
assert.equal(triples.length*3,new Set(triples.flat()).size)
assert.ok(triples.flat().every(k=>!used.has(k)))
const previous=read('../round19/draw.json')
const ever=new Set([...prior.rows.map(x=>x.ids),...previous.triples].flatMap(t=>t.map((id,i)=>i+'|'+id)))
assert.ok(triples.every(t=>t.every((id,i)=>!ever.has(i+'|'+id))))
const spec={internal:true,salt,scheme:'C → A, A → B, B → C. Every title once. Ordered triples never used in the two baseline matrices. Same library, not a new user sample.',source:digest(prior.rows.map(r=>r.ids)),fixed:named.drawHash,order:digest(triples),triples}
function assess(ids){
  const p=plan(ids,opts)
  const select=p.selections.map(item=>item?[item.key,item.proof?.decision||null,item.mode]:null)
  const ready=p.status==='ready',supported=ready&&select.every(c=>c&&c[1]==='pass'&&c[2]!=='custom')
  const scope=select[0]?decisionScope(p.rows[0],p.selections[0]).kind:'none'
  return {ids,select,ready,supported,scope,part:supported&&['part','core'].includes(scope),core:supported&&scope==='core',
    config:ready?digest(p.config):null,save:ready?compact(p):null}
}
function matrix(ids){
  const rows=ids.map(assess)
  const scores=Object.fromEntries(['ready','supported','part','core'].map(k=>[k,rows.filter(t=>t[k]).length]))
  const peak=distribution(rows.filter(t=>t.ready).map(t=>t.select[0][0])).top[0]
  return {scores,peak,rows}
}
const save=(where,data)=>writeFileSync(new URL(where,dir),JSON.stringify(data)+'\n',{flag:'wx'})
const sorted=profiles.map(p=>p.id).sort()
assert.deepEqual(sorted,named.catalog)
if(process.argv.includes('--freeze')){
  assert.equal(named.rows.length,100)
  const old={order:spec.order,rotated:matrix(triples),fixed:matrix(named.rows.map(t=>t.ids)),residual:matrix(prior.rows.map(t=>t.ids))}
  assert.deepEqual(old.fixed.scores,{ready:88,supported:56,part:23,core:0})
  assert.deepEqual(old.residual.scores,{ready:871,supported:529,part:175,core:8})
  mkdirSync(dir,{recursive:true});save('draw.json',spec);save('before.json',old)
  console.log('frozen',spec.order,digest(old),old.rotated.scores)
}else{
  assert.deepEqual(read('draw.json'),spec)
  const old=read('before.json')
  assert.equal(old.order,spec.order)
  console.log('order verified',spec.order,digest(old))
}
export {assess,matrix,spec,read,save}
