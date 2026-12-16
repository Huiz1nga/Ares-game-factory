// Identity, origin and parameter binding only. Nothing in the producer's output earns an audit receipt.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {contracts} from '../actions/contracts.mjs'

export const options=Object.freeze({seed:42,target:5,difficulty:'normal'})
export const slots=['play','art','feel']
export const keys=[['engine','pattern'],['world','look'],['feel','tempo']]
export const root=new URL('../../../../',import.meta.url)
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const canon=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
  Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
export const digest=x=>sha(canon(x))
export const same=(a,b)=>canon(a)===canon(b)
export const must=(ok,why)=>{if(!ok)throw Error(why)}
export const issue=(stage,code,slot)=>({stage,code,...(slot===undefined?{}:{slot})})
export const clean=e=>/^[a-z][a-z0-9 _-]{0,52}$/i.test(e.message)?e.message:'exception-'+sha(String(e.message)).slice(0,14)
const fileHashes=new Map()
export async function loadOne(rel){
  must(/^(studio\/forge\/(all|finish|runtime)|fusion\/weave\/catalog|production\/forge\/[a-z][a-z0-9-]*\/index)\.mjs$/.test(rel),'module path')
  const url=new URL(rel,root)
  try{
    const hash=sha(readFileSync(url))
    if(fileHashes.has(rel)&&fileHashes.get(rel)!==hash)return {rel,error:'module_drift'}
    const api=await import(url.href)
    fileHashes.set(rel,hash)
    if(sha(readFileSync(url))!==hash)return {rel,error:'module_drift'}
    return {rel,hash,api}
  }catch(e){return {rel,error:e.code==='ENOENT'?'missing':clean(e)}}
}

export async function loadPublic(){
  const [all,catalog,finish,runtime]=await Promise.all(['studio/forge/all','fusion/weave/catalog','studio/forge/finish','studio/forge/runtime'].map(p=>loadOne(p+'.mjs')))
  const needs={plan:all.api?.plan,offer:catalog.api?.offer,decorate:finish.api?.decorate,
    mountPlayer:runtime.api?.mountPlayer,tempoRate:runtime.api?.tempoRate}
  return {...needs,clockRate:runtime.api?.clockRate,advanceClock:runtime.api?.advanceClock,byId:catalog.api?.byId,profiles:catalog.api?.profiles,
    missing:Object.keys(needs).filter(k=>typeof needs[k]!=='function'),
    modules:[all,catalog,finish,runtime].map(({rel,hash,error})=>({rel,hash,error}))}
}

// An open rehearsal when no production plan exists. Never selected automatically for a blind request.
export function rehearsalPlan({byId,offer}){
  return function plan(ids,options){
    const rows=ids.map(id=>byId.get(id))
    const selections=rows.map((r,i)=>offer(r,i))
    const gaps=selections.flatMap((x,i)=>x?[]:[slots[i]])
    const config=gaps.length?null:{...options}
    if(config)selections.forEach((s,i)=>{for(const k of keys[i])if(s[k]!=null)config[k]=s[k]})
    const coverage=gaps.length?'gap':selections.every(s=>s.mode==='dossier')?'dossier':'rule'
    return {ids,options,rows,selections,coverage,config,gaps,status:gaps.length?'blocked':'ready'}
  }
}

const nonempty=x=>typeof x==='string'&&x.trim().length>0
const sourceFields=['key','mode','source','reason','rule','limit','origin','confidence','store','cues']
export function inspectPlan(ids,api){
  const issues=[],claims=[]
  const bad=(code,i)=>issues.push(issue('plan',code,i))
  const fail=()=>({issues,claims,eligible:false})
  if(!Array.isArray(ids)||ids.length!==3||!Array.from(ids).every(nonempty)||new Set(ids).size!==3){bad('invalid_question');return fail()}
  if(typeof api.plan!=='function'){bad('plan_unavailable');return fail()}
  const input=ids.slice(),opts={...options}
  const originals=ids.map(id=>api.byId?.get(id))
  const expectedOffers=originals.map((r,i)=>r&&api.offer?structuredClone(api.offer(r,i)):null)
  let p
  try{p=api.plan(input,opts)}catch(e){bad('throw_'+clean(e));return fail()}
  if(!same(input,ids)||!same(opts,options))bad('request_mutated')
  if(!p||typeof p!=='object'||!['ready','blocked'].includes(p.status)){bad('invalid_status');return fail()}
  if(!same(ids,p.ids))bad('order_or_identity')
  if(!Array.isArray(p.gaps))bad('gap_disclosure_missing')
  if(!p.options||Object.keys(options).some(k=>p.options[k]!==options[k]))bad('option_drift')
  if(!Array.isArray(p.rows)||p.rows.length!==3||!Array.isArray(p.selections)||p.selections.length!==3){
    bad('missing_rows_or_selections');return fail()
  }
  const derived={...options}
  for(let i=0;i<3;i++){
    const selected=p.selections[i],row=p.rows[i],original=api.byId?.get(ids[i])
    if(!row||row.id!==ids[i]||!original||original.id!==ids[i])bad('row_identity',i)
    const claim={role:slots[i],mode:selected?.mode??'gap'}
    claims.push(claim)
    if(!api.offer||!original){bad('catalog_unavailable',i);continue}
    const expected=expectedOffers[i]
    if(!selected){
      bad(expected?'available_but_omitted':'no_offer',i)
      continue
    }
    const pick=o=>Object.fromEntries([...keys[i],...sourceFields].map(k=>[k,o[k]??null]))
    claim.offerDigest=digest(pick(selected))
    claim.hasSource=nonempty(selected.source)
    claim.hasReason=nonempty(selected.reason)
    claim.hasLimit=nonempty(selected.limit)
    if(!['dossier','rule'].includes(selected.mode)||String(selected.key).startsWith('@'))bad('manual_or_unknown',i)
    if(!expected||!same(pick(expected),pick(selected)))bad('not_default_offer',i)
    if(!claim.hasReason||!nonempty(selected.rule))bad('missing_basis',i)
    for(const k of keys[i])if(selected[k]!=null)derived[k]=selected[k]
  }
  const coverage=claims.some(c=>c.mode==='gap')?'gap':claims.some(c=>c.mode==='custom')?'custom':
    claims.some(c=>c.mode==='rule')?'rule':'dossier'
  if(p.coverage!==coverage)bad('coverage_claim')
  if(p.status==='blocked'){
    bad('blocked')
    if(p.config!=null)bad('blocked_has_config')
  }else{
    if(!p.config||!same(p.config,derived))bad('config_not_bound')
    for(const k of ['engine','pattern','world','feel'])if(!nonempty(derived[k]))bad('missing_'+k)
    // Missing limits are reported to source review separately; they do not erase runtime evidence.
  }
  const result={status:p.status,coverage:p.coverage,claims,issues,
    ...(!same(p.ids,ids)?{returnedIds:p.ids}:{}),gapDigest:digest(p.gaps??[]),
    config:p.status==='ready'?derived:null,eligible:issues.length===0}
  if(result.eligible&&!Object.hasOwn(contracts,derived.engine)){
    issues.push(issue('scope','unregistered_engine'))
    result.eligible=false
  }
  return result
}
