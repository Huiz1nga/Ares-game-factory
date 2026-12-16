import {classify,pairedReport,unanswered} from '../paired-protocol/paired.mjs'
import {modes} from '../paired-protocol/register.mjs'
import assert from 'node:assert/strict'
export const primary='jointProgress'
const W=['longVerified','longGain','longWin','longLost','longOpen','longIdleWin','longJointProgress','longJointWin']
const all=(...v)=>v.some(x=>x===false)?false:v.every(x=>x===true)?true:null
const unknown=()=>Object.fromEntries(W.map(k=>[k,null]))
const reasonCodes=['ended-before-frame','clock-or-input','unstable','world-state','sparse','short','action','visual','blocked','not-run','process']
const faults=['no-response','invalid-answer','interrupted','timeout','not-dispatched']
export function failure(link,mode,why){
  assert.ok(faults.includes(why))
  return {...unanswered(link,mode,why),extra:unknown(),longReason:why}
}
export function evidence(link,answer,row){
  const v=classify(answer,row)
  assert.ok(v.reason===null||reasonCodes.includes(v.reason))
  assert.ok(['part','core','analogy','dossier','none','custom'].includes(v.scope))
  assert.ok(v.roles.every(r=>['rule','gap','dossier','custom','unknown'].includes(r.basis)&&
    ['missing','pass','confirm','veto','unknown'].includes(r.claim)))
  const q=row?.long
  let extra=unknown(),longReason=answer.flags.ready?'unobserved':'blocked'
  if(q&&!q.error&&answer.flags.ready){
    for(const k of ['reset','clock','replay','verified','idleWin','gain','win'])assert.equal(typeof q[k],'boolean')
    assert.ok(['playing','won','lost'].includes(q.status)&&Number.isInteger(q.score)&&Number.isInteger(q.frames)&&q.frames>0&&q.frames<=2700)
    assert.equal(q.verified,q.clock&&q.replay&&q.reset&&q.nonzero>0&&q.paints>0)
    assert.equal(q.gain,q.verified&&Number.isInteger(q.lead)&&q.lead>0&&q.lead<=q.frames)
    assert.equal(q.win,q.verified&&!q.idleWin&&q.status==='won'&&q.score===5)
    extra.longVerified=q.verified
    longReason=q.verified?'measured':!q.clock?'clock':!q.reset?'reset':!q.replay?'replay':'no-input'
    if(q.verified)Object.assign(extra,{longGain:q.gain,longWin:q.win,longLost:q.status==='lost',
      longOpen:q.status==='playing',longIdleWin:q.idleWin})
  }
  extra.longJointProgress=all(v.flags.joint,extra.longGain)
  extra.longJointWin=all(v.flags.joint,extra.longWin)
  // Drop the transient role allocation, original config, ordinals and all observation details.
  const {mode,flags,roles,scope,needs,missing,human,reason}=v
  return {link,mode,flags,roles,scope,needs,missing,human,reason,extra,longReason}
}
const histogram=labels=>Object.fromEntries([...new Set(labels)].sort().map(s=>[s,labels.filter(l=>l===s).length]))
function crossed(pairs){
  const ret={both:0,gain:0,loss:0,neither:0,unknown:0}
  for(const [x,y] of pairs){
    const key=typeof x!=='boolean'||typeof y!=='boolean'?'unknown':x?y?'both':'loss':y?'gain':'neither'
    ret[key]++
  }
  return ret
}
export function summarize(groups,n){
  const r=pairedReport(groups,n)
  for(const k of modes){
    const rows=groups[k],t=r.totals[k]
    t.longReason=histogram(rows.map(q=>q.longReason))
    for(const key of W){
      const yes=rows.filter(q=>q.extra[key]===true).length,no=rows.filter(q=>q.extra[key]===false).length
      t.flags[key]={yes,no,unknown:n-yes-no}
    }
    t.legacy_strict=crossed(rows.map(q=>[q.flags.legacy,q.flags.strict]))
    t.short_long_gain=crossed(rows.map(q=>[q.flags.progress,q.extra.longGain]))
    t.short_long_win=crossed(rows.map(q=>[q.flags.win5,q.extra.longWin]))
    for(const v of Object.values(t.flags))assert.equal(v.yes+v.no+v.unknown,n)
    for(const m of t.roles)assert.equal(Object.values(m).reduce((a,b)=>a+b,0),n)
  }
  for(const [pair,result] of Object.entries(r.differences)){
    const [a,b]=pair.split('_')
    for(const key of W)result.table[key]=crossed(groups[a].map((q,i)=>[q.extra[key],groups[b][i].extra[key]]))
    for(const v of Object.values(result.table))assert.equal(Object.values(v).reduce((a,b)=>a+b,0),n)
  }
  return r
}
