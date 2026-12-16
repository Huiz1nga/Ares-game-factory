// 第三季。所有轨迹只读公开快照，向生产场景提交五键输入，不改游戏状态或绘制。
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {byId as original} from '../../forge/extended.mjs'
import {plan} from '../../forge/all.mjs'
import {byId} from '../../../fusion/weave/catalog.mjs'
import {signature} from '../model.mjs'
import {decide} from '../../../production/forge/collect/tests/replay.mjs'
import {posts} from './catalog.mjs'

export const output=fileURLToPath(new URL('./reels/',import.meta.url))
export const work=fileURLToPath(new URL('./.local/',import.meta.url))
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const hz=60, fps=30, stride=hz/fps
export const keys=['left','right','up','down','action']
export const decode=mask=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(mask & 1<<i)]))

// 首末逻辑步均入镜。手动选出动作转折、英雄帧与下一次能作出有效选择的接手点。
const cuts={
  'clip-21': ['duel','switch',836,1192,1072,976],
  'clip-22': ['aim','switch',24,386,86,354],
  'clip-23': ['collect','switch',358,742,688,670],
  'clip-24': ['tactics','pulse',12,302,190,178],
  'clip-25': ['circuit','switch',2,286,108,100],
  'clip-26': ['duel','pulse',390,794,688,682],
  'clip-27': ['aim','sweep',106,468,198,324],
  'clip-28': ['collect','pulse',84,446,244,404],
  'clip-29': ['tactics','sweep',102,432,406,398],
  'clip-30': ['circuit','sweep',98,470,436,422],
}

export function resolve(post){
  const {ids,options,id}=post
  assert.equal(new Set(ids).size,3)
  assert.deepEqual(options,{difficulty:'normal',seed:42,target:5})
  const [engine,pattern]=cuts[id]
  const p=plan(ids,{...options,picks:[engine+'.'+pattern,null,null]})
  assert.equal(p.status,'ready',id)
  const [a,b,c]=ids.map(key=>byId.get(key))
  assert.deepEqual([p.selections[0].engine,p.selections[0].pattern],[engine,pattern],id+' 录制玩法发生变化')
  for(const [i,row] of [a,b,c].entries()){
    if(!i)continue
    assert.deepEqual(p.selections[i],row.available[i][0])
    assert.ok(original.has(row.id)&&row.editorial,id+' 画面和手感只取原始档案')
    assert.equal(p.selections[i].mode,'dossier')
  }
  assert.deepEqual(p.config,{engine,pattern,world:b.world,feel:c.feel,...options})
  return {...post,config:p.config,recipe:{version:1,ids,options}}
}

function pack(pattern){
  // 实际格号从左上角 0 开始。故意留下一次错配，或让两列只差相邻两件摆件。
  const swap=pattern==='switch',path=swap?[0,2,4,3,8,5,0,1,7,8]:[6,8,9,7,9,5,7,4]
  let next=46
  return s=>{
    if(s.tick+1!==next)return {}
    const i=path[s.turn]??decide(s)
    assert.ok(Number.isInteger(i))
    const dx=i%s.cols-s.cursor%s.cols,dy=Math.floor(i/s.cols)-Math.floor(s.cursor/s.cols)
    next+=dx||dy?(swap?18:14):42
    return {[dx?dx>0?'right':'left':dy?dy>0?'down':'up':'action']:true}
  }
}
async function control(config){
  const {engine,pattern}=config
  if(engine==='collect')return pack(pattern)
  const {makeDriver}=await import('../../../production/forge/'+engine+'/tests/replay.mjs')
  const bot=makeDriver(config)
  let next=0,focused=0
  return (s,t)=>{
    if(t<next)return {}
    const input=bot(s,t)
    if(engine==='circuit'&&Object.values(input).some(Boolean))next=t+(input.action?(pattern==='switch'?34:25):8)
    if(engine==='duel'&&pattern==='pulse'&&s.round===1)return {...input,action:false}
    if(engine==='tactics'&&input.action)next=t+(pattern==='pulse'?64:49)
    if(engine==='aim'){
      // 让绿圈保持约 0.2 秒再确认。失去焦点需重新等候。
      if(pattern==='switch'&&!s.visible&&s.aligned&&!s.misses)return {action:true}
      if(!s.ready)focused=0
      else if(focused++<12)return {}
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
    assert.equal(id,'clip-'+(21+i))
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
      if(s.status==='playing')assert.equal(s.tick,tick,id)
      if(s.score!==prev.score)scores.push([tick,s.score,s.status])
      if(tick<firstTick||tick>lastTick)continue
      if(s.serial!==prev.serial||s.turn!==prev.turn||s.clicks!==prev.clicks||s.score!==prev.score){
        events.push({tick,event:s.event||s.last?.kind,score:s.score,hp:s.hp,cursor:s.cursor,
          quality:s.quality||undefined,last:s.last})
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
