import {inspectPlan,issue,clean,digest,same,loadOne} from './plan.mjs'
import {mounted,verifyReplay,clockTrace,rates,compress} from './clock.mjs'
import {controller,projections} from './control.mjs'
import {playback} from '../signals.mjs'
import {probe,contrastConfig} from '../actions/probe.mjs'
import {tapProbe} from '../actions/drivers.mjs'
import {contracts} from '../actions/contracts.mjs'

export const uncaught=(n,e)=>({n,issues:[issue('adapter',clean(e))],A:'not_run',B:'not_run'})
const omit=(o,k)=>Object.fromEntries(Object.entries(o).filter(([name])=>name!==k))
const diff=(a,b)=>a.reduce((n,x,i)=>n+Number(i<b.length&&!same(x,b[i])),0)
function clockControls(api,factory,c){
  const cap=tapProbe.length
  const apply=config=>mounted(api,factory,config,tapProbe,{cap,track:true})
  const base=apply(c)
  function compare(other){
    return {shared:Math.min(base.signal.length,other.signal.length),changed:diff(base.signal,other.signal),
      tickChanges:diff(base.ticks,other.ticks),steps:other.actual.length,awardCount:other.awards.length}
  }
  const feel=apply(contrastConfig(c,'feel'))
  const tempo=c.tempo?apply(omit(c,'tempo')):null
  return {steps:base.actual.length,feel:compare(feel),tempo:tempo?compare(tempo):null,
    tempoTable:rates(api.tempoRate,c.tempo),defaultTempoTable:rates(api.tempoRate,undefined),
    inputDigest:digest(tapProbe),wallSchedule:base.ticks.slice(0,60),
    artFeed:base.actual.slice(0,base.ticks.slice(0,60).reduce((a,b)=>a+b,0))}
}
export function runProbe(r,api,factory,config,{startController=controller,full=true,sampled=true}={}){
  const c=config,k=c.engine
  const problem=(where,code)=>r.issues.push(issue(where,code))
  if(!Object.hasOwn(contracts,k)){problem('scope','unregistered_engine');return r}
  if(!api.decorate||!api.mountPlayer){problem('shell','shell_unavailable');return r}
  if(!api.tempoRate){
    problem('clock','tempo_api_unavailable')
    r.timing='legacy_diagnostic_only'
  }else r.timing='mounted'
  if(k==='pulse'){
    problem('B','chart_phrase_schema_not_registered')
    r.B='not_adapted';r.A='no_projection'
    return r
  }
  const control=startController(c)
  if(!control){problem('controller','unavailable');return r}
  let raw
  try{
    raw=mounted(api,factory,c,control,{sampled})
    r.screen=clockTrace(raw)
    r.screen.cadence=sampled?'hold-through-one-step':'single-screen-frame'
    if(!verifyReplay(api,factory,c,raw)){problem('clock','wall_replay_diverged');return r}
    r.screen.repeat=true
    if(raw.drift.length){problem('clock','independent_tick_mismatch');r.timing='inconsistent'}
  }catch(e){problem('shell',clean(e));return r}
  if(raw.status!=='won'||raw.score!==5){
    problem('controller',raw.status==='lost'?'lost_with_first_controller':'wall_cap_or_unfinished')
    return r
  }
  if(raw.actual.length>3600){problem('clock','simulation_cap');return r}
  const create=api.decorate(factory)
  if(c.tempo&&api.tempoRate){
    try{
      const other=mounted(api,factory,omit(c,'tempo'),raw.wall,{cap:raw.wall.length,track:false})
      r.tempoAblation={tickChanges:diff(raw.ticks,other.ticks),otherScore:other.score,otherStatus:other.status,
        eventChanges:!same(raw.awards,other.awards),otherSteps:other.actual.length}
    }catch(e){problem('clock',clean(e))}
  }
  if(!full){problem('scope','shell_only');return r}
  try{
    const s=clockControls(api,factory,c)
    r.artInput={ticks:s.wallSchedule,actual:s.artFeed}
    delete s.wallSchedule;delete s.artFeed
    r.clock=s
    if(c.tempo&&api.tempoRate&&!s.tempo.tickChanges&&!r.tempoAblation?.tickChanges)
      problem('clock','tempo_effect_unobserved')
  }catch(e){problem('clock',clean(e))}
  if(!Object.hasOwn(projections,k)){
    r.A='no_projection'
    problem('A','no_registered_actor_projection')
  }else try{
    r.motion=playback(()=>create(c),projections[k],raw.actual)
    r.A='mechanical_replay'
  }catch(e){r.A='unverified';problem('A',clean(e))}
  try{
    const v=probe(create,c,(_,t)=>raw.actual[t]??0)
    const {inputs,...evidence}=v
    if(!same(inputs,raw.actual))throw Error('simulation tape changed')
    r.action=evidence;r.B='mechanical_replay'
    if(!v.playEffect)problem('B','play_effect_unobserved')
    if(!v.feel.effect)problem('B',v.onlyAnimation?'selector_animation_only':'feel_effect_unobserved')
    if(!v.stableArt)problem('B','world_changed_logic')
    if(v.denied.fixed===5)problem('risk','confirm_only_won')
  }catch(e){r.B='unverified';problem('B',clean(e))}
  return r
}
export async function one(n,ids,api,opts={}){
  const r={n,A:'not_run',B:'not_run',issues:[],credit:'pending_independent_review'}
  try{
    const result=inspectPlan(ids,api)
    const {issues,...plan}=result
    r.plan=plan;r.issues=issues
    if(!result.eligible||opts.planOnly)return r
    const c=result.config
    const module=await (opts.loadEngine??(async engine=>loadOne('production/forge/'+engine+'/index.mjs')))(c.engine)
    if(!module.api?.createScene){
      r.issues.push(issue('runtime',module.error??'factory_unavailable'))
      return r
    }
    r.runtime=module.hash
    return runProbe(r,api,module.api.createScene,c,opts)
  }catch(e){
    r.issues.push(issue('adapter',clean(e)))
    return r
  }
}

// Keep simulation evidence separate from independent, role-bound receipts.
export function evidenceForReview(row,{build,request,labels,visual}={}){
  if(!row.action||!row.screen?.repeat||!visual||row.timing!=='mounted')throw Error('incomplete row')
  const inputs=row.screen.actual.flatMap(([m,n])=>Array(n).fill(m))
  return {n:row.n,build,request,labels,status:'ready',visual,probe:{...row.action,inputs}}
}

export function summary(rows){
  const counts={}
  for(const r of rows)for(const p of r.issues){
    const k=[p.stage,p.code,p.slot??''].join('/');counts[k]=(counts[k]??0)+1
  }
  const total=fn=>rows.filter(fn).length
  return {rows:rows.length,ready:total(r=>r.plan?.eligible),mountedWin:total(r=>r.screen?.repeat&&r.screen.status==='won'),
    movementReplay:total(r=>r.A==='mechanical_replay'),actionReplay:total(r=>r.B==='mechanical_replay'),
    reasons:counts,independentCredit:'not_scored'}
}
