import {journal} from './ledger.mjs'
import {digest,must,same} from '../bridge/plan.mjs'
import {createHmac} from 'node:crypto'
import {engine} from './adapter.mjs'

export function publicCounts(report){
  const s=report.supplementary.common
  const counts={total:report.all,roles:report.slots,AReplay:report.A.movement,BReplay:report.B.replay,
    triggered:s.triggered,objectiveAndReplay:s.observed,controls:s.matched,pairedWorld:s.pairedWorld,
    controlsAndArt:s.causalAndArt,overOriginalCap:s.overCap,missingArt:report.supplementary.untestedArt,
    needsConfirmation:report.tentative,missingSources:report.sourceReviewPending}
  must(Object.values(counts).every(n=>Number.isInteger(n)&&n>=0&&n<=3000),'invalid aggregate')
  return counts
}

// The host never sends the production process a frame, ordinal, commitment, record, receipt or result.
// A private final copy also covers interrupted paint claims which are deliberately not retried by E.
export async function execute(t,authorize,{concurrency=4,progress=()=>{},identityGaps=new Set()}={}){
  const host=await engine()
  const g=t.grant
  const permit=scope=>same(scope,g)&&authorize(scope)===true
  must(permit(g)&&host.inventory().key===g.expected,'release mismatch')
  const final=journal({run:'out-'+g.frame.slice(0,28),build:digest(g),key:t.key})
  const archive=createHmac('sha256',t.key).update('11f/ordered-output')
  let identityAffectedRows=0,received=0,reads=0,exceptions=0,orphans=0,unavailable=0,claims=0,unknown=0
  const read=n=>{
    const ids=t.read(n)
    if(++reads%100===0)progress('read',reads)
    return ids
  }
  const storeEvidence=(n,row,scope)=>{
    must(n===received+1&&n===row.n&&same(scope,g)&&row.binding?.request===t.commitments[n-1]&&
      row.binding.ordered===digest(t.read(n))&&row.binding.build===g.expected,'stored row binding')
    const affected=t.read(n).map(id=>identityGaps.has(id))
    if(affected.some(Boolean))identityAffectedRows++
    const receipt={request:t.commitments[n-1],trace:digest(row),affected}
    const prior=final.find(n)
    if(!prior)final.claim(n,receipt)
    else must(prior.identity===digest(receipt),'different stored evidence')
    if(!prior?.result)final.record(n,row)
    const verified=final.find(n)
    must(verified.identity===digest(receipt)&&digest(verified.result)===receipt.trace,'archive readback')
    archive.update(JSON.stringify([n,receipt]))
    if(row.issues.some(x=>x.stage==='worker'))exceptions++
    if(row.issues.some(x=>x.code==='orphan_claim'||x.code==='interrupted_without_retry'))orphans++
    if(row.plan?.status==='ready')claims++
    else if(row.plan?.status==='blocked')unavailable++
    else unknown++
    if(++received%100===0)progress('archive',received)
  }
  const result=await host.capture({expected:g.expected,protocols:g.protocols,frame:g.frame,commitments:t.commitments,
    key:t.key,permit,verifyRow:t.verifyRow,read,storeEvidence,concurrency})
  must(received===1000&&reads===1000&&result.all===1000&&host.inventory().key===g.expected,'incomplete custody')
  return {counts:publicCounts(result),identityAffectedRows,received,claims,unavailable,unknown,exceptions,orphans,
    archive:archive.digest('hex'),sourceReceipts:'pending',humanEvidence:false}
}
