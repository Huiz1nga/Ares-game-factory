// Pure protocol functions. No sampling, catalogue access, persistence or execution hook.
import assert from 'node:assert/strict'
import {modes} from './register.mjs'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const keys=[['engine','pattern'],['world','look','grade'],['feel','tempo']]
const changeGuard=(ids,plan,mode)=>{
  const order=plan.ids.map(v=>ids.indexOf(v))
  assert.deepEqual([...order].sort(),[0,1,2])
  if(mode==='original')assert.deepEqual(order,[0,1,2])
  if(mode==='lockPlay')assert.equal(order[0],0)
  assert.deepEqual(plan.rows.map(v=>v.id),plan.ids)
  assert.equal(plan.selections.length,3)
  return order
}
function tier(v,role,scope){
  if(!v)return {basis:'gap',claim:'missing',linked:false,needs:false}
  const basis=['dossier','rule','custom'].includes(v.mode)?v.mode:'unknown'
  const direct=['dossier','rule'].includes(basis)
  const linked=Boolean(direct&&v.key&&v.rule&&(v.source||v.store?.digest||v.measurement)&&
    (v.cues?.length||v.witness||v.measurement||v.store?.evidence?.length||v.reason))
  const claim=['pass','confirm','veto'].includes(v.proof?.decision)?v.proof.decision:'unknown'
  // A pass is a product claim. Keep source traceability and gameplay scope as separate axes.
  const needs=claim!=='pass'||!linked||role===0&&!['part','core','dossier'].includes(scope)
  return {basis,claim,linked,needs}
}
export function first(api,ids,mode,permission=false,synthetic=false){
  assert.ok(modes.includes(mode))
  assert.ok(ids.length===3&&new Set(ids).size===3)
  assert.ok(mode==='original'||permission===true,'allocation permission required')
  const options={seed:synthetic?271:42,difficulty:'normal',target:5}
  const base=api.plan([...ids],{...options})
  const baseKey=JSON.stringify([base.ids,base.selections,base.config])
  let selected=base
  if(mode!=='original'){
    const ranked=api.arrangements([...ids],{base,pinned:[mode==='lockPlay',false,false]})
    assert.equal(ranked.length,mode==='lockPlay'?2:6)
    assert.equal(new Set(ranked.map(x=>JSON.stringify(x.plan.ids))).size,ranked.length)
    selected=ranked[0].plan // No choosing another result on failure.
    assert.deepEqual(ranked[0].order,selected.ids.map(x=>ids.indexOf(x)))
    assert.equal(JSON.stringify([base.ids,base.selections,base.config]),baseKey)
    if(mode==='lockPlay')assert.deepEqual(selected.selections[0],base.selections[0])
  }
  const order=changeGuard(ids,selected,mode)
  assert.ok(['ready','blocked'].includes(selected.status))
  const scope=selected.selections[0]?api.decisionScope(selected.rows[0],selected.selections[0]).kind:'none'
  const roles=selected.selections.map((v,i)=>{
    assert.deepEqual(v,selected.rows[i].available[i][0]??null,'non-default choice')
    return tier(v,i,scope)
  })
  const ready=selected.status==='ready'
  if(ready){
    assert.ok(selected.config&&roles.every(x=>x.basis!=='gap'))
    for(let i=0;i<3;i++)for(const k of keys[i])assert.deepEqual(selected.config[k]??null,selected.selections[i][k]??null,'role mapping '+k)
    for(const [k,v] of Object.entries(options))assert.equal(selected.config[k],v)
  }else assert.equal(selected.config,null)
  const explicit=roles.flatMap((r,i)=>r.claim==='confirm'?[i]:[])
  assert.deepEqual(selected.tentative??[],explicit)
  const needs=roles.filter(r=>r.needs).length,missing=roles.filter(r=>r.basis==='gap').length
  const flags={ready,explicitConfirm:explicit.length>0,confirmation:needs>0,
    threeClaims:ready&&roles.every(x=>x.claim==='pass'),threeLinked:ready&&roles.every(x=>x.linked),
    supported:ready&&!needs,allDossier:ready&&roles.every(x=>x.basis==='dossier'),
    swapped:order.some((n,i)=>i!==n),changedPlay:order[0]!==0}
  return {mode,order,scope,roles,coverage:selected.coverage,needs,missing,flags,config:selected.config,human:'unknown'}
}
export function classify(answer,observed){
  const a=observed?.action,v=observed?.visual
  if(answer.config&&observed?.config)assert.deepEqual(answer.config,observed.config,'wrong pairing')
  const flags={...answer.flags}
  const eligible=answer.flags.ready&&answer.config&&observed&&!observed.error
  const read=value=>value===false?false:value===true?true:null
  const action=k=>eligible&&!a?.error?read(a?.[k]):null
  Object.assign(flags,{legacy:eligible?read(v?.legacy):null,strict:eligible?read(v?.strict):null,
    entered:action('entered'),trial:action('trial'),progress:action('progress'),win5:action('verifiedWin'),
    replay:action('replay'),reset:action('reset'),idleWin:action('idleWin'),clock:action('clock')})
  for(const k of ['pattern','feel','tempo'])flags[k]=eligible&&a?.clock?read(a[k]?.observed):null
  flags.removal=eligible&&a?.clock&&a.noActionSameSteps!==undefined?a.noActionSameSteps!==null&&a.noAction!==null:null
  const all=items=>items.some(x=>x===false)?false:items.every(x=>x===true)?true:null
  flags.joint=all([flags.supported,flags.trial,flags.pattern,flags.feel,flags.strict])
  flags.jointProgress=all([flags.joint,flags.progress])
  flags.jointWin=all([flags.joint,flags.win5])
  return {...answer,flags,human:'unknown',reason:!answer.flags.ready?'blocked':!observed?'not-run':
    observed.error||a?.error||v?.error||v?.reason||null}
}
export const columns=['ready','explicitConfirm','confirmation','threeClaims','threeLinked','supported','allDossier',
  'swapped','changedPlay','clock','replay','reset','entered','trial','removal','progress','win5','idleWin',
  'pattern','feel','tempo','legacy','strict','joint','jointProgress','jointWin']
export function unanswered(link,mode,reason='no-response'){
  assert.ok(link&&modes.includes(mode)&&['no-response','invalid-answer','interrupted','timeout','not-dispatched'].includes(reason))
  return {link,mode,reason,scope:'unknown',human:'unknown',needs:null,missing:null,
    roles:keys.map(()=>({basis:'unknown',claim:'unknown',linked:null})),
    flags:Object.fromEntries(columns.map(k=>[k,null]))}
}
export function summarize(rows){
  const tally=list=>Object.fromEntries([...new Set(list)].map(k=>[k,list.filter(v=>k===v).length]))
  const group=k=>{
    const yes=rows.filter(r=>r.flags[k]===true).length,no=rows.filter(r=>r.flags[k]===false).length
    return {yes,no,unknown:rows.length-yes-no}
  }
  return {n:rows.length,humanUnknown:rows.length,flags:Object.fromEntries(columns.map(k=>[k,group(k)])),
    roles:keys.map((_,i)=>tally(rows.map(x=>{const r=x.roles[i];return r.basis+'/'+r.claim+'/'+(r.linked?'trace':'none')}))),
    scope:tally(rows.map(x=>x.scope)),burden:tally(rows.map(x=>x.missing===null?'unknown':x.missing+' gap '+x.needs+' confirm')),
    reasons:tally(rows.map(x=>x.reason??'measured'))}
}
export function pairedReport(groups,denominator){
  assert.ok(Number.isSafeInteger(denominator)&&denominator>0)
  const totals={}
  for(const mode of modes){
    const rows=groups[mode]
    assert.equal(rows.length,denominator)
    assert.ok(rows.every(r=>r.mode===mode&&r.human==='unknown'))
    totals[mode]=summarize(rows)
  }
  const differences={}
  for(const [a,b] of [['original','auto'],['original','lockPlay'],['lockPlay','auto']])
    differences[a+'_'+b]=compare(groups[a],groups[b])
  return {totals,differences}
}
export function compare(left,right){
  assert.equal(left.length,right.length)
  assert.equal(new Set(left.map(x=>x.link)).size,left.length,'duplicate pairing')
  const table={}
  for(const k of columns){
    const counts={both:0,gain:0,loss:0,neither:0,unknown:0}
    for(let n=0;n<left.length;n++){
      const a=left[n],b=right[n]
      assert.ok(a.link&&b.link&&a.link===b.link,'not the same unit or order')
      const x=a.flags[k],y=b.flags[k]
      if(typeof x!=='boolean'||typeof y!=='boolean')counts.unknown++
      else counts[x?y?'both':'loss':y?'gain':'neither']++
    }
    table[k]=counts
  }
  return {n:left.length,table}
}

