// Production plans and recorded commands, never copied scene state.
import {lookup,changed,toPath,fromParams} from '../../../studio/highlights/model.mjs'
import {readRecipe,compact} from '../../../studio/forge/all.mjs'
import {chooseFeel,feelChoices} from '../../../studio/forge/feel-meter.mjs'
import {createScene} from '../../../production/forge/survive/index.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {replay,summary,ranges} from '../survive-relay16/measure.mjs'
import assert from 'node:assert/strict'

const kit=batonKit(), hz=60, end=180
const keys=Array.from({length:32},(_,m)=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}))
function runs(gap,up=24,right=90){
  if(gap===null)return [[2,right],[4,up],[1,end-right-up]]
  return [[2,right],[4,gap],[20,3],[4,up-gap-3],[1,end-right-up]].filter(([,n])=>n)
}
function record(config,input){
  // Inactive input is a negative control, never a shareable baton.
  assert.equal(kit.valid(input),input.some(([m])=>m!==0)?end:0)
  assert.equal(input.reduce((sum,[,n])=>sum+n,0),end)
  const scene=createScene(config)
  let s=scene.snapshot(),frame=0,still=0
  const events=[]
  for(const [mask,n] of input)for(let i=0;i<n;i++){
    scene.step(1/hz,keys[mask]);frame++
    const next=scene.snapshot()
    if(next.serial!==s.serial)events.push([frame,next.event])
    if(next.dodges>s.dodges)events.push([frame,'dodge'])
    if(Math.hypot(next.x-s.x,next.y-s.y)<.001)still++
    s=next
  }
  assert.deepEqual(s,replay(config,input))
  return {events,still,...summary(s)}
}
function version(name,recipe,clip){
  const p=readRecipe(recipe), {config}=p
  const path=toPath(recipe,clip)
  assert.deepEqual(fromParams(new URL(path,'http://127.0.0.1:47361').searchParams),{recipe,postId:clip})
  const point=kit.seal(createScene,config,[[2,90]],54)
  assert.ok(point)
  const open=kit.open(createScene,config,point)
  assert.deepEqual(open.s,replay(config,point.runs))
  const label=feelChoices(config).options.find(v=>v.current).label
  return {name,label,recipe,config,path,point,atTurn:summary(open.s),feelOrigin:p.selections[2].mode}
}
function envelope(config){
  const samples=[]
  for(let gap=0;gap<=21;gap++){
    const result=record(config,runs(gap))
    samples.push({gap,hp:result.hp,wind:result.wind,firstHit:result.events.find(e=>e[1]==='hit')?.[0]??null})
  }
  return {gapsKeepingBoth:ranges(samples.filter(o=>o.hp===2&&o.wind===2).map(o=>o.gap)),samples}
}
export function buildFacts(){
  const clip='clip-91', original=lookup.get(clip).recipe
  const c=readRecipe(original).config
  const edit=chooseFeel(c,'snap')
  const picks=[...(original.options.picks??[null,null,null])]
  picks[edit.slot]=edit.key
  const edited=compact(readRecipe({...original,options:{...original.options,picks}}))
  const a=version('平顺',original,clip), b=version('灵敏',edited,clip)
  assert.deepEqual(changed(a.recipe,b.recipe),['手感'])
  assert.deepEqual(b.config,{...a.config,feel:'snap'})
  assert.deepEqual(b.config,edit.preview)
  assert.equal(b.feelOrigin,'custom')
  assert.equal(chooseFeel(c,c.feel),null)
  assert.equal(kit.open(createScene,b.config,a.point),null)
  const back=chooseFeel(b.config,c.feel).key
  const reverted=readRecipe({...edited,options:{...edited.options,picks:[null,null,back]}})
  assert.deepEqual(reverted.config,c)
  const initial=createScene(c).snapshot()
  const geometry=({x,y,hp,shield,score,cores,foes})=>({x,y,hp,shield,score,cores,foes})
  assert.deepEqual(geometry(initial),geometry(createScene(b.config).snapshot()))
  const tapes=[
    ['delayed','转向后稍晚闪避',runs(16)],
    ['recover','只把闪避提前七步',runs(9)],
    ['quickTurn','闪过就向左拐',runs(6,12)],
    ['holdUp','再朝上走 0.2 秒',runs(6,24)],
    ['skip','同路线不闪避',runs(null)],
    ['idle','原地不动',[[0,end]]]
  ]
  const trials=tapes.map(([id,label,input])=>{
    const flow=record(a.config,input), snap=record(b.config,input)
    assert.deepEqual(replay(reverted.config,input),replay(c,input))
    if(id!=='idle')assert.ok(!flow.still&&!snap.still)
    return {id,label,input,flow,snap}
  })
  const sensitivities=[]
  for(let n=86;n<=94;n++){
    const hpPairs=[[16,24],[9,24],[6,12],[6,24]].map(([gap,up])=>[a,b].map(v=>{
      const state=replay(v.config,runs(gap,up,n))
      return [state.hp,state.wind]
    }))
    sensitivities.push({right:n,delayed:hpPairs[0],recover:hpPairs[1],quickTurn:hpPairs[2],holdUp:hpPairs[3]})
  }
  return {
    format:'zaochang/survive-choice/1',clip,hz,observationTick:end,
    question:'想多留一点时间再闪避，还是一闪就能拐回来？',
    original:a,edited:b,manualKey:edit.key,manualReturnKey:back,
    start:{...summary(initial),cores:initial.cores},
    keys:{left:1,right:2,up:4,down:8,action:16},
    trials,delayScan:{flow:envelope(a.config),snap:envelope(b.config)},sensitivities,
    limits:['同一起点指从第零步重开。连续向右 90 步后两版位置已不同。','仅限此配方及动作，3 秒观测不代表通关。','手选只改局内手感，包含起步、移速、拾取圈和闪避参数。未测原作数值或真人偏好。']
  }
}
