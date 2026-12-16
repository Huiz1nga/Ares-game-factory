// Invoke the actual studio compiler and production runtime, never the user's browser.
import {byId,plan,offer,validatePicks,compact,readRecipe,question,describe} from '../../studio/forge/all.mjs'
import {responseFor,artFor} from '../../fusion/weave/evidence.mjs'
import {decorate} from '../../studio/forge/finish.mjs'
import {wrapGoal} from '../../production/goals/index.mjs'
import {hash,ranked} from './shared.mjs'

const memo=new Map()
const quantize=n=>Number.isFinite(n)?Math.round(n*1e5)/1e5:null
// Hash paths with coordinates only. Colors, render palette and text are excluded.
function shape(scene) {
  const path=[]
  const ctx=new Proxy({globalAlpha:1,canvas:{width:960,height:540}},{
    get(obj,key){
      if(key in obj)return obj[key]
      if(key==='createLinearGradient'||key==='createRadialGradient')return ()=>({addColorStop(){}})
      if(key==='measureText')return text=>({width:text.length*10})
      if(typeof key!=='string')return
      return (...args)=>{if(/^(arc|moveTo|lineTo|rect|fillRect|strokeRect|ellipse|roundRect|bezierCurveTo|quadraticCurveTo)$/.test(key))path.push([key,...args.map(quantize)])}
    }
  })
  scene.draw(ctx)
  return {calls:path.length,geometry:hash(path)}
}
async function execute(c) {
  const key=hash(c)
  if(memo.has(key))return memo.get(key)
  const {createScene}=await import('../../production/forge/'+c.engine+'/index.mjs')
  const scene=decorate(wrapGoal(createScene))(c)
  const first=scene.snapshot()
  const draws=c.engine==='jump'&&!c.look?shape(scene):null
  const frames=[]
  for(let n=0;n<120;n++){
    scene.step(1/60,{left:n>=40&&n<60,right:n<19,up:n===62,down:n===81,action:n===4||n===35||n===98})
    if([0,3,7,13,18,22,30,59,89,119].includes(n))frames.push(scene.snapshot())
  }
  const out={initial:first.status,hint:first.hint,changed:hash(first)!==hash(frames.at(-1)),state:hash(frames),draws,
    ...(c.engine==='jump'?{vx4:quantize(frames[1].vx),vx23:quantize(frames[5].vx)}:{})}
  memo.set(key,out)
  return out
}
const options={seed:42,target:5,difficulty:'normal'}
function effect(p,i){
  const v=p.selections[i]
  return !v?describe(null,i):i===1?artFor(v):i===2&&p.config?responseFor(p.config):describe(v,i)
}
function controls(id,slot,engine='jump'){
  const ids=[null,null,null]
  ids[slot]=id
  for(let i=0;i<3;i++){
    if(i===slot)continue
    const valid=[...byId.values()].filter(p=>{
      const v=p.available[i][0]
      return !ids.includes(p.id)&&(v?.mode==='dossier'||i===0&&engine==='story')&&v?.proof.decision==='pass'&&(i!==0||v.engine===engine)
    })
    ids[i]=ranked(valid,'control',i)[0].id
  }
  return ids
}
async function press(ids,slot,value){
  const picks=[null,null,null],key='?'+value
  picks[slot]=key
  try{
    const valid=validatePicks(ids,picks)
    const p=plan(ids,{...options,picks}), s=p.selections[slot]
    const round=readRecipe(compact(p))
    const runtime=await execute(p.config)
    return {valid,ready:p.status==='ready',custom:p.coverage==='custom'&&s?.mode==='custom'&&s?.rule==='author-answer',
      sameIDs:hash(p.ids)===hash(ids),replay:round.selections[slot]?.key===key&&hash(round.config)===hash(p.config),
      config:p.config,effect:effect(p,slot),boundary:p.boundary,expanded:p.gaps[slot],runtime}
  }catch(e){return {error:e.message}}
}
export async function trial(row,slot){
  const ids=controls(row.id,slot),base=plan(ids,options)
  const menu=question(row,slot)
  const qindex=base.status==='ready'?(base.tentative.find(i=>question(byId.get(ids[i]),i))??
    base.selections.findIndex((v,i)=>v.mode==='rule'&&v.confidence==='partial'&&question(byId.get(ids[i]),i))):base.missing[0]
  const v=offer(row,slot)
  const before={status:base.status,tentative:base.tentative,missing:base.missing,visible:qindex===slot&&!!menu,
    disclosure:!menu?'none':base.status==='ready'?'collapsed':'open',
    key:v?.key||null,issue:v?.proof?.issue||null,reason:v?.reason||null,limit:v?.limit||null,
    effect:effect(base,slot),boundary:base.boundary||base.summary,expanded:base.gaps[slot]||base.gaps[0]||null,config:base.config}
  const branches=[]
  const other=slot===2?controls(row.id,slot,'story'):null
  for(const c of menu?.choices||[]){
    const result=await press(ids,slot,c.value)
    const aux=other?await press(other,slot,c.value):null
    branches.push({...c,...result,unchanged:result.config&&hash(result.config)===hash(base.config),...(aux?{story:aux}:{})})
  }
  return {ids,other,before,menu,branches}
}
