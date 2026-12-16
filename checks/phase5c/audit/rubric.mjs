// Pure post-review reducer. Only the independent auditor constructs the receipt map.
// No candidate callbacks and no link to the encrypted question bank.
import {jsonHash} from './draw.mjs'
import {clusters,comparable} from './signals.mjs'

export const roles=['play','art','feel']
const hash=h=>typeof h==='string'&&/^[0-9a-f]{64}$/.test(h)
const names=['direct','rule','consented','idea','gap']
const blank=()=>Object.fromEntries(names.map(x=>[x,0]))
const same=(x,y)=>jsonHash(x)===jsonHash(y)
export function ticket(build,n,ids,slot,used,kind,detail=null){
  return jsonHash(['review11a',build,n,ids,slot,used,kind,detail])
}

// Each map entry binds a reviewer-checked artifact digest to the exact build, role and chosen identity.
// Keep missing records in the denominator. Reject extra / duplicate receipts rather than picking the best.
export function evaluate(questions,attempts,{build,receipts}){
  if(!questions.length||!hash(build)||!(receipts instanceof Map))throw Error('audit manifest')
  const byN=new Map()
  for(const a of attempts){
    if(!Number.isInteger(a.n)||a.n<1||a.n>questions.length||byN.has(a.n))throw Error('invalid attempt ledger')
    byN.set(a.n,a)
  }
  const n=questions.length
  const out={n,slots:n*3,labels:blank(),byRole:roles.map(blank),rows:blank(),missing:0,errors:0,
    violations:0,rawSlots:0,rawTriples:0,readyClaims:0,traceableDirect:0,originalPlan:0,directPlan:0,partialPlan:0,
    directPlayable:0,partialPlayable:0,originalPlayable:0,consentedPlayable:0,unattributedRuntime:0,offlineEdited:0}
  const direct=[],original=[]
  const valid=t=>hash(receipts.get(t))
  for(const [j,ids] of questions.entries()){
    const k=j+1,a=byN.get(k)
    if(!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3||!ids.every(id=>typeof id==='string'&&id))
      throw Error('invalid input frame')
    const raw=roles.map((_,i)=>valid(ticket(build,k,ids,i,ids[i],'profile')))
    out.rawSlots+=raw.filter(Boolean).length
    if(raw.every(Boolean))out.rawTriples++
    if(!a)out.missing++
    if(a?.status==='ready')out.readyClaims++
    const error=a&&!['ready','blocked'].includes(a.status)
    if(error)out.errors++
    let violation=Boolean(a&&!error&&(!same(a.original,ids)||!Array.isArray(a.used)||a.used.length!==3||
      new Set(a.used).size!==3||!a.used.every(id=>typeof id==='string'&&id)))
    const labels=roles.map((_,i)=>{
      if(!a||error||violation)return 'gap'
      const u=a.used[i],has=kind=>valid(ticket(build,k,ids,i,u,kind))
      if(u!==ids[i]){
        if(has('priorConsent')&&has('replacementTrace'))return 'consented'
        violation=true
        return 'gap'
      }
      if(has('limit')&&has('fieldAblation')&&has('sourceFact')){
        if(raw[i]&&has('roleDossier'))return 'direct'
        if(has('ruleTrace'))return 'rule'
      }
      return has('specificIdea')?'idea':'gap'
    })
    if(violation){out.violations++;labels.fill('gap')}
    labels.forEach((label,i)=>{out.labels[label]++;out.byRole[i][label]++})
    // Worst unsupported role determines the mutually exclusive row class.
    const label=names[Math.max(...labels.map(l=>names.indexOf(l)))]
    out.rows[label]++
    if(label==='direct')out.traceableDirect++
    if(!a||violation||error)continue
    const checked=(kind,detail=null)=>valid(ticket(build,k,ids,'row',a.used,kind,detail))
    const planned=checked('coherentPlan')&&checked('roleLock')
    const unchanged=label==='direct'||label==='rule'
    if(unchanged&&planned){
      out.originalPlan++
      if(label==='direct')out.directPlan++
      else out.partialPlan++
    }
    const s=a.signal
    const runtime=a.status==='ready'&&comparable(s)&&checked('replay',s)&&checked('realInput')&&
      checked('observedObjective')&&checked('noIdleWin')&&checked('rendered')
    if(!runtime)continue
    if(!planned||!checked('threeEffects')||!checked('visualControl')){
      out.unattributedRuntime++
      continue
    }
    if(label==='consented'){out.consentedPlayable++;continue}
    if(!unchanged){out.unattributedRuntime++;continue}
    original.push(s)
    out.originalPlayable++
    if(label==='direct'){out.directPlayable++;direct.push(s)}
    else out.partialPlayable++
    if(checked('editExportOffline'))out.offlineEdited++
  }
  out.intervals=Object.fromEntries(['originalPlan','originalPlayable','directPlan','directPlayable'].map(name=>{
    const p=out[name]/n,z=1.959963984540054,den=1+z*z/n
    const mid=(p+z*z/(2*n))/den,r=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/den
    return [name,{rate:p,wilson95:[Math.max(0,mid-r),Math.min(1,mid+r)]}]
  }))
  out.clusterDirect=clusters(direct)
  out.clusterOriginal=clusters(original)
  out.maxClusterOfAll=original.length?out.clusterOriginal.maxShare*original.length/n:null
  out.originalGoal={plans:out.originalPlan>=.8*n,playable:out.originalPlayable>=.6*n,
    variety:original.length>0&&out.clusterOriginal.maxShare<=.1,integrity:out.violations===0&&out.missing===0}
  return out
}
