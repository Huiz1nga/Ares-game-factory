// 第四季。所有轨迹只读公开快照，向生产场景提交五键输入，不改游戏状态或绘制。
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
export const work=fileURLToPath(new URL('./.local/',import.meta.url))
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const hz=60, fps=30, stride=hz/fps
export const keys=['left','right','up','down','action']
export const decode=mask=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(mask & 1<<i)]))

// 首末逻辑步均入镜。手动选出动作转折、英雄帧与下一次能作出有效选择的接手点。
const cuts={
  'clip-31': ['sport','switch',367,789,739,651],
  'clip-32': ['workshop','switch',21,325,245,173],
  'clip-33': ['stealth','sweep',164,568,250,488],
  'clip-34': ['pulse','switch',225,637,473,423],
  'clip-35': ['story','switch',106,522,428,302],
  'clip-36': ['sport','sweep',86,504,470,378],
  'clip-37': ['deck','pulse',132,426,348,214],
  'clip-38': ['quest','pulse',252,632,502,418],
  'clip-39': ['idle','sweep',1151,1471,1327,1301],
  'clip-40': ['merge','pulse',12,406,230,218],
  'clip-41': ['settle','sweep',30,378,326,308],
  'clip-42': ['logic','switch',125,441,315,235],
}

export function resolve(post){
  const {ids,options,id}=post
  assert.equal(new Set(ids).size,3)
  const [engine,pattern]=cuts[id]
  const key=engine+'.'+pattern
  assert.deepEqual(options,{difficulty:'normal',seed:42,target:5,picks:[key,null,null]})
  const p=plan(ids,options)
  assert.equal(p.status,'ready',id)
  const [a,b,c]=ids.map(key=>byId.get(key))
  assert.ok(!p.tentative.length,id+' 证据待确认')
  assert.ok(a.available[0].some(v=>v.key===key),id+' 缺少玩法来源')
  assert.equal(p.selections[0].key,key)
  assert.equal(p.selections[0].mode,'rule')
  assert.ok(p.selections[0].cues.length&&p.selections[0].source,id+' 缺少来源依据')
  for(const [i,row] of [a,b,c].entries()){
    assert.equal(p.selections[i].proof.decision,'pass',id)
    if(!i)continue
    assert.deepEqual(p.selections[i],row.available[i][0])
    assert.ok(original.has(row.id)&&row.editorial,id+' 画面和手感只取原始档案')
    assert.equal(p.selections[i].mode,'dossier')
  }
  const {difficulty,seed,target}=options
  assert.deepEqual(p.config,{engine,pattern,world:b.world,feel:c.feel,difficulty,seed,target})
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
    // 回球打给对手、敲错轨、信读反、在扫光中等得太久，均由场景自行结算。
    if(engine==='sport'&&pattern==='switch'&&s.attempt===1&&input.action)input={action:true,left:input.right,right:input.left}
    if(engine==='pulse'&&tick===269)input={right:true}
    if(engine==='story'&&tick>=100&&tick<487)input=[205,311,413,482].includes(tick)?{action:true}:tick===271?{left:true}:tick===362?{right:true}:{}
    if(engine==='stealth'&&s.score===1&&s.lives===3&&s.x===6&&s.y===4)input={}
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
    assert.equal(id,'clip-'+(31+i))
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
