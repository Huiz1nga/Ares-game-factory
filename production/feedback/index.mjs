// Optional receipt diagnostic. No rendering, original brief, solver or stored answers.
import {available,worldName,response,tempos} from '../../fusion/weave/components.mjs'
import {observedEffect} from '../../studio/forge/observed-effects/index.mjs'
import {makeDemo} from '../../studio/forge/lens/index.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../studio/forge/runtime.mjs'
import {decorate} from '../../studio/forge/finish.mjs'
import {withQuestArt} from '../../studio/forge/visual-choice/live/draw.mjs'
import {goalsFor,wrapGoal} from '../goals/index.mjs'
import {confirmedDesign} from './confirmed-design.mjs'
import {manualGame,manualEngines} from '../../fusion/weave/designed.mjs'
import {feedback} from './commit.mjs'

const engines=new Set([...available,...manualEngines])
const keys=['left','right','up','down','action']
const fields=['engine','world','pattern','feel','seed','target','difficulty','challenge','tempo','look','grade','composition','reducedMotion']
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const only=(x,allow)=>object(x)&&Object.keys(x).every(k=>allow.includes(k))
const check=ok=>{if(!ok)throw new TypeError('invalid')}
const seconds=ms=>Number((ms/1000).toFixed(6))
const names=['response','feedback','point','win']
const unknown=reason=>({status:'unknown',reason})
const missing=reason=>Object.fromEntries(names.map(k=>[k,unknown(reason)]))

async function resolve(value){
  check(object(value))
  let c=value
  if('version' in value||'ids' in value||'options' in value){
    // Only production identifiers and explicit options can select a scene.
    const {version,ids,options:o}=value
    check(version===1&&only(o,['seed','target','difficulty','picks','challenge','composition']))
    check(Number.isInteger(o.seed)&&o.target!=null&&o.difficulty!=null)
    const {readRecipe}=await import('../../studio/forge/all.mjs')
    const p=readRecipe({version,ids,options:o})
    c=p.config
    check(c.composition===o.composition&&(!manualGame(c.engine)||confirmedDesign(p)))
  }
  c=structuredClone(c)
  check(only(c,fields)&&engines.has(c.engine)&&['sweep','switch','pulse'].includes(c.pattern))
  check(Object.keys(worldName).includes(c.world)&&Object.keys(response).includes(c.feel))
  check(['normal','easy','hard'].includes(c.difficulty)&&[3,5,7].includes(c.target)&&Number.isInteger(c.seed)&&c.seed>0&&c.seed<=9999)
  const custom=manualGame(c.engine)
  if(custom)check(Object.hasOwn(custom.variants,c.pattern))
  if(c.challenge!==undefined)check(!custom&&c.challenge==='decision'&&goalsFor(c))
  if(c.tempo!==undefined)check(Object.keys(tempos).includes(c.tempo))
  if(c.composition!==undefined)check(c.engine==='quest'&&(
    c.world==='ink'&&c.composition==='waterwheel'||c.world==='neon'&&c.composition==='station'))
  if(c.look!==undefined)check(typeof c.look==='string')
  if(c.grade!==undefined)check(Array.isArray(c.grade)&&c.grade.every(v=>typeof v==='string'||Number.isFinite(v)))
  if(c.reducedMotion!==undefined)check(typeof c.reducedMotion==='boolean')
  return c
}

function mask(input){
  check(only(input,keys)&&Object.values(input).every(v=>typeof v==='boolean'))
  return keys.reduce((n,k,i)=>input[k]?n|(1<<i):n,0)
}
const pad=m=>Object.fromEntries(keys.map((k,i)=>[k,!!(m&(1<<i))]))
function tape(input,demo){
  const result=[]
  function add(m,count,ms){
    check(Number.isInteger(m)&&m>=0&&m<=31&&Number.isSafeInteger(count)&&count>0&&result.length+count<=108000)
    check(Number.isFinite(ms)&&ms>=0&&ms<=Number.MAX_SAFE_INTEGER/108000)
    const frame={m,ms}
    for(let i=0;i<count;i++)result.push(frame)
  }
  if(input===undefined){
    check(Number.isInteger(demo.frames)&&demo.frames>0&&demo.frames<=900)
    for(let i=0;i<demo.frames;i++)add(mask(demo.keys(i)),1,1000/60)
    return result
  }
  const v=Array.isArray(input)?{inputs:input}:input
  check(only(v,['inputs','samples','hz','clock','runs'])&&(v.clock===undefined||v.clock==='player'))
  const kinds=['samples','inputs','runs'].filter(k=>Object.hasOwn(v,k))
  const [kind]=kinds
  check(kinds.length===1&&Array.isArray(v[kind])&&(v.hz===undefined||v.hz===60&&kind!=='samples'))
  if(kind==='runs')check(v.clock==='player'&&v.hz===60)
  for(const item of v[kind]){
    if(kind==='samples'){
      check(only(item,['elapsedMs','keys']))
      add(mask(item.keys),1,item.elapsedMs)
    }else if(kind==='runs'){
      check(Array.isArray(item)&&item.length===2)
      add(item[0],item[1],1000/60)
    }else if(only(item,['frames','keys'])&&Object.hasOwn(item,'frames'))add(mask(item.keys),item.frames,1000/60)
    else add(mask(item),1,1000/60)
  }
  return result
}

function play(create,c,demo,stream){
  const active=create(c),control=create(c),edges=edgeBuffer(),levels={}
  let a=active.snapshot(),b=control.snapshot(),frame=0,tick=0,elapsed=0,debt=0,flash=0,pressed=false
  function note(name,change){
    levels[name]??={status:'observed',frame,tick,seconds:seconds(elapsed),change}
  }
  for(const {m,ms} of stream){
    if(a.status!=='playing')break
    frame++;elapsed+=ms;edges.push(m)
    const score=a.score,rate=clockRate(c,!!m,flash)
    flash=Math.max(0,flash-ms)
    debt=advanceClock(debt,ms*rate/1000,dt=>{
      if(a.status!=='playing')return
      const raw=edges.take(),prev=a,idlePrev=b
      pressed||=!!raw
      active.step(dt,pad(raw))
      if(b.status==='playing')control.step(dt,pad(0))
      a=active.snapshot();b=control.snapshot();tick++
      if(pressed&&!levels.feedback){
        const change=feedback(c,prev,a,idlePrev,b)
        if(change){note('feedback',change);note('response',change)}
      }
      if(pressed&&!levels.response){
        const metric=demo?.metric(a)
        if(metric&&metric!==demo.metric(b))note('response',metric)
        else{
          const effect=observedEffect(c,prev,a)
          if(effect&&effect!==observedEffect(c,idlePrev,b))note('response',effect)
        }
      }
      if(a.score>prev.score)note('point',prev.score+' → '+a.score)
      if(a.status==='won')note('win','场景确认通关')
    })
    if(a.score>score)flash=124
  }
  const reason=a.status==='lost'?'ended-lost':!pressed?'no-consumed-input':'not-observed'
  return {frames:frame,ticks:tick,seconds:seconds(elapsed),status:a.status,score:a.score,target:a.target,
    idleAtTick:{status:b.status,score:b.score},levels:{...missing(reason),...levels}}
}

export async function reviewFeedback(configOrRecipe,inputs){
  const base={version:1,source:inputs===undefined?'demo':'provided'}
  let reason='invalid-recipe-or-config'
  try{
    const c=await resolve(configOrRecipe)
    reason='unavailable'
    const demo=makeDemo(c)
    if(!demo&&inputs===undefined)return {...base,status:'unknown',levels:missing('no-demo')}
    reason=inputs===undefined?'no-demo':'invalid-input'
    const stream=tape(inputs,demo)
    reason='unavailable'
    const {createScene}=await import('../forge/'+c.engine+'/index.mjs')
    const create=decorate(withQuestArt(wrapGoal(createScene)))
    return {...base,engine:c.engine,pattern:c.pattern,
      ...(c.composition?{composition:c.composition,visualCheck:'unknown'}:{}),
      ...play(create,c,demo,stream)}
  }catch{
    return {...base,status:'unknown',levels:missing(reason)}
  }
}
