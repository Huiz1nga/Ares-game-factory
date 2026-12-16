// Public scene only. A recording is an array of [key mask, number of ticks].
// left=1 right=2 up=4 down=8 action=16. No snapshots are used to initialise a run.
import {createScene} from '../../../production/forge/survive/index.mjs'
const keys=Array.from({length:32},(_,m)=>Object.freeze({
  left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)
}))
const H=120
export const limits={hz:60,horizon:H,graceAfterGain:30,minDelay:24,maxDelay:48,short:6,
  turns:[18,21,24,27,30,33,36,39],jitter:[-3,0,3],gaps:[3,6,9]}
const start=(config,runs)=>{
  if(config.engine!=='survive'||config.tempo||!Array.isArray(runs))throw Error('需要标准时钟的俯视生存录像')
  const scene=createScene(config)
  let length=0
  for(const run of runs){
    if(!Array.isArray(run)||run.length!==2)throw Error('无效的录像段')
    const [mask,n]=run
    if(!Number.isInteger(mask)||!keys[mask]||!Number.isInteger(n)||n<1||(length+=n)>3600)
      throw Error('无效的键位或时长')
    for(let i=0;i<n;i++)scene.step(1/60,keys[mask])
  }
  return scene
}
export const replay=(config,runs)=>start(config,runs).snapshot()
export function summary(s){
  const round=v=>+v.toFixed(3)
  return {status:s.status,hp:s.hp,shield:s.shield,score:s.score,wind:s.wind,gold:s.gold,
    x:round(s.x),y:round(s.y),inv:round(s.inv),cooldown:round(s.cooldown),hits:s.hits,dashes:s.dashes}
}
export function plan({first,second,turn,gap},delay=0){
  if(!Number.isInteger(delay)||delay<0||delay>H||
    !Number.isInteger(turn)||turn<3||turn>=H||
    (gap!==null&&(!Number.isInteger(gap)||gap<0||gap+3>turn)))throw Error('按键时序无效')
  const steps=gap===null?[[first,turn]]:[[first,gap],[first|16,3],[first,turn-gap-3]]
  return [[0,delay],...steps,[second,H-turn]].filter(([,n])=>n)
}
// No state restoration, even between adjacent delays. Wait d ticks, then run the
// same input for two seconds. Count a genuine win as well as surviving the window.
export function attempt(config,prefix,route,delay=0){
  const scene=start(config,prefix)
  const cut=scene.snapshot()
  if(cut.status!=='playing')throw Error('接手点已结算')
  let i=0,gain=null,s=cut
  const input=route?plan(route,delay):[[0,H]]
  outer:for(const [mask,n] of input)for(let j=0;j<n;j++){
    scene.step(1/60,keys[mask]);i++
    s=scene.snapshot()
    if(gain===null&&s.score>cut.score)gain=i
    if(s.status!=='playing')break outer
  }
  const success=gain!==null && gain>delay &&
    (s.status==='won'||(s.status==='playing'&&i-gain>=limits.graceAfterGain))
  return {input,elapsed:i,gain,success,end:summary(s)}
}
export function ranges(indices){
  const out=[]
  for(const i of indices){
    if(out.at(-1)?.[1]===i-1)out.at(-1)[1]=i
    else out.push([i,i])
  }
  return out
}
// Search a small human-readable family (one right-angle turn with a short dash).
// A single fixed first move must work across *every* delay in the leading band.
export function assess(config,prefix){
  const cut=replay(config,prefix)
  const record={prefix,tick:prefix.reduce((t,[,n])=>t+n,0),cut:summary(cut)}
  if(cut.status!=='playing')return {...record,decision:'ended'}
  const idle=attempt(config,prefix,null)
  if(idle.end.status!=='lost'||idle.gain!==null)return {...record,idle,decision:'noCleanContrast'}
  if(idle.elapsed<=limits.short)return {...record,idle,decision:'tooShort'}
  const candidates=[],cache=new Map()
  function ok(spec,d){
    const key=[spec.first,spec.second,spec.turn,spec.gap,d].join('/')
    if(!cache.has(key))cache.set(key,attempt(config,prefix,spec,d).success)
    return cache.get(key)
  }
  const through=Math.min(limits.maxDelay,idle.elapsed-1)
  for(const first of [1,2,4,8])for(const second of first<4?[4,8]:[1,2])for(const turn of limits.turns){
    const route={first,second,turn,gap:6}
    let d=0
    while(d<=through&&limits.jitter.every(j=>limits.gaps.every(gap=>ok({...route,turn:turn+j,gap},d))))d++
    if(d)candidates.push({route,through:d-1})
  }
  candidates.sort((a,b)=>b.through-a.through||Math.abs(a.route.turn-30)-Math.abs(b.route.turn-30))
  const best=candidates[0]||null
  const decision=!best?'unknown':best.through>=limits.minDelay?'candidate':'tight'
  return {...record,idle,decision,best,candidates,trials:cache.size}
}

// Exhaust all short suffixes, not a sampled set. Opposing inputs cancel in move:
// three horizontal values × three vertical values × two action values.
export function exhaustiveEnd(config,prefix,depth=3){
  if(!Number.isInteger(depth)||depth<1||depth>3)throw Error('只允许穷举末尾一到三步')
  if(replay(config,prefix).status!=='playing')throw Error('接手点已结算')
  const masks=[0,1,2,4,5,6,8,9,10].flatMap(m=>[m,m|16])
  let survivors=0,witness=null
  const count=masks.length**depth
  for(let n=0;n<count;n++){
    const scene=start(config,prefix),input=[]
    let v=n
    for(let i=0;i<depth;i++){
      const m=masks[v%masks.length]
      input.push([m,1]);v=Math.floor(v/masks.length)
      scene.step(1/60,keys[m])
    }
    if(scene.snapshot().status!=='lost'){survivors++;witness??=input}
  }
  return {depth,count,survivors,witness}
}
