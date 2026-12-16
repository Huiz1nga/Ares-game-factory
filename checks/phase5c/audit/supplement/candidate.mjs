// Only a host may supply a future request. Never draws, reorders, resolves a gap or changes a selection.
import {one,runProbe} from '../bridge/join.mjs'
import {loadOne,issue,clean,same,must,digest} from '../bridge/plan.mjs'
import {contracts} from '../actions/contracts.mjs'
import {assess,requireClock} from './run.mjs'
import {kinds} from './witness.mjs'
import {preflight,deferred} from './later.mjs'
import {spacing} from './spacing.mjs'
import {fixedChoice} from './choice.mjs'

export const pending='pending_external_receipts'
const validGrade=v=>Array.isArray(v)&&v.length===7&&v.slice(0,3).every(x=>/^#[0-9a-f]{6}$/i.test(x))&&
  v.slice(3).every((x,i)=>Number.isInteger(x)&&x>=(i===3?-100:0)&&x<=100)
export function bind(r,returned,expected){
  const p=r.plan
  const roles=(p?.claims??[]).map((claim,i)=>{
    const o=expected[i]
    return {slot:i,mode:claim.mode,decision:o?.proof?.decision??null,basis:o?.proof?.basis??null,
      caution:o?.proof?.issue??null,offer:o?digest(o):null,measurement:o?.measurement?.digest??null,
      source:!o?'gap':o.mode==='custom'?'consent_missing':o.proof?.decision==='confirm'?'confirmation_pending':pending}
  })
  const out={roles,issues:[],credit:pending,status:'pending',config:null}
  const stop=code=>{out.issues.push(issue('binding',code));return out}
  if(!p||p.status!=='ready'||!returned?.config)return stop(p?.status==='blocked'?'blocked':'no_bound_config')
  if(expected.length!==3||!Array.from(expected).every(Boolean)||!same(expected,returned.selections))return stop('default_selection_changed')
  if(roles.some(x=>x.decision==='veto'))return stop('veto')
  const grade=expected[1].grade,extra=grade!==undefined
  if(extra&&(!validGrade(grade)||expected[1].look!=='spectrum'||!same(grade,returned.config.grade)))return stop('grade_mismatch')
  if(!extra&&expected[1].look==='spectrum')return stop('missing_grade')
  const config=extra?{...p.config,grade}:p.config
  if(!same(config,returned.config))return stop('config_changed')
  if(!p.eligible&&(!r.issues.length||r.issues.some(x=>!(x.stage==='scope'&&x.code==='unregistered_engine'||
    extra&&x.stage==='plan'&&x.code==='config_not_bound'))))return stop('plan_issues')
  out.config=structuredClone(config)
  out.gradeSidecar=extra
  out.tentative=roles.filter(v=>v.decision==='confirm').map(v=>v.slot)
  if(!same(out.tentative,returned.tentative??[]))return stop('confirmation_disclosure_changed')
  if(out.tentative.length)out.issues.push(issue('source','preview_only_pending_consent'))
  out.bound=true
  return out
}
export async function inspectOnce(ids,api,load=engine=>loadOne('production/forge/'+engine+'/index.mjs')){
  let captured
  const expected=[]
  const r=await one(0,ids,{...api,
    offer:typeof api.offer!=='function'?undefined:(o,i)=>{
      const v=api.offer(o,i);expected[i]=structuredClone(v);return v
    },
    plan:typeof api.plan!=='function'?undefined:(a,b)=>{
      const p=api.plan(a,b)
      if(p)captured=structuredClone({config:p.config,selections:p.selections,tentative:p.tentative})
      return p
    }},{planOnly:true})
  const d=r.D=bind(r,captured,expected)
  if(!d.bound)return r
  const c=d.config,k=c.engine
  try{
    if(!Object.hasOwn(contracts,k)&&!kinds.includes(k)&&!Object.hasOwn(deferred,k)){
      d.status='unregistered'
      d.issues.push(issue('scope','no_action_model'));return r
    }
    requireClock(api)
    must(/^[a-z]+$/.test(k),'engine format')
    const runtime=await load(k)
    if(!runtime.api?.createScene){
      const why=issue('runtime',runtime.error??'missing_factory')
      d.issues.push(why)
      if(r.plan.eligible)r.issues.push(why)
      return r
    }
    const f=runtime.api.createScene
    r.runtime=runtime.hash
    // Older routes receive exactly the original C input and its original cap. Never pass a D observation back to A or B.
    if(r.plan.eligible){
      try{runProbe(r,api,f,r.plan.config)}catch(e){r.issues.push(issue('adapter',clean(e)))}
    }
    if(kinds.includes(k)||Object.hasOwn(deferred,k)){
      const evidence=kinds.includes(k)?assess(api,f,c):preflight(api,f,c)
      const {issues,...body}=evidence
      Object.assign(d,body)
      d.issues.push(...issues)
      if(k==='story'||k==='idle'&&c.pattern==='pulse'){
        d.spacing=spacing(api,f,c)
        if(d.spacing.merged)d.issues.push(issue('shell','tight_input_merged'))
        if(!d.spacing.split||d.spacing.tight.tape.drift.length||d.spacing.spaced.tape.drift.length)
          d.issues.push(issue('shell','spacing_needs_review'))
      }
      if(k==='story'){
        d.choice=fixedChoice(api,f,c,true)
        if(d.choice.confirmationOnly)d.issues.push(issue('choice','fixed_confirm_only_won'))
        if(!d.choice.directionEffect)d.issues.push(issue('choice','no_ledger_divergence'))
        if([d.choice.automatic,d.choice.left,d.choice.other].some(x=>!x.repeat||x.trace.drift.length))
          d.issues.push(issue('choice','fixed_control_unverified'))
      }
      if(d.withinOriginalCap===false)d.issues.push(issue('scope','past_original_cap'))
    }else if(d.gradeSidecar){
      // Only new grade binding prevented registration. Keep an isolated preview under D, with no A/B promotion.
      d.status='extended_preview'
      const alt={A:'not_run',B:'not_run',issues:[]}
      d.preview=alt
      runProbe(alt,api,f,c)
      d.issues.push(...alt.issues)
    }else d.status='original_only'
  }catch(e){d.issues.push(issue('adapter',clean(e)))}
  return r
}
export function disposition(row){
  const d=row.D
  return {n:row.n,plan:row.plan?.status??'unavailable',A:row.A??'not_run',B:row.B??'not_run',
    D:d?.status??'pending',source:pending,consent:d?.tentative?.length?'pending':'not_established',
    issues:[...row.issues,...(d?.issues??[])],art:(d?.art??row.art)?.screenWorld?.geometryEffect??null}
}
