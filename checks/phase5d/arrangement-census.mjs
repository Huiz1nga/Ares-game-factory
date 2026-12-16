// Product policy census. Never reads a sample or an outcome ledger.
// Group profiles by the status of their three public default features only.
import {decisionScope} from '../../studio/forge/intent.mjs'
import {profiles} from '../../studio/forge/all.mjs'
import {quality,standing,permutations,compareQuality} from '../../studio/forge/arrange.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const groups=new Map()
for(const row of profiles){
  const cells=row.available.map(v=>standing(v[0]))
  const match=row.available[0][0]?decisionScope(row,row.available[0][0]).kind:'none'
  const key=cells.join()+'-'+match
  assert(!cells.includes('mine'))
  if(!groups.has(key))groups.set(key,{cells,match,count:0})
  groups.get(key).count++
}
function init(){return {direct:0,threeGrounded:0,ideasOnly:0,blocked:0,changed:0,improvedReady:0,lostReady:0,moreUnresolved:0,
  noMoreThanOne:0,partOrCore:0,partOrCoreGrounded:0,unresolved:[0,0,0,0],permutation:{}}}
const policies={ordered:init(),gameplayFixed:init(),free:init()}
const source=Array.from(groups.values())
let total=0
for(const a of source)for(const b of source)for(const c of source){
  const n=a.count*(b.count-Number(a===b))*(c.count-Number(a===c)-Number(b===c))
  if(!n)continue
  assert(n>0)
  total+=n
  const tri=[a,b,c]
  const ranks=permutations.map(o=>({...quality(o.map((k,i)=>tri[k].cells[i]),o,tri[o[0]].match),o})).sort(compareQuality)
  const initial=ranks.find(r=>!r.changes)
  for(const [k,r] of Object.entries({ordered:initial,gameplayFixed:ranks.find(r=>r.o[0]===0),free:ranks[0]})){
    const t=policies[k],before=initial.gaps+initial.ideas
    const unresolved=r.gaps+r.ideas
    t.direct+=n*r.direct;t.threeGrounded+=n*(r.grounded===3)
    t.ideasOnly+=n*(r.direct&&r.ideas>0);t.blocked+=n*!r.direct
    t.changed+=n*(r.changes>0);t.improvedReady+=n*(r.direct&&!initial.direct)
    t.lostReady+=n*(!r.direct&&initial.direct);t.moreUnresolved+=n*(unresolved>before)
    t.noMoreThanOne+=n*(unresolved<=1)
    if(['part','core'].includes(r.match)){
      t.partOrCore+=n
      if(r.grounded===3)t.partOrCoreGrounded+=n
    }
    t.unresolved[unresolved]+=n
    const o=r.o.join('')
    t.permutation[o]=(t.permutation[o]||0)+n
  }
}
assert.equal(total,profiles.length*(profiles.length-1)*(profiles.length-2))
for(const [key,q] of Object.entries(policies)){
  assert.equal(q.direct,q.threeGrounded+q.ideasOnly)
  assert.equal(q.direct+q.blocked,total)
  assert.equal(q.lostReady,0)
  q.rate=Object.fromEntries(Object.entries(q).filter(([,n])=>typeof n==='number').map(([k,n])=>[k,Number((100*n/total).toFixed(5))]))
  console.log(key,'ready',q.rate.direct,'grounded',q.rate.threeGrounded,'max1',q.rate.noMoreThanOne,'changed',q.rate.changed,'more questions',q.rate.moreUnresolved,'grounded + part/core',q.rate.partOrCoreGrounded)
}
const data={titles:profiles.length,total,statusGroups:groups.size,policy:'Exhaustive distinct ordered names with default options. Readiness first, then fewer unresolved roles, then play scope, then least changes. Part or core is a heuristic and deliberately excludes editorial-only mappings. No actions, client approval, role edits, reference fidelity or playthrough assumed.',policies}
if(process.argv.includes('--write'))await writeFile('docs/pm/evidence/phase5d/arrangements.json',JSON.stringify(data,null,2)+'\n')
