// Final adapters run only in the independent review host. No app-provided grade or receipt.
import {evaluate} from '../rubric.mjs'
import {verifyReceipts} from '../receipts.mjs'
import {secondary} from '../actions/reduce.mjs'
import {must,same} from './plan.mjs'
import {evidenceForReview} from './join.mjs'

function indexed(rows){
  const m=new Map()
  for(const row of rows){
    must(Number.isInteger(row.n)&&row.n>=1&&row.n<=1000&&!m.has(row.n),'duplicate or invalid result')
    m.set(row.n,row)
  }
  return m
}
export function primaryAttempt(ids,r,review){
  const valid=r.plan?.status==='ready'&&r.plan.eligible
  const used=r.plan?.returnedIds??ids
  const record={n:r.n,original:ids,used,status:valid?'ready':r.plan?.status==='blocked'?'blocked':'error'}
  if(r.plan?.returnedIds&&!same(used,ids))record.status='blocked'
  // A layout and mechanic classification must be independently observed, never synthesized from an engine name.
  if(valid&&r.A==='mechanical_replay'&&r.screen?.repeat&&r.timing==='mounted'&&
    r.art?.lockedWorld?.geometryEffect&&review?.layout&&review?.mechanic)
    record.signal={mechanic:review.mechanic,layout:review.layout,response:r.motion.signal}
  return record
}

export function secondaryRecord(row,metadata){
  const {n}=row
  if(!row.action||!row.plan?.eligible||!row.art?.lockedWorld||
     row.timing!=='mounted'||!row.screen?.repeat)
    return {n,request:metadata.request,build:metadata.build,status:'unverified'}
  return evidenceForReview(row,{...metadata,visual:row.art.lockedWorld})
}

// reviews is independent evidence indexed by ordinal. No questions, tokens or candidate code are loaded here.
export function reduceBoth({originals,commitments,rows,reviews,primary,additional}){
  must(originals.length===1000&&commitments.length===1000&&primary.build===additional.build,'review frame')
  const m=indexed(rows),a=[],b=[]
  for(let n=1;n<=1000;n++){
    const report=m.get(n)
    if(!report)continue
    const verified=reviews.get(n)
    a.push(primaryAttempt(originals[n-1],report,verified))
    b.push(secondaryRecord(report,{request:commitments[n-1],build:additional.build,labels:verified?.labels??[]}))
  }
  const receipts=verifyReceipts(primary.index,primary.indexHash,primary.reader)
  const A=evaluate(originals,a,{build:primary.build,receipts})
  const B=secondary(commitments,b,additional)
  return {A,B}
}

