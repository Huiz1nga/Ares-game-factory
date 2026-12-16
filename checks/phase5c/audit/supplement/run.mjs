// No question reader, no catalogue, no production controller or receipt. Display frames are distinct from game ticks.
import {driver} from './drivers.mjs'
import {witness,kinds} from './witness.mjs'
import {must,same,digest,issue,clean,loadOne} from '../bridge/plan.mjs'
import {mounted,clockTrace,verifyReplay,unpack} from '../bridge/clock.mjs'
import {contrastConfig} from '../actions/probe.mjs'
import {tapProbe} from '../actions/drivers.mjs'
export const limit=7200
export async function shell(){
  const modules=await Promise.all(['finish','runtime'].map(n=>loadOne('studio/forge/'+n+'.mjs')))
  const [f,r]=modules
  return {...r.api,decorate:f.api?.decorate,files:modules.map(({rel,hash,error})=>({rel,hash,error}))}
}
export function requireClock(api){
  for(const k of ['mountPlayer','decorate','advanceClock','clockRate','tempoRate'])must(typeof api[k]==='function','missing '+k)
}
const numeric={
  story:s=>[s.phase,s.selected,s.history.length,s.revisions,s.clues,...['oil','rope','fox','owl'].map(k=>s.committed[k])],
  pulse:s=>[s.holding,s.hits,s.misses,s.combo],
  idle:s=>[s.selected,s.coins,s.quarry,s.furnace,s.ore,s.crystals,s.consumed,s.sold,s.capacity,s.bursts,s.builtCost],
  stealth:s=>[s.x,s.y,s.steps,s.pads.filter(p=>p.marked).length,s.lives,s.rest],
  quest:s=>[s.phase,s.selected,s.cursor,s.x,s.height,s.fruits,s.stars,s.stamina],
  sport:s=>[s.phase,s.player,s.aim,s.power,s.ball.x,s.ball.y,s.ball.z,s.shots,s.hp]
}
function observe(s,k){return [s.status,s.score,...numeric[k](s)].map(x=>typeof x==='number'?Math.round(x*1e5)/1e5:x??null)}
const tally=(a,b)=>a.reduce((sum,x,i)=>sum+Number(i<b.length&&x!==b[i]),0)
function compare(a,b){
  const first=a.trace.findIndex((x,i)=>i<b.trace.length&&x!==b.trace[i])
  return {frames:b.raw.wall.length,steps:b.raw.actual.length,score:b.raw.score,status:b.raw.status,
    awards:b.raw.awards,drift:b.raw.drift,tickChanges:tally(a.raw.ticks,b.raw.ticks),
    common:Math.min(a.trace.length,b.trace.length),changed:tally(a.trace,b.trace),
    first:first<0?null:{tick:first+1,base:JSON.parse(a.trace[first]),other:JSON.parse(b.trace[first])}}
}
function pad(tape,n){return tape.concat(Array(Math.max(0,n-tape.length)).fill(0))}
function shift(tape,offset,n){
  return Array.from({length:n},(_,i)=>tape[i-offset]??0)
}
function play(api,f,c,input,cap,sampled=false,progress){
  if(typeof input==='function'&&progress){
    const controller=input
    input=(s,frame)=>{
      progress.frame=frame+1
      progress.last=observe(s,c.engine)
      return controller(s)
    }
  }
  let scene
  const trace=[]
  const raw=mounted(api,config=>{
    scene=f(config)
    return {...scene,step(dt,values){
      scene.step(dt,values)
      trace.push(JSON.stringify(observe(scene.snapshot(),c.engine)))
    }}
  },c,input,{cap,sampled})
  must(trace.length===raw.actual.length&&raw.rateLog.length===raw.wall.length,'clock audit trail missing')
  must(c.engine!=='pulse'||raw.rateLog.every(v=>v===1)&&raw.ticks.every(v=>v===1),'bpm drift')
  return {raw,trace,end:scene.snapshot()}
}

// Reconstruct each causal event from both sides of a simulation step. Validate the same object after reset.
function replay(c,create,r,out){
  const g=create(c),opening=digest(g.snapshot())
  for(let run=0;run<2;run++){
    if(run)g.reset()
    let a=g.snapshot()
    must(digest(a)===opening,'reset opening drift')
    const w=witness(c.engine,a)
    if(!run)out.events=w.records,out.counts=w.counts
    for(const m of r.actual){
      out.tick=(out.tick??0)+1
      g.step(1/60,unpack(m))
      const b=g.snapshot()
      w.step(a,b,m)
      a=b
    }
    must(digest(a)===r.final,'simulation replay drift')
    must(!run||same(out.events,w.records),'reset event divergence')
    delete out.tick
  }
  out.resetReplay=true
}
function phrase(playAgain,c,base,alternate){
  const tape=base.raw.wall
  const n=base.end.next?.start??tape.findIndex(m=>m)+1
  const span=Math.max(260,n+111)
  const window=[]
  for(const offset of [-12,-8,-7,-6,0,7,8,12]){
    const line=shift(tape,offset,span)
    const result=config=>{
      const {end,raw}=playAgain(config,line)
      must(!raw.drift.length,'pulse clock drift')
      return [end.hits,end.misses,end.combo,raw.score]
    }
    window.push({offset,base:result(c),alternate:result(alternate)})
  }
  const fixed=Object.fromEntries(['steady','strike','quick','think','watch','relaxed'].map(tempo=>{
    const {raw}=playAgain({...c,tempo},pad(tape,span).slice(0,span))
    return [tempo,{unit:raw.rateLog.every(x=>x===1),drift:raw.drift.length,steps:raw.actual.length}]
  }))
  const late=playAgain(c,shift(tape,12,tape.length+12))
  const out={span,window,fixed,late:compare(base,late),distinguishes:window.some(x=>!same(x.base,x.alternate))}
  if(c.pattern==='switch')out.wrongLane=compare(base,playAgain(c,tape.map(m=>m===1?2:m===2?1:m)))
  if(c.pattern==='sweep')out.earlyRelease=compare(base,playAgain(c,tape.map((m,i)=>m&&tape[i-1]?0:m)))
  return out
}
function reversal(playAgain,c,other){
  return [c,other].map(config=>{
    const line=pad([16,2],32)
    const {raw,end:s}=playAgain(config,line)
    const expected=s.confirmWindow>0?'choice':'reply'
    const valid=!raw.drift.length&&s.phase===expected&&s.selected===1&&!s.confirming&&!s.score&&s.history.length===0&&
      (expected==='reply'||s.cancelled)
    return {feel:config.feel,window:s.confirmWindow,actual:raw.actual.slice(0,5),phase:s.phase,cancelled:s.cancelled,
      score:s.score,history:s.history.length,valid}
  })
}
function queueEffect(playAgain,c,other){
  // Same display buttons, including a press made during station travel. Count the actual charge or debit.
  const line=pad(c.pattern==='pulse'?[16,0,0,16,0,0,18]:[18],65)
  const pairs=[c,other].map(config=>{
    const {raw,trace}=playAgain(config,line)
    const index=trace.map(t=>JSON.parse(t)).findIndex(v=>v[4]===1||v[3]<5||v[11]===1)
    return {feel:config.feel,at:index+1,frame:index<0?0:raw.ticks.reduce((a,n,i)=>{
      if(!a.frame&&a.count+n>index)a.frame=i+1
      a.count+=n;return a
    },{count:0,frame:0}).frame,observed:index<0?null:JSON.parse(trace[index]),drift:raw.drift}
  })
  return {line,pairs,changed:pairs.every(x=>x.at>0&&!x.drift.length)&&pairs[0].at!==pairs[1].at}
}
export function assess(api,f,c){
  const out={protocol:'11d-draft',status:'pending',issues:[],credit:'pending_external_receipts'}
  const note=(s,e)=>out.issues.push(issue(s,e))
  if(!kinds.includes(c.engine)){note('scope','no_supplement_driver');return out}
  let stage='shell',base
  const again=(config,tape)=>play(api,f,config,tape,tape.length)
  try{
    requireClock(api)
    must(c.target===5&&c.seed===42&&c.difficulty==='normal','out of scope')
    stage='first'
    out.progress={}
    base=play(api,f,c,driver(c),limit,true,out.progress)
    delete out.progress
    const r=base.raw,line=r.wall
    out.screen=clockTrace(r)
    if(c.engine==='pulse')out.chart={bpm:base.end.bpm,period:base.end.period,phrase:base.end.phrase,
      early:base.end.earlyTicks,late:base.end.lateTicks,hits:base.end.hits,misses:base.end.misses}
    out.withinOriginalCap=line.length<=3600&&r.actual.length<=3600
    if(r.drift.length)note('clock','independent_tick_mismatch')
    stage='replay'
    out.repeat=verifyReplay(api,f,c,r)
    if(!out.repeat)note('clock','wall_replay_diverged')
    try{replay(c,api.decorate(f),r,out)}catch(e){note('event',clean(e))}
    if(r.status!=='won'||r.score!==5)note('first',r.status==='lost'?'lost':'wall_cap_or_unfinished')
    out.status=out.issues.length?'inconclusive':'observed'
    stage='controls'
    const feel=contrastConfig(c,'feel'),pattern=contrastConfig(c,'pattern'),world=contrastConfig(c,'world')
    const {tempo,...steady}=c
    const noDir=line.map(m=>m&16),noAction=line.map(m=>m&15)
    const cases={empty:[c,Array(line.length).fill(0)],noAction:[c,noAction],noDirection:[c,noDir],
      pattern:[pattern,line],feel:[feel,line],world:[world,line],noTempo:[steady,line]}
    out.controls={}
    for(const [k,[config,tape]] of Object.entries(cases)){
      try{
        const v=compare(base,again(config,tape))
        out.controls[k]=v
        if(v.drift.length)note(k,'clock_mismatch')
      }catch(e){note(k,clean(e))}
    }
    const v=out.controls
    const key=c.engine==='pulse'&&c.pattern==='switch'?'noDirection':'noAction'
    if(v.empty?.score||v[key]?.score)note('control','points_without_required_input')
    if(v.world&&(v.world.changed||v.world.steps!==r.actual.length||v.world.tickChanges))note('world','logic_changed')
    if(!v.pattern?.changed)note('pattern','unobserved')
    if(c.engine==='pulse'){
      stage='bpm'
      out.phrase=phrase(again,c,base,feel)
      if(!out.phrase.distinguishes)note('feel','window_effect_unobserved')
      if(out.phrase.late.score>=5||out.phrase.wrongLane?.score>=5||out.phrase.earlyRelease?.score>=5)
        note('bpm','incorrect_timing_or_lane_won')
    }else{
      if(c.engine==='idle')out.queue=queueEffect(again,c,feel)
      if(!v.feel?.changed&&!out.queue?.changed)note('feel','unobserved')
      if(c.engine==='story'){
        stage='reversal'
        out.reversal=reversal(again,c,feel)
        if(out.reversal.some(x=>!x.valid))note('reversal','queue_mismatch')
      }
    }
    out.tempo=c.engine==='pulse'?'fixed_bpm':!tempo||tempo==='steady'?'default':
      v.noTempo?.tickChanges?'schedule_changed':'no_observed_schedule_effect'
    if(out.tempo==='no_observed_schedule_effect')note('tempo','unobserved')
    stage='art_input'
    const tape=again(c,tapProbe.slice(0,60)).raw
    out.artInput={ticks:tape.ticks,actual:tape.actual}
  }catch(e){note(stage,clean(e))}
  return out
}
