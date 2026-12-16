import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {isDeepStrictEqual} from 'node:util'
import {compact,readRecipe} from '../../../../studio/forge/all.mjs'
import {assemble} from '../../../../studio/forge/export.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../../../studio/forge/runtime.mjs'
import {createProbe,describe} from '../harness/index.mjs'
import {sourceFor,pad,buttons} from './inputs.mjs'

const statusLabels={response:'操作响应',feedback:'实质反馈',point:'首分',win:'通关'}
const digest=x=>createHash('sha256').update(x).digest('hex')
const sec=ms=>Number((ms/1000).toFixed(6))
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const unavailable=reason=>({status:'unknown',reason})
function incomplete(restore,reason){
  return {format:'zaochang/recipe-review/1',restore,run:null,
    levels:Object.fromEntries(Object.entries(statusLabels).map(([k,label])=>[k,{label,...unavailable(reason)}]))}
}

// Never destructure the whole envelope. In particular title, applied, owner
// text, receipts and previously asserted outcomes have no role here.
function resolveRecipe(data){
  if(!isObject(data)||data.version!==1||!Array.isArray(data.ids)||data.ids.length!==3||
     !data.ids.every(x=>typeof x==='string')||new Set(data.ids).size!==3)throw Error()
  const o=data.options
  if(!isObject(o)||Object.keys(o).some(k=>!['seed','difficulty','target','challenge','picks'].includes(k))||
    !Number.isInteger(o.seed)||o.seed<1||o.seed>9999||![3,5,7].includes(o.target)||
    !['normal','easy','hard'].includes(o.difficulty))throw Error()
  const p=readRecipe({version:1,ids:data.ids.slice(),options:structuredClone(o)})
  const recipe=compact(p)
  if(!isDeepStrictEqual(p.config,readRecipe(recipe).config))throw Error()
  return {recipe,config:p.config}
}

async function recover(data){
  const {recipe,config}=resolveRecipe(data)
  const restore={status:'ready',config,scope:'current-recomputation',configSha256:digest(JSON.stringify(config))}
  try{
    // assemble receives the public recipe only and a local-only reader.
    const {html}=await assemble(recipe,url=>{
      if(url.protocol!=='file:')throw Error()
      return readFile(url,'utf8')
    })
    restore.htmlSha256=digest(html)
    restore.fingerprint=!Object.hasOwn(data,'sha256')?'missing':
      typeof data.sha256!=='string'||!/^[a-f0-9]{64}$/i.test(data.sha256)?'invalid':
      data.sha256.toLowerCase()===restore.htmlSha256?'matched':'different'
  }catch{restore.fingerprint='unavailable'}
  return restore
}

// The harness handles commits, scoring, terminal status and the equal-tick
// control. Here each sample goes through the workbench clock exactly once.
// The second clock is a true hands-off run at equal wall time.
function player(config){
  const probe=createProbe(config,{clock:'simulation'}),edges=edgeBuffer()
  const times=[{frame:0,seconds:0}]
  let debt=0,flash=0,s=probe.snapshot(),tick=0,used=false
  function advance(frame,wall,sample,onStep){
    if(s.status!=='playing')return
    const {mask,elapsedMs}=sample
    const rate=clockRate(config,!!mask,flash),score=s.score
    flash=Math.max(0,flash-elapsedMs)
    edges.push(mask)
    debt=advanceClock(debt,elapsedMs*rate/1000,()=>{
      if(s.status!=='playing')return
      const applied=edges.take()
      probe.step(pad(applied))
      used||=!!applied
      s=probe.snapshot()
      times[++tick]={frame,seconds:sec(wall),sampled:buttons(mask)}
      onStep?.(s,tick,used,applied)
    })
    if(s.score>score)flash=124
  }
  function stamp(e){
    if(!e)return null
    const r={...e,...times[e.tick]}
    if(e.latestPress)r.latestPress={...e.latestPress,...times[e.latestPress.tick]}
    return r
  }
  return {probe,advance,stamp,state:()=>s}
}

function observe(config,source){
  const active=player(config),idle=player(config)
  // Synchronise to actual consumed ticks, not an unrelated wall-clock cursor.
  const twin=createProbe(config,{clock:'simulation'})
  const sha=createHash('sha256')
  let elapsed=0,frame=0,response=null
  function compare(s,tick,used,applied){
    if(response||!source.lens)return
    twin.step()
    if(!used)return
    const neutral=twin.snapshot()
    const value=source.lens.metric(s),blank=source.lens.metric(neutral)
    if(value!==blank)response={tick,simSeconds:sec(tick*1000/60),keys:buttons(applied),change:value,idleAtTick:blank}
  }
  while(active.state().status==='playing'&&(source.length===null||frame<source.length)){
    if(frame>=108000)throw Error('no-strategy')
    const sample=source.sample(frame,active.state())
    elapsed+=sample.elapsedMs
    frame++
    sha.update(JSON.stringify([sample.mask,sample.elapsedMs])+'\n')
    active.advance(frame,elapsed,sample,compare)
    idle.advance(frame,elapsed,{...sample,mask:0})
  }
  const a=active.probe.report().active,b=idle.probe.report().idle
  // A real stock/payment change can precede any movement of a lens cursor.
  if(a.firstFeedback&&(!response||response.tick>=a.firstFeedback.tick)){
    const {tick,simSeconds,keys,change}=a.firstFeedback
    response={tick,simSeconds,keys,change,via:'feedback'}
  }else if(response)response.via='lens'
  const stages={response,feedback:a.firstFeedback,point:a.firstPoint,win:a.win}
  const reason=a.loss?'ended-lost':!a.firstInput?'no-consumed-input':
    source.kind==='opening'||source.kind==='lens'?'short-demonstration':'not-observed'
  const levels=Object.fromEntries(Object.entries(stages).map(([key,event])=>[key,{
    label:statusLabels[key],...event?{status:'observed',...active.stamp(event)}:unavailable(reason)
  }]))
  const run={
    source:source.kind,guide:source.guide,controls:describe(config),clock:source.clock,
    frames:frame,remainingSamples:source.length===null?null:source.length-frame,
    elapsedSeconds:sec(elapsed),ticks:a.ticks,simSeconds:a.simSeconds,
    consumedStreamSha256:sha.digest('hex'),firstInput:active.stamp(a.firstInput),
    end:a.end,loss:active.stamp(a.loss),idle:{ticks:b.ticks,end:b.end,
      feedback:idle.stamp(b.firstFeedback),point:idle.stamp(b.firstPoint),win:idle.stamp(b.win),loss:idle.stamp(b.loss)}
  }
  return {run,levels}
}

export async function reviewRecipe(recipe,recording,options={}){
  let restore
  try{restore=await recover(recipe)}
  catch{return incomplete({status:'unrestorable'},'unrestorable')}
  try{
    const source=sourceFor(restore.config,recording,options.mode??'auto')
    return {format:'zaochang/recipe-review/1',restore,...observe(restore.config,source)}
  }catch(e){
    return incomplete(restore,['no-strategy','invalid-recording'].includes(e?.message)?e.message:'simulation-unavailable')
  }
}
