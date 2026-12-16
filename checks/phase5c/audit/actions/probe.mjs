import {createHash} from 'node:crypto'
import {contracts,rules,ensure,validate} from './contracts.mjs'
import {change,circuitScore} from './events.mjs'
import {tapProbe} from './drivers.mjs'

const json=JSON.stringify
const same=(a,b)=>json(a)===json(b)
const keys=['left','right','up','down','action']
const maskInput=m=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(m&(1<<i))]))
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const positions={
  drive:s=>[s.offset/s.roadLimit],jump:s=>[s.x/960,s.y/540],fly:s=>[s.x/20,s.y/20],
  traverse:s=>[s.x/20,s.z/20],survive:s=>[s.x/960,s.y/540],
  story:s=>[s.selected,s.history.length,s.revisions],
  tactics:s=>[s.cursor,s.turn],circuit:s=>[s.cursor,s.moves],
  workshop:s=>[s.selected,s.picked,s.produced,s.shipped,s.level],
  duel:s=>[s.lane,+s.airborne,s.dodges],deck:s=>[s.selected,s.plays],
  aim:s=>[s.x/960,s.y/540],collect:s=>[s.cursor,s.turn],
  pulse:s=>[s.lane,s.hits,s.misses]
}
function meaningful(engine,s){
  switch(engine){
    case 'story':return [...Object.values(s.committed),s.clues,s.history.map(t=>t.actor),s.revisions]
    case 'tactics':return [s.hp,s.unit,s.land,s.buds,s.foes.map(f=>f.cell),s.lamps.map(l=>l.cell)]
    case 'circuit':return s.tiles.map(t=>[t.source,t.ports,t.goal])
    case 'workshop':return [s.goods,s.raw,s.picked,s.produced,s.shipped,s.level,s.revenue,s.coins]
    case 'duel':return [s.dodges,s.hp,s.charge,s.attempts]
    case 'deck':return [s.hand.map(t=>t.kind),s.energy,s.generated,s.recovered,s.additions,s.swaps]
    case 'aim':return [s.clicks,s.misses,s.captured.map(t=>[t.x,t.y])]
    case 'collect':return [s.board.map(k=>k==null?-1:s.board.indexOf(k)),s.album.length,s.done,s.hp]
    case 'pulse':return [s.hits,s.misses,s.combo]
    default:return [s.score,s.status]
  }
}

function run(scene,engine,controller,cap,trace=false){
  const read=()=>validate(engine,structuredClone(scene.snapshot()))
  const first=read(),input=[],events=[],states=[],signal=[],feedback=[]
  const h=createHash('sha256'),ctx={}
  let s=first,prev=0
  ensure(s.status==='playing'&&(engine==='circuit'?s.score===circuitScore(s)&&s.score<5:s.score===0),'opening')
  h.update(json(first))
  for(let frame=0;frame<cap&&s.status==='playing';frame++){
    const bits=controller(structuredClone(s),frame)
    ensure(Number.isInteger(bits)&&bits>=0&&bits<=31,'bad input')
    input.push(bits)
    const a=s
    scene.step(rules.dt,maskInput(bits))
    s=read()
    ctx.tick=frame+1;ctx.action=!!(bits&16);ctx.edge=ctx.action&&!(prev&16)
    const actions=change(engine,a,s,ctx)
    if(actions.length||a.score!==s.score){
      events.push(...actions)
      states.push({frame:ctx.tick,actions,score:s.score,observed:meaningful(engine,s)})
    }
    if(s.status==='won')ensure(s.score===5&&a.score!==5,'unearned win')
    if(trace){
      const p=positions[engine](s)
      ensure(p.every(Number.isFinite),'invalid response')
      signal.push(p)
      if(engine==='story')feedback.push(s.selectionPosition)
    }
    h.update('\n'+json(s));prev=bits
  }
  return {input,events,states,signal,feedback,score:s.score,status:s.status,final:meaningful(engine,s),hash:h.digest('hex')}
}

export function shiftPress(masks,offset){
  // Retain the release tail at the end. A delayed last beat must have a chance to be evaluated.
  const out=Array.from({length:Math.min(rules.cap,masks.length+Math.max(0,offset))},(_,i)=>masks[i]&15)
  for(let i=0;i<masks.length;i++)if((masks[i]&16)&&i+offset>=0&&i+offset<out.length)
    out[i+offset]|=16
  return out
}
const outcome=r=>[r.status,r.score,r.final,r.states.map(f=>[f.actions,f.score,f.observed])]
const immutable=c=>Object.freeze({...c})
export function contrastConfig(c,key){
  const options={pattern:rules.playControl,world:rules.artControl,feel:rules.feelControl}
  ensure(Object.hasOwn(options,key)&&Object.hasOwn(options[key],c[key]),'unregistered control')
  return immutable({...c,[key]:options[key][c[key]]})
}
export function response(a,b,continuous){
  let changed=0,sum=0
  const n=Math.min(a.length,b.length)
  for(let i=0;i<n;i++){
    const delta=dist(a[i],b[i])
    if(delta>1e-8)changed++
    sum+=delta*delta
  }
  const rms=n?Math.sqrt(sum/n):0
  return {shared:n,changed,rms,effect:n>=30&&changed>=rules.minControlTicks&&(!continuous||rms>=rules.minContinuousRMS)}
}
export function probe(createScene,settings,controller){
  const c=immutable(settings),engine=c.engine,mode=contracts[engine]?.mode
  ensure(c.target===5&&c.difficulty==='normal'&&c.seed===42&&mode,'unsupported configuration')
  const scene=createScene(c)
  const live=run(scene,engine,controller,rules.cap)
  const masks=live.input
  ensure(masks.some(Boolean)&&live.status==='won'&&live.score===5,'unverified win')
  const replayInput=(_,i)=>masks[i]
  scene.reset()
  const replay=run(scene,engine,replayInput,masks.length)
  ensure(live.hash===replay.hash&&same(live.states,replay.states),'reset divergence')
  function play(config,list,trace=false){
    return run(createScene(config),engine,(_,i)=>list[i],list.length,trace)
  }
  const fresh=play(c,masks)
  ensure(fresh.hash===live.hash,'fresh divergence')
  const idle=play(c,Array(rules.cap).fill(0))
  ensure(idle.status!=='won','idle win')
  const muted=play(c,masks.map(x=>x&15))
  const fixed=play(c,masks.map(x=>x&16))
  const noAction=!same(outcome(live),outcome(muted))
  const noDirections=!same(outcome(live),outcome(fixed))
  const moves=live.events.filter(e=>!['preview','undo','wait'].includes(e))
  ensure(moves.length>=rules.minDiscreteChanges,'no repeated substantive event')
  if(mode==='decision')ensure(noAction&&noDirections,'button or cursor only')
  if(mode==='move')ensure(noAction||noDirections,'passive route')
  if(mode==='mixed')ensure(noDirections&&noAction&&fixed.score<5&&muted.score<5,'single channel')
  if(engine==='aim')ensure(moves.includes('capture'),'no pickup')
  let offBeat=null,timing=null
  if(mode==='timed'){
    const shifts=[-12,-6,-3,-1,0,1,3,6,12]
    const sweep=settings=>shifts.map(t=>play(settings,shiftPress(masks,t)).score)
    const a=sweep(c),b=sweep(contrastConfig(c,'feel'))
    offBeat=a.at(-1)
    timing={shifts,original:a,control:b,changes:a.filter((v,i)=>v!==b[i]).length}
    ensure(noAction&&offBeat<5&&a[0]<5&&a[4]===5,'timing insensitive')
  }
  const game=contrastConfig(c,'pattern'),world=contrastConfig(c,'world'),feel=contrastConfig(c,'feel')
  const vsGame=play(game,masks),vsArt=play(world,masks)
  const playEffect=!same(outcome(live),outcome(vsGame))
  const stableArt=same(live.states,vsArt.states)&&same(outcome(live),outcome(vsArt))
  const p=play(c,tapProbe,true),q=play(feel,tapProbe,true)
  const f=response(p.signal,q.signal,mode==='move'||engine==='aim')
  if(timing){
    f.shared=timing.shifts.length;f.changed=timing.changes;f.effect=timing.changes>=2
  }
  const onlyAnimation=engine==='story'&&!f.effect&&!same(p.feedback,q.feedback)
  return {engine,config:c,controls:{game,world,feel},frameCount:masks.length,inputs:masks,
    events:live.events,steps:live.states.map(t=>[t.frame,t.actions,t.score]),status:live.status,score:live.score,
    replay:true,traceDigest:live.hash,idle:idle.status,noAction,noDirections,offBeat,timing,
    playEffect,stableArt,feel:f,onlyAnimation,signal:p.signal,
    denied:{muted:muted.score,fixed:fixed.score,pattern:vsGame.score},
    artPending:true,sourcePending:true}
}

