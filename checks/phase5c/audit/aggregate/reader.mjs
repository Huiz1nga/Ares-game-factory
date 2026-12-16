// No file paths, catalogue, sampling decisions or candidate execution here. Read a CLOSED F archive only.
import {createDecipheriv,createHmac} from 'node:crypto'
import {must,digest,same} from '../bridge/plan.mjs'
import {dpapi,unpack,valid} from '../custody/packet.mjs'
import {hash} from '../draw.mjs'
import {aggregate} from './report.mjs'

function plaintext(buf){
  try{return JSON.parse(buf)}finally{buf.fill(0)}
}
function decrypt(bytes,t,run,n,kind){
  const d=createDecipheriv('aes-256-gcm',t.key,bytes.subarray(0,12))
  d.setAAD(Buffer.from(JSON.stringify(['commons-11e',run,digest(t.grant),n,kind])))
  d.setAuthTag(bytes.subarray(12,28))
  return plaintext(Buffer.concat([d.update(bytes.subarray(28)),d.final()]))
}
function verifyCounts(report,entries,result){
  const a=report.已记录的机器观察,b=report.附加观察.方案
  const counts={total:1000,roles:3000,AReplay:a.移动复演,BReplay:a.动作复演,triggered:a.共同动作触发,
    objectiveAndReplay:a.共同目标和复演,controls:a.共同控制,pairedWorld:a.共同画面,
    controlsAndArt:a.共同控制及画面,overOriginalCap:a.超原上限,missingArt:a.缺显示画面对照,
    needsConfirmation:a.已披露需确认,missingSources:1000}
  must(same(result.counts,counts)&&result.claims===b.声明就绪.组数&&result.unavailable===b.声明阻断&&
    result.unknown===b.状态待验&&result.orphans===b.中断&&result.exceptions===b.进程异常&&
    result.identityAffectedRows===entries.filter(e=>e.affected.some(Boolean)).length,'counts')
}

// F binds three boolean catalogue-drift flags into each claim, not into the row body.
// Match the authenticated digest against the eight legal flag tuples. Never consult a new catalogue.
function receiptFor(request,row,identity){
  const trace=digest(row)
  const candidates=Array.from({length:8},(_,i)=>({request,trace,affected:[1,2,4].map(k=>!!(i&k))}))
  const matched=candidates.filter(v=>digest(v)===identity)
  must(matched.length===1,'flags')
  return matched[0]
}

export function consume({metadata,doc,expectation,marker,summaryBytes,loadPacket,readEntry,synthetic}){
  const {meta,claim,pub,protocols}=metadata
  must(typeof synthetic==='boolean'&&synthetic===(meta.protocol==='artificial-11f')&&
    valid(expectation)&&digest(doc)===expectation&&doc.protocols===protocols&&valid(protocols)&&
    digest(doc.inventory.doc)===doc.inventory.key,'scope')
  const record={mode:synthetic?'simulation':'authorized',registration:meta.registration,
    expectation,expected:doc.inventory.key,protocols}
  must(same(marker,record),'marker')
  const scope={expected:record.expected,protocols:digest(record)}
  const summary=plaintext(dpapi('Unprotect',summaryBytes,scope.protocols))
  const final=summary.result
  must(same(summary.record,record)&&final?.received===1000&&valid(final.archive)&&final.humanEvidence===false&&
    final.sourceReceipts==='pending'&&final.counts?.total===1000&&final.counts.roles===3000&&
    final.counts.missingSources===1000,'not a complete F collection')
  // No private packet access before all public bindings and the encrypted closing summary match.
  const {poolText,blob}=loadPacket()
  let t
  try{
    const text=poolText.replaceAll('\r\n','\n')
    must(hash(text)===meta.files['pool.json'],'frame data')
    t=unpack({meta,claim,pub,pool:JSON.parse(text),blob},scope)
    const run='out-'+t.frame.slice(0,28),rows=[]
    const accumulator=createHmac('sha256',t.key).update('11f/ordered-output')
    for(let n=1;n<=1000;n++){
      const read=k=>decrypt(readEntry(run,n,k),t,run,n,k)
      const request=t.commitments[n-1],item=read('claim'),out=read('result'),row=out.result
      const line=t.read(n)
      must(row?.n===n&&item.identity===out.identity&&row.binding?.request===request&&
        row.binding.build===record.expected&&row.binding.ordered===digest(line)&&
        t.verifyRow(n,line,request,t.grant)===true,'binding')
      const pack=receiptFor(request,row,out.identity)
      accumulator.update(JSON.stringify([n,pack]))
      rows.push({row,affected:pack.affected})
    }
    must(accumulator.digest('hex')===final.archive,'archive')
    const report=aggregate(rows,synthetic)
    verifyCounts(report,rows,final)
    return report
  }finally{t?.close();blob.fill(0)}
}
