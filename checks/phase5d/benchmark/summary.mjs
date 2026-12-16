// Only finite global categories and pre-listed engine names leave the custodian.
import {join} from 'node:path'
import {root,ref,read,moduleAt,must,sha} from './paths.mjs'
import {reason,configuration} from './screen.mjs'
const baseline=join(root,'.local/weave/frozen-h'),refObserver=ref+'aggregate/observe.mjs'
export const observationSHA='d97bce41bb0951f57a498968cf763c29b136341e7653dbd2f0ec96e1e46456d1'
must(sha(read(join(baseline,refObserver)))===observationSHA,'public observer changed')
const {observe}=await moduleAt(baseline,refObserver)
const faults=['worker_timeout','worker_limit','worker_exit','worker_spawn','worker_format','worker_pipe',
  'memory_error','motion_interrupted','paint_interrupted','render_config','render_timeout','renderer_exit',
  'render_output','render_cleanup_or_setup','bad_schedule','output_limit','draw_exception','state_mutation','other']
const art=['geometry','structure_below','edges_below','unstable','no_bound_plan','no_runtime','lost_no_tape','unfinished_no_tape',
  'won_no_tape','no_motion_tape','no_render_record','unregistered','short_tape','ended_before_frame',...faults]
const known=(x,list)=>list.includes(x)?x:'other'
const blank=names=>Object.fromEntries(names.map(k=>[k,0]))
const strengths=['gap','custom','veto','pending','confirm','other_rule','strong','measured','dossier']
const keys=['ready','bound','confident','win','progressiveFive','displayReplay','reset','replayed','playChange','feelChange','displayGeometry','effects','hJoint','hCappedPass','strict','strictDossier','strictStrong']
export function classify(r,affected,engines){
  const x=observe(r,affected),m=x.m
  const k=configuration(r)?.engine
  const engine=engines.includes(k)?k:'未绑定或未知'
  const interrupted=r.I?.actionError==='motion_interrupted'||r.E?.art?.screenWorld?.error==='paint_interrupted'
  const failure=known(r.I?.actionError??(interrupted?'paint_interrupted':r.I?.unregistered?'unregistered':reason(r)),art)
  const unknown=r.I?.unregistered===true
  const runtimeFault=[...r.issues,...(r.D?.issues??[]),...(r.E?.issues??[])].some(x=>x.stage==='runtime'||x.stage==='shell')
  const fault=faults.includes(failure)||runtimeFault||!!r.I?.interfaceError
  const selections=x.roles.map((v,i)=>{
    if(v.identity)return 'pending'
    if(v.missing===true)return 'gap'
    if(v.mode==='custom')return 'custom'
    if(!v.trusted)return 'pending'
    const label=r.I?.selected?.[i]
    if(!strengths.includes(label))return 'pending'
    if(v.decision==='pass')return (v.mode==='dossier'?label==='dossier':['strong','measured','other_rule'].includes(label))?label:'pending'
    return label===v.decision?label:'pending'
  })
  const weakest=strengths.find(k=>selections.includes(k))
  const confident=x.bound&&x.confidence==='pass'
  const registered=x.bound&&!unknown
  const hJoint=registered&&m.all
  const hCappedPass=hJoint&&confident&&m.timed===false
  // Additional comparison, never used to rewrite H or promote any unsupported mechanism.
  const strict=hCappedPass&&m.fixed.geometry===true&&m.idleStatus==='静置未得分未获胜'&&m.necessary===true
  const interpretable=registered&&!fault&&m.clock===true&&m.firstKnown&&m.world.geometry!==null&&
    m.fixed.geometry!==null&&m.idleStatus!=='待验'&&m.display!==null&&m.reset!==null
  return {engine,interrupted,selections,weakest,strictStrong:strict&&selections.every(k=>['strong','measured','dossier'].includes(k)),confidence:x.bound?x.confidence:'not_bound',source:x.sources,roles:x.roles,unknown,
    ready:x.ready,bound:x.bound,confident,win:m.won===true,progressiveFive:m.increments===true,
    displayReplay:m.display===true,reset:m.reset===true,replayed:m.repeated,
    playChange:m.play===true,feelChange:m.feel===true,strictDossier:strict&&x.sources==='dossier',
    zeroInput:m.idleStatus==='静置未得分未获胜',displayGeometry:m.world.geometry===true,
    effects:registered&&m.play===true&&m.feel===true&&m.world.geometry===true,
    hJoint,hCappedPass,strict,interpretable,blocked:x.blocked,missing:x.count>0,fault,failure,low:r.I?.lowMemory===true,
    interfaceReplay:r.I?.interfaceReplay===true,manual:affected.some(Boolean),observedClock:m.clock===true,over:m.timed===true}
}
function metrics(){return {n:0,...blank(keys),error:0,unknown:0}}
function side(names){
  return {...metrics(),engines:Object.fromEntries([...names,'未绑定或未知'].map(k=>[k,metrics()])),
    evidence:Object.fromEntries(['dossier','mixed','rule','pending'].map(k=>[k,metrics()])),
    confidence:Object.fromEntries(['pass','confirm','pending','not_bound'].map(k=>[k,metrics()])),
    weakest:Object.fromEntries(strengths.map(k=>[k,metrics()])),
    role:Object.fromEntries(['玩法','画面','操控'].map(k=>[k,{strength:blank(strengths),...blank(['rule','dossier','custom','gap','pending']),
      proof:blank(['pass','confirm','veto','pending'])}])),
    display:blank(art),diagnostic:blank(['blocked','missing','zeroInput','interpretable','low','interfaceReplay','manual','observedClock','over','interrupted'])}
}
function record(m,v){
  m.n++
  for(const k of keys)m[k]+=Number(!!v[k])
  m.error+=Number(v.fault);m.unknown+=Number(v.unknown)
}
function add(s,v){
  for(const m of [s,s.engines[v.engine],s.evidence[v.source],s.confidence[v.confidence],s.weakest[v.weakest]])record(m,v)
  for(const k of Object.keys(s.diagnostic))s.diagnostic[k]+=Number(v[k])
  s.display[v.failure]++
  for(const [i,m] of Object.values(s.role).entries()){m.strength[v.selections[i]]++;m[v.roles[i].mode]++;m.proof[v.roles[i].decision]++}
}
const four=()=>({both:0,gained:0,lost:0,neither:0})
const pair=(m,a,b)=>m[a?(b?'both':'lost'):(b?'gained':'neither')]++
export function summarize(pairs,engines,expected=1000){
  must(pairs.length===expected&&new Set(pairs.map(v=>v.token)).size===expected,'pair denominator')
  const H=side(engines),next=side(engines),paired=Object.fromEntries(keys.map(k=>[k,four()]))
  const comparable=four(),unresolved=four()
  for(const {before,after} of pairs){
    add(H,before);add(next,after)
    for(const k of keys)pair(paired[k],before[k],after[k])
    pair(before.interpretable&&after.interpretable?comparable:unresolved,before.strict,after.strict)
  }
  for(const k of keys){
    const x=paired[k]
    must(x.both+x.lost===H[k]&&x.both+x.gained===next[k]&&Object.values(x).reduce((a,b)=>a+b,0)===expected,'paired totals')
  }
  return {scope:'independent machine observations',pairs:expected,positions:expected*3,H,next,paired,
    strictBothMeasured:comparable,strictNotBothMeasured:unresolved,sourceCredit:null,humanEvidence:false}
}
