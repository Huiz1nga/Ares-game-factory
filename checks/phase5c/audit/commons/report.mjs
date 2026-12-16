// No production imports. The original receipt-dependent paths and supplementary mechanics never choose a better result.
import {reduceBoth} from '../bridge/receivers.mjs'
import {must,digest} from '../bridge/plan.mjs'
import {count} from './rehearse.mjs'

const flags=r=>[...(r.issues??[]),...(r.D?.issues??[]),...(r.E?.issues??[])]
export function describe(r){
  const d=r.D,e=r.E
  return {n:r.n,plan:r.plan?.status??'unavailable',A:r.A??'not_run',B:r.B??'not_run',
    D:d?.status??'pending',E:e?.status??'pending',confirmed:null,identity:r.plan?.coverage??'unavailable',
    apparent:d?.roles?.map(v=>v.mode)??[],waiting:e?.layered?.tentative??d?.tentative??[],causal:e?.controlSupported??false,
    structuredArt:e?.art?.screenWorld?.geometryEffect??null,flags:flags(r)}
}
export function census(rows){
  must(rows.length===1000&&Array.from(rows).every((r,i)=>r?.n===i+1),'missing ordinal')
  const tally=fn=>rows.filter(fn).length
  const histogram=fn=>{
    const counts={}
    for(const row of rows)for(const entry of fn(row))counts[entry]=(counts[entry]??0)+1
    return counts
  }
  const common=count(rows)
  return {all:1000,slots:3000,credit:'pending_external_review',
    A:{denominator:1000,movement:common.rawMovement,noProjection:tally(r=>r.A==='no_projection'),
      notWitnessed:1000-common.rawMovement,unscored:true},
    B:{denominator:1000,replay:common.rawAction,other:1000-common.rawAction,
      schemaPending:tally(r=>r.B==='not_adapted'),unscored:true},
    supplementary:{denominator:1000,D:histogram(r=>[r.D?.status??'pending']),E:histogram(r=>[r.E?.status??'pending']),
      common,other:1000-common.observed,untestedArt:tally(r=>!r.E?.art?.screenWorld||r.E.art.screenWorld.error),
      grouped:histogram(r=>[r.E?.route??'no_route']),unscored:true},
    confirmedByUser:null,sourceReviewPending:1000,
    plan:histogram(r=>[r.plan?.status??'unavailable']),tentative:tally(r=>r.E?.layered?.tentative?.length||r.D?.tentative?.length),
    flags:histogram(r=>[...new Set(flags(r).map(x=>x.stage+'/'+x.code))])}
}

// A decision on source evidence is a distinct operation in an independent host. No implicit empty ledger.
// The entire frame remains the denominator if the independent auditor eventually releases both reports.
export function reviewed(rows,{originals,commitments,primary,additional,reviews,attested,expected,frame}={}){
  const diagnostic=census(rows)
  if(!primary?.index?.length||!additional?.index?.length||!reviews||!attested||reviews.size!==1000)
    return {diagnostic,verdict:'pending_independent_evidence',A:null,B:null}
  must(primary.build===expected&&additional.build===expected&&Array.isArray(commitments)&&commitments.length===1000&&
    digest(commitments)===frame&&new Set(commitments).size===1000,'review binding')
  must(originals.length===1000&&reviews instanceof Map&&reviews.size===1000,'review size')
  for(const row of rows){
    const item=reviews.get(row.n)
    must(row.binding?.build===expected&&row.binding?.request===commitments[row.n-1]&&
      row.binding?.ordered===digest(originals[row.n-1]),'row binding')
    must(item?.complete===true&&item.request===row.binding.request&&item.capture===digest(row),'receipt coverage')
  }
  must(primary.index?.length&&additional.index?.length&&typeof attested==='function'&&
    attested({expected,frame,primary:primary.indexHash,additional:additional.indexHash})===true,'receipts not released')
  const {A,B}=reduceBoth({rows,originals,commitments,reviews,primary,additional})
  return {A,B,diagnostic,verdict:'original_reducers_unchanged'}
}
