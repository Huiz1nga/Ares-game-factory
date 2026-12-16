// 第五季。所有轨迹只读公开快照，向生产场景提交五键输入，不改游戏状态或绘制。
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {byId as original} from '../../forge/extended.mjs'
import {plan,readRecipe} from '../../forge/all.mjs'
import {byId} from '../../../fusion/weave/catalog.mjs'
import {signature} from '../model.mjs'
import {posts} from './catalog.mjs'

export const output=fileURLToPath(new URL('./reels/',import.meta.url))
export const work=fileURLToPath(new URL('../../../.local/season5/',import.meta.url))
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const hz=60, fps=30, stride=hz/fps
export const keys=['left','right','up','down','action']
export const decode=mask=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(mask & 1<<i)]))

import {cuts} from './manifest.mjs'
export {cuts}

export function resolve(post){
  const {ids,options,id}=post
  assert.equal(new Set(ids).size,3)
  const [engine,pattern]=cuts[id]
  const key=engine+'.'+pattern
  assert.deepEqual(options,{difficulty:'normal',seed:42,target:5,picks:[key,...options.picks.slice(1)]})
  const p=plan(ids,options)
  assert.equal(p.status,'ready',id)
  const [a,b,c]=ids.map(key=>byId.get(key))
  // 生产线平衡为档案联想。保留真实判定，不将其提升为已核实的放置机制。
  const trade=key==='idle.switch'
  assert.ok(!p.tentative.length||(trade&&p.tentative.join()==='0'),id+' 非预期的待确认方向')
  assert.deepEqual(p.selections.map(x=>x.key),options.picks)
  assert.ok(!p.selections.some(x=>/mechanism|pacing|scenery/i.test([x.extractor,x.rule].join(' '))))
  assert.ok(a.available[0].some(v=>v.key===key),id+' 缺少玩法来源')
  assert.equal(p.selections[0].key,key)
  assert.equal(p.selections[0].mode,'rule')
  assert.ok(p.selections[0].cues.length&&p.selections[0].source,id+' 缺少来源依据')
  for(const [i,row] of [a,b,c].entries()){
    const v=p.selections[i]
    assert.ok(row.available[i].some(x=>x.key===options.picks[i]))
    assert.ok(v.proof.decision==='pass'||(!i&&trade&&v.rule==='actions.balance'&&v.proof.decision==='confirm'&&v.proof.issue==='indirect'),id)
    if(!i)continue
    assert.deepEqual(v,row.available[i].find(x=>x.key===options.picks[i]))
    assert.ok(original.has(row.id)&&row.editorial,id+' 画面和手感只取原始档案')
    assert.equal(p.selections[i].mode,'dossier')
  }
  const {difficulty,seed,target}=options
  assert.deepEqual(p.config,{engine,pattern,world:p.selections[1].world,feel:p.selections[2].feel,difficulty,seed,target})
  // 默认键在 compact() 中可被省略。这里保留原始三选，防止同一条目的优先级调整后变成另一种游戏。
  const recipe={version:1,ids,options}
  assert.deepEqual(readRecipe(recipe).config,p.config)
  return {...post,config:p.config,recipe}
}

async function control(config){
  const {engine,pattern}=config
  const {makeDriver}=await import('../../../production/forge/'+engine+'/tests/replay.mjs')
  const bot=makeDriver(config)
  let wait=0
  return (s,tick)=>{
    let input=tick<wait?{}:bot(s,tick)
    // 棋盘动作之间松开按键，给连线、建造和门的变色留出辨认时间。
    if(Object.values(input).some(Boolean)){
      if(engine==='merge')wait=tick+(input.action?(s.selection.length?46:18):13)
      if(engine==='settle')wait=tick+(input.action?29:16)
      if(engine==='logic')wait=tick+17
    }
    return input
  }
}

export function timelineOf({recipe,runs}){
  const {id,ids,options,cut:{firstTick,lastTick,frames,stride}}=recipe
  const sig=signature(resolve({id,ids,options}).recipe)
  return {firstTick,lastTick,frames,stride,ids,sig,runs}
}

export async function sources(){
  assert.equal(posts.length,Object.keys(cuts).length)
  const roll=[]
  for(const [i,post] of posts.entries()){
    const {id,ids,options,config}=resolve(post)
    assert.equal(id,'clip-'+(43+i))
    const [,,firstTick,lastTick,stillTick,handoffTick]=cuts[id]
    const frames=1+(lastTick-firstTick)/stride
    assert.ok(Number.isInteger(frames)&&frames/fps>=3&&frames/fps<=8)
    for(const t of [stillTick,handoffTick])assert.ok(t>=firstTick&&t<=lastTick&&(t-firstTick)%stride===0)
    const modulePath='production/forge/'+config.engine+'/index.mjs'
    const bytes=readFileSync(new URL('../../../'+modulePath,import.meta.url))
    const moduleURL='data:text/javascript;base64,'+bytes.toString('base64')
    const {createScene}=await import(moduleURL)
    const game=createScene(config),bot=await control(config)
    const runs=[],scores=[],events=[]
    let s=game.snapshot(),tick=0
    while(s.status==='playing'&&tick<3600){
      const input=bot(s,tick)
      const mask=keys.reduce((m,k,j)=>m|(input[k]?1<<j:0),0)
      if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
      else runs.push([mask,1])
      game.step(1/hz,decode(mask))
      const prev=s
      s=game.snapshot()
      tick++
      if(s.status==='playing'&&Number.isInteger(s.tick))assert.equal(s.tick,tick,id)
      if(s.score!==prev.score)scores.push([tick,s.score,s.status])
      if(tick<firstTick||tick>lastTick)continue
      if(s.serial!==prev.serial||s.phase!==prev.phase||s.score!==prev.score||s.eventTick!==prev.eventTick||
        s.turn!==prev.turn||s.lastTick!==prev.lastTick||s.event!==prev.event||s.lives!==prev.lives||s.produced!==prev.produced){
        events.push({tick,event:s.event??(typeof s.last==='string'?s.last:s.last?.type??s.phase),score:s.score,hp:s.hp??s.lives,
          selected:s.selected,amount:s.amount,coins:s.coins,combo:s.combo,repairs:s.repairs,
          detail:s.detail,produced:s.produced,verdict:s.verdict,context:s.context,last:s.last})
      }
    }
    assert.equal(s.status,'won',id)
    assert.equal(s.score,config.target)
    assert.ok(lastTick+18<=tick,id+' 片尾留出操作余量')
    const cut={firstTick,lastTick,frames,stride,seconds:frames/fps,stillTick,handoffTick,
      scores:scores.filter(([t])=>t>firstTick&&t<=lastTick),events:JSON.parse(JSON.stringify(events))}
    assert.ok(cut.scores.length>0)
    const proof={inputHash:sha(JSON.stringify(runs)),totalTicks:tick,scores,finalHash:sha(JSON.stringify(s))}
    roll.push({recipe:{id,ids,options,config,modulePath,moduleSha256:sha(bytes),proof,cut},runs,moduleURL})
  }
  return roll
}
