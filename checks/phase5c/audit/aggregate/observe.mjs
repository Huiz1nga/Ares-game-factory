// Read only fixed fields from the original first attempt. Never choose the best of several probes.
const slots=['play','art','feel']
const tri=x=>typeof x==='boolean'?x:null
const values=['won','lost','playing']
const usable=o=>!!o&&!o.error&&values.includes(o.status)&&Number.isInteger(o.score)
const aligned=o=>usable(o)&&Array.isArray(o.drift)&&o.drift.length===0
const present=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const exact=(s,x)=>usable(s)&&usable(x)&&s.steps===x.steps&&s.frames===x.frames&&s.status===x.status&&s.score===x.score
const modes=['rule','dossier','custom','gap']
const decisions=['pass','confirm','veto']
const verdictNames=['clock','replayAndObjective','idle','necessary','decision','pattern','artTiming','feel']
function tape(s){
  const a=s?.actual
  if(!Array.isArray(a)||!a.length||!a.every(v=>Array.isArray(v)&&v.length===2&&
    Number.isInteger(v[0])&&v[0]>=0&&v[0]<=31&&Number.isSafeInteger(v[1])&&v[1]>0)||
    a.reduce((n,v)=>n+v[1],0)!==s.steps)return null
  return a.some(v=>v[0]!==0)
}
function visuals(o){
  if(!o||o.error)return {geometry:null,reason:'画面对照缺失或帧不足'}
  const passes=x=>Array.isArray(x?.distance)&&x.distance.length===3&&
    x.distance.every(v=>v===null||Number.isFinite(v)&&v>=0&&v<=1)?
    x.distance.filter(v=>v!==null&&v>=.25).length>=2:null
  const pixels=passes(o.pixels),structure=passes(o.structural),stable=tri(o.stable)
  if([pixels,structure,stable].includes(null)||pixels!==o.pixels?.changed||structure!==o.structural?.changed||
    o.geometryEffect!==(stable&&pixels&&structure))return {geometry:null,reason:'画面对照记录不全或不一致'}
  const sparse=x=>x.distance.filter(v=>v!==null).length<2
  if(sparse(o.pixels)||sparse(o.structural))return {stable,pixels:sparse(o.pixels)?null:pixels,
    structure:sparse(o.structural)?null:structure,geometry:null,reason:'可比较帧不足'}
  return {stable,pixels,structure,geometry:o.geometryEffect,reason:!stable?'画面复演不稳定':
    !structure?'结构差异未达判据':!pixels?'强边差异未达判据':'已观察到结构差异'}
}
function motion(r){
  const e=r.E??{},d=r.D??{},root=e.sidecar??r,route=e.route
  // E uses D's first tape for its six supplementary methods and its own tape for new_board.
  const control=e.control,probe=route==='extended'?d.preview:root
  const screen=route==='new_board'?e.screen:route==='D'?root.D?.screen:
    route==='B'||route==='extended'?probe?.screen:undefined
  const first=e.first,consistent=exact(first,screen)
  const input=tape(screen)
  const won=usable(first)?first.score===5&&first.status==='won':null
  const increments=Array.isArray(first?.awards)?first.awards.length===5&&first.awards.every((a,i)=>a?.[2]===i+1):null
  // E ablate() first requires an exact second display trace before returning any controls.
  const errors=[...(r.issues??[]),...(d.issues??[]),...(e.issues??[]),...(probe?.issues??[])]
  const diverged=errors.some(x=>x.code==='wall_replay_diverged')
  const display=diverged?false:route==='new_board'?control&&e.repeat===true?true:null:
    route==='D'?tri(root.D?.repeat):tri(screen?.repeat)
  const failedReset=errors.some(x=>['reset divergence','reset opening drift','reset event divergence',
    'board reset drift','board reset event drift'].includes(x.code))
  const reset=failedReset?false:route==='new_board'?tri(e.repeat):route==='D'?tri(root.D?.resetReplay):
    probe?.action?.replay===true||probe?.A==='mechanical_replay'&&present(probe.motion?.traceHash)?true:null
  const idle=control?.idle,noAction=control?.noAction,noDir=control?.noDirection
  const idleStatus=!aligned(idle)?'待验':idle.status==='won'?'静置获胜':idle.score>0?'静置得分未获胜':'静置未得分未获胜'
  const effect=k=>aligned(control?.[k])?tri(control[k].eventChange):null
  const pattern=effect('pattern'),feelEvents=effect('feel')
  const clock=tri(e.gates?.clock),feel=clock===true&&feelEvents!==null?tri(e.gates?.feel):null
  const world=visuals(e.art?.screenWorld),fixed=visuals(e.art?.lockedWorld),look=visuals(e.art?.lookOnly)
  const genuine=consistent&&aligned(screen)&&input===true&&won===true&&increments===true
  const repeated=consistent&&display===true&&reset===true&&first?.repeat===true
  const gates=verdictNames.every(k=>e.gates?.[k]===true)&&e.controlSupported===true
  const all=genuine&&repeated&&aligned(idle)&&idle.status!=='won'&&e.status==='observed'&&
    e.triggered===true&&gates&&pattern===true&&feel===true&&world.geometry===true
  const timed=Number.isInteger(first?.steps)&&Number.isInteger(first?.frames)?
    first.steps>3600||first.frames>3600:null
  const play=clock===true&&pattern!==null?pattern&&e.gates?.pattern===true:null
  return {won,increments,input,display,reset,consistent,firstKnown:usable(first),idleStatus,
    noAction:aligned(noAction)?noAction.score<5:null,noDirection:aligned(noDir)?noDir.score<5:null,
    feelEvents,feel,play,pattern,world,fixed,look,clock,all,genuine,repeated,timed,
    artTiming:tri(e.gates?.artTiming),necessary:tri(e.gates?.necessary),trigger:tri(e.triggered),
    playReason:play===null?'玩法对照待验':play?'已观察到玩法差异':'改路线后结局及得分事件相同',
    feelReason:feel===null?'操控对照待验':feel?'已观察到操控差异':'手感响应未达判据'}
}
export function observe(r,affected){
  const p=r.plan,d=r.D??{},e=r.E??{},issues=r.issues
  const orderIssue=issues.some(x=>['request_mutated','order_or_identity','option_drift'].includes(x.code))
  const bad=i=>issues.some(x=>x.slot===i&&['row_identity','catalog_unavailable'].includes(x.code))
  const blocked=p?.status==='blocked',ready=p?.status==='ready'
  const m=motion(r)
  const roles=slots.map((slot,i)=>{
    const c=p?.claims?.[i],x=d.roles?.[i]
    const coherent=c?.role===slot&&x?.slot===i&&x.mode===c.mode&&modes.includes(x.mode)
    const absent=issues.some(v=>v.slot===i&&v.code==='no_offer')
    const omitted=issues.some(v=>v.slot===i&&v.code==='available_but_omitted')
    const identity=affected[i]||orderIssue||bad(i)
    const mode=coherent?x.mode:absent?'gap':'pending'
    const missing=absent||omitted||mode==='gap'?true:mode==='pending'?null:false
    const trusted=coherent&&!identity&&present(x.offer)&&['dossier','rule'].includes(mode)&&
      !issues.some(v=>v.slot===i&&['not_default_offer','manual_or_unknown','missing_basis'].includes(v.code))
    const decision=trusted&&decisions.includes(x.decision)?x.decision:'pending'
    const reason=identity?'原身份或顺序不符':omitted?'已有选项未采用':missing===true?'原位缺选项':
      mode==='custom'?'自选或替代':!trusted?'缺少可核对的原位记录':decision==='veto'?'明确否决':
      decision==='confirm'?'需要确认':decision==='pending'?'无明确置信结论':'声明通过'
    return {mode,decision,reason,missing,trusted,identity}
  })
  const count=roles.filter(x=>x.missing===true).length
  const missing=roles.some(x=>x.missing===null)?null:count
  const binding=!!(d.bound===true&&d.config||e.layered?.config)
  const bound=ready&&binding&&roles.every(v=>v.trusted&&v.decision!=='veto')&&
    !issues.some(x=>x.stage==='plan'&&x.code!=='config_not_bound')
  const sources=bound?roles.every(v=>v.mode==='dossier')?'dossier':
    roles.every(v=>v.mode==='rule')?'rule':'mixed':'pending'
  const confidence=roles.some(v=>v.decision==='veto')?'veto':roles.some(v=>v.decision==='confirm')?'confirm':
    roles.every(v=>v.decision==='pass')?'pass':'pending'
  const exception=issues.some(v=>v.stage==='worker')
  const interrupted=issues.some(v=>['orphan_claim','interrupted_without_retry'].includes(v.code))
  const why=roles.some(v=>v.identity)?'原身份或顺序不符':exception?'进程异常或超时':interrupted?'中断':
    count?'至少一项原位缺失':blocked?'其余阻断':!ready?'没有可核对的方案状态':!bound?'方案未绑定原三项':
    confidence==='confirm'?'仍需确认':confidence!=='pass'?'缺明确置信结论':!m.firstKnown?'首次操作记录待验':
    !m.won?'首次未赢得五分':!m.genuine?'输入或得分序列未证':!m.repeated?'复演或场景重置未证':
    !m.all?'其他控制或画面对照未证':'组合观察成立'
  return {ready,blocked,bound,roles,count,missing,sources,confidence,exception,interrupted,why,m}
}
