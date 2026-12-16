// Published round 16 aggregates only. No test prompts, original tapes, or new scoring.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('../../../docs/pm/evidence/round16/strict.json',import.meta.url))
const sha=createHash('sha256').update(source).digest('hex')
assert.equal(sha,'5a70dc7005b6acc03210534dd8b966697bd34464ba0bf2f9e82124c84f6c3cd8','第16轮公开文件不同，请先核实来源')
const {rows,profiles,synthetic,humanEvidence}=JSON.parse(source)
assert(synthetic&&!humanEvidence&&rows.length===100&&new Set(rows.map(r=>r.n)).size===100)
const byId=new Map(profiles.map(x=>[x.id,x]))
assert.equal(byId.size,profiles.length)
function eligible(policy){
  return rows.flatMap(({n,policies})=>{
    const p=policies[policy]
    if(!p.ready)return []
    const x=byId.get(p.id)
    assert(x?.logic.pass&&x.rule===p.rule&&/^[0-9a-f]{64}$/.test(x.measured))
    return [{...x,n,order:p.order,scope:p.scope,primary:p.primary,proof:p.proof,partial:p.partialOrCore,core:p.core}]
  })
}
const groups=(rs,k)=>Object.values(Object.groupBy(rs,x=>x[k])).sort((a,b)=>b.length-a.length||a[0].n-b[0].n)
const a=eligible('as-chosen')
assert(a.every(x=>x.order==='ABC'))
const g=groups(a,'measured')
assert(g[0].length>g[1].length)
export const largest=g[0]
export const sameRule=a.filter(x=>x.rule===largest[0].rule)
const ns=rs=>rs.map(x=>x.n)
function peak(rs,k){
  const gs=groups(rs,k)
  const leading=gs.filter(x=>x.length===gs[0].length)
  return {base:rs.length,groups:gs.length,max:leading[0].length,questions:leading.map(ns)}
}
if(import.meta.main){
  const proved=a.filter(x=>x.primary)
  console.log('strict sha256',sha)
  for(const k of ['rule','normalized','fixed','clocked','measured']){
    console.log(k,JSON.stringify({ready:peak(a,k),primary:peak(proved,k)}))
  }
  for(const p of ['lock-a','all-roles'])console.log(p,JSON.stringify(peak(eligible(p),'measured')))
  console.log('measured',largest[0].measured)
  for(const [k,f] of Object.entries({config:x=>x.configDigest,feel:x=>x.feel,world:x=>x.world,tempo:x=>x.tempo,tape:x=>x.logic.tape,logic:x=>JSON.stringify(x.logic)})){
    console.log(k,'distinct',new Set(largest.map(f)).size)
  }
  console.table(sameRule.map(r=>({n:r.n,scope:r.scope,abc:r.proof.join('/'),primary:r.primary,partOrCore:r.partial,core:r.core,
    world:r.world,feel:r.feel,tempo:r.tempo,frames:r.logic.frames,measured:r.measured.slice(0,10)})))
  console.log('first response',JSON.stringify(largest[0].logic))
}
