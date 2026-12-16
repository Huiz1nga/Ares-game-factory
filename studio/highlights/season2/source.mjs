// 运行测试控制器，只把五键布尔输入送入生产场景。发布到外壳的时间轴不依赖控制器。
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {plan} from '../../forge/extended.mjs'
import {route} from '../../../production/forge/traverse/tests/replay.mjs'
import {steer} from '../../../production/forge/survive/tests/replay.mjs'
import {posts} from './catalog.mjs'

export const output=fileURLToPath(new URL('./reels/',import.meta.url))
export const work=fileURLToPath(new URL('../../../.local/season2/',import.meta.url))
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const hz=60, fps=30, stride=hz/fps
export const keys=['left','right','up','down','action']
export const decode=mask=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(mask & 1<<i)]))

// 逻辑步含首尾。数字路线的位 1 选青、0 选金。巡灯 S 绕泉、N 走近路。
const cuts={
  'clip-13': [284,592,16,438],
  'clip-14': [1160,1518,'SNNNS',1424],
  'clip-15': [30,294,31,284],
  'clip-16': [820,1216,'SSSSS',860],
  'clip-17': [155,393,5,263],
  'clip-18': [610,1010,'SSSSS',746],
  'clip-19': [152,398,10,338],
  'clip-20': [816,1178,'SSSSS',1036],
}

function control(id,config,policy){
  if(config.engine==='survive')return steer(config,policy)
  const path=[...policy].map(c=>c==='S'?'spring':'near')
  let passed=false,stuck=0
  return s=>{
    // 雪山先直冲，真正触碰岩台后再绕到蓝泉。
    if(id==='clip-16' && s.score===2 && stuck<15){
      if(s.blocked)stuck++
      return {up:true,action:true}
    }
    // 夜城先走过第二盏灯，掉头停稳才能计分。
    if(id==='clip-18' && s.score===1 && !passed && s.next.goal.z-s.z<.75){
      if(s.z-s.next.goal.z>=2)passed=true
      return {up:true}
    }
    return route(s,path,true)
  }
}

function describe(before,s,t){
  const events=[]
  if(s.score!==before.score)events.push([t,s.springs?'lamp':s.gold>before.gold?'gold':'wind',s.score])
  if(s.dashes>before.dashes)events.push([t,'dash',s.dashes])
  if(s.springs){
    if(s.blocked&&!before.blocked)events.push([t,'blocked'])
    if(s.visited>before.visited)events.push([t,'spring',+before.fuel.toFixed(2),+s.fuel.toFixed(2)])
    if(s.next&&before.next&&s.score===before.score&&before.z-s.next.goal.z<=1.52&&s.z-s.next.goal.z>1.52)events.push([t,'past',s.score+1])
    if(!before.charging&&s.charging)events.push([t,'hold'])
  }else{
    if(s.hits>before.hits)events.push([t,'hit',s.hp])
    if(s.blocks>before.blocks)events.push([t,'block',s.blocks])
    if(s.dodges>before.dodges)events.push([t,'dodge',s.dodges])
    if(s.foes.some((e,i)=>e.state==='aim'&&before.foes[i]?.state!=='aim'))events.push([t,'aim'])
  }
  return events
}

export function timelineOf({recipe,runs}){
  const {engine,world,feel,pattern,difficulty,seed,target}=recipe.config
  const {firstTick,lastTick,frames,stride}=recipe.cut
  return {firstTick,lastTick,frames,stride,ids:recipe.ids,
    sig:[engine,world,feel,pattern,difficulty,seed,target].join('/'),runs}
}

export async function sources(){
  assert.equal(posts.length,8)
  const roll=[]
  for(const [i,{id,ids,options}] of posts.entries()){
    assert.equal(id,'clip-'+(13+i))
    const {status,config}=plan(ids,options)
    assert.equal(status,'ready')
    assert.ok(['survive','traverse'].includes(config.engine))
    const [firstTick,lastTick,policy,stillTick]=cuts[id]
    const frames=1+(lastTick-firstTick)/stride
    assert.ok(Number.isInteger(frames)&&frames/fps>=3&&frames/fps<=8)
    assert.ok(stillTick>=firstTick&&stillTick<=lastTick&&(stillTick-firstTick)%stride===0)
    const modulePath='production/forge/'+config.engine+'/index.mjs'
    const bytes=readFileSync(new URL('../../../'+modulePath,import.meta.url))
    const moduleURL='data:text/javascript;base64,'+bytes.toString('base64')
    const {createScene}=await import(moduleURL)
    const game=createScene(config),bot=control(id,config,policy)
    const runs=[],scores=[],events=[]
    let s=game.snapshot(),tick=0
    while(s.status==='playing'&&tick<3600){
      const input=bot(s)
      const mask=keys.reduce((m,k,j)=>m|(input[k]?1<<j:0),0)
      if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
      else runs.push([mask,1])
      game.step(1/hz,decode(mask))
      const prev=s
      s=game.snapshot()
      tick++
      if(s.score!==prev.score)scores.push([tick,s.score,s.status])
      if(tick>=firstTick&&tick<=lastTick)events.push(...describe(prev,s,tick))
    }
    assert.equal(s.status,'won',id)
    assert.deepEqual(scores.map(v=>v[1]),[1,2,3,4,5])
    assert.ok(lastTick<tick,id+' 片尾要能继续操作')
    const cut={firstTick,lastTick,frames,stride,seconds:frames/fps,stillTick,
      scores:scores.filter(([t])=>t>=firstTick&&t<=lastTick),events}
    assert.ok(cut.scores.length>0)
    const proof={inputHash:sha(JSON.stringify(runs)),totalTicks:tick,scores,finalHash:sha(JSON.stringify(s))}
    roll.push({recipe:{id,ids,options,config,modulePath,moduleSha256:sha(bytes),proof,cut,policy},runs,moduleURL})
  }
  return roll
}
