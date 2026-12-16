// A product planning bound, never a forecast or an evidence upgrade.
// Count distinct role-title slots, not person-hours. No per-title optimization.
import assert from 'node:assert/strict'
import {read,save} from './draw.mjs'
const census=read('triage.json')
const matrix=read('matrices.json')
const N=census.slots[0].population,den=N*(N-1)*(N-2)
function range([a,b,c]){
  // Inclusion/exclusion over the 3 equalities i=j, j=k, k=i.
  const floor=(x,y)=>Math.max(0,x+y-N)
  const min=a*b*c-Math.min(a,b)*c-Math.min(a,c)*b-Math.min(b,c)*a+2*Math.max(0,a+b+c-2*N)
  const max=a*b*c-floor(a,b)*c-floor(a,c)*b-floor(b,c)*a+2*Math.min(a,b,c)
  return {min:Math.max(0,min),max:Math.min(den,max)}
}
function bound(kind,threshold){
  const [a,b,c]=census.rates[kind].roles,total=matrix.capacity[kind]
  assert.equal(total.total,den)
  const origin=range([a,b,c])
  assert(total.fixed>=origin.min&&total.fixed<=origin.max)
  // B is deliberately left unchanged. A and C may be upgraded independently.
  let firstPossible=null,guaranteed=null
  for(let n=0;n<=2*N-a-c&&!guaranteed;n++){
    let bestMax=null,bestMin=null
    for(let x=Math.max(0,n-(N-c));x<=Math.min(n,N-a);x++){
      const y=n-x,counts=range([a+x,b,c+y]),row={additional:n,gameplay:x,handling:y,counts}
      if(!bestMax||counts.max>bestMax.counts.max)bestMax=row
      if(!bestMin||counts.min>bestMin.counts.min)bestMin=row
    }
    if(!firstPossible&&bestMax.counts.max*100>=threshold*den)firstPossible=bestMax
    if(bestMin.counts.min*100>=threshold*den)guaranteed=bestMin
  }
  assert(firstPossible&&guaranteed&&firstPossible.additional<=guaranteed.additional)
  return {kind,threshold,roles:[a,b,c],now:total.fixed,firstPossible,guaranteed}
}
const data={N,den,synthetic:true,realPeople:0,unchanged:'B',assumptions:[
  'This counts availability of independent source support, not any playable or creative acceptance.',
  'Currently selected roles only. No role changes, no loss of existing support. Every distinct ordered triple equally weighted.',
  'A title proven for two slots costs two units. Units are title-role pairs, not games or manual profile edits.',
  'The bounds allow arbitrary overlaps between title sets. The first bound is necessary. The second is a sufficient split of counts, contingent on true new evidence.'],
  plans:[bound('grounded',80),bound('scoped',60)],rows:Object.fromEntries(Object.entries(matrix.matrices).map(([key,g])=>[key,
    g.delta.supported.gained.map(i=>{const row=g.rows.find(t=>t.n===i);return {n:i,source:row.ids[0],choice:row.select[0][0]}})]))}
console.log(data.plans.map(p=>[p.kind,p.firstPossible,p.guaranteed]),data.rows)
if(process.argv.includes('--record'))save('budget.json',data)
else assert.deepEqual(read('budget.json'),data)
