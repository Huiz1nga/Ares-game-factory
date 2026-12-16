// Common observation only. No credential decisions are made in the candidate process.
import {boardDriver,boards} from './boards.mjs'
import {checker} from './transactions.mjs'
import {must,issue,clean,same,digest,loadOne} from '../bridge/plan.mjs'
import {contracts} from '../actions/contracts.mjs'
import {mounted,clockTrace,unpack} from '../bridge/clock.mjs'
import {assess,requireClock} from '../supplement/run.mjs'
import {fixedChoice} from '../supplement/choice.mjs'
import {runProbe} from '../bridge/join.mjs'
import {inspectOnce} from '../supplement/candidate.mjs'
import {kinds} from '../supplement/witness.mjs'
import {contrastConfig} from '../actions/probe.mjs'
import {tapProbe} from '../actions/drivers.mjs'
export const engines=[...new Set([...Object.keys(contracts),...kinds,...boards])]
const expand=r=>r.flatMap(([m,n])=>Array(n).fill(m))
const compact=r=>({status:r.status,score:r.score,awards:r.awards,frames:r.wall.length,steps:r.actual.length,drift:r.drift})
const census=(s,k)=>k==='logic'?[s.player,s.boxes,s.lit,s.closed,s.remaining]:
  k==='merge'?[s.cursor,s.moves,s.board,s.cleared,s.selection]:[s.mode,s.cursor,s.tool,s.tiles,s.population,s.output,s.streets,s.money]
function boardReplay(api,f,c,screen){
  const masks=expand(screen.actual)
  const scene=api.decorate(f)(c),opening=digest(scene.snapshot())
  function run(){
    const events=[],tick=checker(c.engine)
    let prev=0,a=scene.snapshot()
    must(digest(a)===opening,'board reset drift')
    for(const [i,m] of masks.entries()){
      scene.step(1/60,unpack(m))
      const b=scene.snapshot(),event=tick(a,b,m,prev)
      if(event)events.push([i+1,event[0],b.score,...event.slice(1)])
      a=b;prev=m
    }
    must(digest(a)===screen.final,'board state drift')
    return events
  }
  const events=run()
  scene.reset()
  must(same(events,run()),'board reset event drift')
  return events
}
function response(api,f,c){
  const trial=config=>{
    let g
    const states=[]
    const r=mounted(api,x=>{
      g=f(x)
      return {...g,step(dt,m){g.step(dt,m);states.push(census(g.snapshot(),c.engine))}}
    },config,tapProbe,{cap:tapProbe.length})
    return {states,r}
  }
  const a=trial(c),b=trial(contrastConfig(c,'feel'))
  const changed=a.states.flatMap((x,i)=>i<b.states.length&&!same(x,b.states[i])?[i]:[])
  const i=changed[0]
  return {shared:Math.min(a.states.length,b.states.length),changed:changed.length,first:i==null?null:
    {step:i+1,before:a.states[i],after:b.states[i]},drift:[...a.r.drift,...b.r.drift]}
}
function boardEvidence(e,api,f,c){
  const t=mounted(api,f,c,boardDriver(c),{cap:7200,sampled:true})
  e.screen=clockTrace(t)
  e.events=boardReplay(api,f,c,e.screen)
  e.repeat=true
  e.response=response(api,f,c)
  const probe=mounted(api,f,c,tapProbe,{cap:60})
  e.artInput={ticks:probe.ticks,actual:probe.actual}
  return e.screen
}
const changed=(a,b)=>a.status!==b.status||a.score!==b.score||!same(a.awards,b.awards)
function ablate(api,f,c,screen){
  const wall=expand(screen.wall),trial=(config,input)=>mounted(api,f,config,input,{cap:input.length})
  const ref=trial(c,wall)
  must(same(clockTrace(ref),Object.fromEntries(Object.entries(screen).filter(([k])=>!['repeat','cadence'].includes(k)))),'display replay mismatch')
  const ctrl={}
  const muted=wall.map(m=>m&15),fixed=wall.map(m=>m&16)
  const {tempo,...base}=c
  const tests={idle:[c,wall.map(()=>0)],noAction:[c,muted],noDirection:[c,fixed],
    reversed:[c,wall.map(m=>(m&16)|((m&5)<<1)|((m&10)>>1))],
    pattern:[contrastConfig(c,'pattern'),wall],world:[contrastConfig(c,'world'),wall],
    feel:[contrastConfig(c,'feel'),wall],tempo:[base,wall]}
  for(const [k,[config,line]] of Object.entries(tests)){
    try{
      const r=trial(config,line)
      ctrl[k]={...compact(r),eventChange:changed(ref,r),tickChange:ref.ticks.reduce((n,x,i)=>n+Number(i<r.ticks.length&&x!==r.ticks[i]),0)}
    }catch(err){ctrl[k]={error:clean(err)}}
  }
  return ctrl
}
function evaluate(r,api,f,c,e){
  const d=r.D,base=d.preview??r,k=c.engine
  const extra=kinds.includes(k),board=boards.includes(k)
  const s=board?boardEvidence(e,api,f,c):extra?d.screen:base.screen
  e.route=board?'new_board':extra?'D':d.preview?'extended':'B'
  if(!s){e.issues.push(issue('common','no_first_tape'));return}
  const a=base.action,ev=board?e.events:extra?d.events:a?.steps
  const repeat=board?e.repeat:extra?d.repeat&&d.resetReplay:s.repeat&&a?.replay
  const active=board?ev?.map(x=>x[1]):extra?ev?.map(x=>x[1]):a?.events
  e.eventsSeen=active?.length??0
  e.eventsByKind=Object.fromEntries([...new Set(active)].map(tag=>[tag,active.filter(x=>x===tag).length]))
  e.first={status:s.status,score:s.score,steps:s.steps,frames:s.frames,awards:s.awards,repeat:Boolean(repeat)}
  e.overOriginalCap=s.frames>3600||s.steps>3600
  e.control=ablate(api,f,c,s)
  const v=e.control
  e.triggered=Boolean(s.awards?.some(item=>item[2]>0)&&
    [v.noDirection,v.noAction].some(x=>x.eventChange)&&v.idle.score<s.score)
  e.alternateObservations={patternStateChanges:d.controls?.pattern?.changed??null,
    originalPlayEffect:a?.playEffect??null,baseConfirmedOnly:d.choice?.confirmationOnly??null}
  const complete=Object.values(v).every(x=>!x.error&&!x.drift.length)&&!s.drift.length
  const objective=repeat&&s.score===5&&s.status==='won'&&e.eventsSeen>=2&&complete
  const needsBoth=['quest','stealth','idle','sport','settle','merge','deck','duel','collect','aim','tactics','workshop','circuit'].includes(k)
  const movementRequired=needsBoth||k==='logic'||k==='pulse'&&c.pattern==='switch'
  const actionRequired=needsBoth||['story','jump'].includes(k)||k==='pulse'&&c.pattern!=='switch'
  const direction=v.noDirection.score<5,action=v.noAction.score<5
  e.gates={clock:complete,replayAndObjective:Boolean(objective),idle:v.idle.status!=='won',
    necessary:(direction||action)&&(!movementRequired||direction)&&(!actionRequired||action),
    decision:!d.choice?.confirmationOnly,pattern:v.pattern.eventChange===true,
    artTiming:v.world.eventChange===false&&!v.world.tickChange,feel:v.feel.eventChange===true||
      Boolean(board?e.response.changed>=2&&!e.response.drift.length:extra?d.phrase?.distinguishes||d.queue?.changed||
        d.controls?.feel?.changed>=2:a?.feel?.effect&&!a?.onlyAnimation)}
  for(const [name,ok] of Object.entries(e.gates))if(!ok)e.issues.push(issue('common',name+'_unconfirmed'))
  e.status=objective?'observed':'inconclusive'
  e.controlSupported=Object.values(e.gates).every(Boolean)
  if(e.overOriginalCap)e.issues.push(issue('scope','over_original_cap'))
  if(!e.artInput)e.artInput=extra?d.artInput:base.artInput
}
// A newer style may also carry a measured palette. Keep the earlier rejection and examine it only in E.
export function layered(r,selected,plan){
  if(r.D?.bound||r.plan?.status!=='ready'||r.issues.length!==1||r.issues[0].code!=='config_not_bound'||
    r.D?.issues?.[0]?.code!=='grade_mismatch'||!selected[1]||!same(selected,plan?.selections))return null
  const {look,grade,proof,measurement,mode}=selected[1]
  if(!look||look==='spectrum'||mode!=='rule'||proof?.decision!=='pass'||!Array.isArray(grade)||grade.length!==7||
    !grade.slice(0,3).every(x=>/^#[a-f0-9]{6}$/i.test(x))||!grade.slice(3).every((x,i)=>Number.isInteger(x)&&x>=(i===3?-100:0)&&x<=100)||
    !/^[a-f0-9]{64}$/i.test(measurement?.digest)||!Number.isInteger(measurement?.count)||measurement.count<1||
    !selected.every(v=>v&&['rule','dossier'].includes(v.mode)&&v.proof?.decision!=='veto'))return null
  const tentative=selected.flatMap((v,i)=>v.proof?.decision==='confirm'?[i]:[])
  if(!same(plan.tentative??[],tentative)||!same(plan.config,{...r.plan.config,grade}))return null
  return {config:plan.config,tentative,measurement:measurement.digest}
}
export async function inspect(ids,api){
  let runtime,plan
  const selected=[]
  const wrapped={...api,plan:(a,b)=>{
    const out=api.plan(a,b)
    plan=structuredClone({selections:out.selections,config:out.config,tentative:out.tentative})
    return out
  },offer:(x,i)=>{const v=api.offer(x,i);selected[i]=structuredClone(v);return v}}
  const load=async k=>runtime=await loadOne('production/forge/'+k+'/index.mjs')
  const r=await inspectOnce(ids,wrapped,load)
  const e=r.E={status:'pending',issues:[],credit:'pending_external'}
  try{
    const combo=layered(r,selected,plan)
    const c=combo?.config??r.D?.config
    if(!r.D.bound&&!combo||!c)e.issues.push(issue('common','no_bound_origin'))
    else if(!engines.includes(c.engine))e.issues.push(issue('common','unregistered_engine'))
    else if(combo){
      requireClock(api)
      e.layered=combo
      const m=await load(c.engine),f=m.api?.createScene
      must(f,'factory unavailable')
      r.runtime=m.hash
      const x=e.sidecar={issues:[],A:'not_run',B:'not_run',D:{}}
      if(kinds.includes(c.engine)){
        x.D=assess(api,f,c)
        if(c.engine==='story')x.D.choice=fixedChoice(api,f,c,true)
      }else if(!boards.includes(c.engine))runProbe(x,api,f,c)
      e.issues.push(...x.issues,...(x.D.issues??[]))
      evaluate(x,api,f,c,e)
    }
    else if(!runtime?.api?.createScene)e.issues.push(issue('common','factory_unavailable'))
    else evaluate(r,api,runtime.api.createScene,c,e)
  }catch(err){e.issues.push(issue('common',clean(err)))}
  return r
}
