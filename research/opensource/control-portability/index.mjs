// 对工作台导出的 applied 或计划 config 做五键复算。禁止把画面轨迹当成输入。
import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as traverse} from '../../../production/forge/traverse/index.mjs'
import {createScene as survive} from '../../../production/forge/survive/index.mjs'
import {pilot} from './pilot.mjs'

const create={workshop,traverse,survive}
const fields={engine:Object.keys(create),world:['alpine','dusk','ink','neon'],pattern:['pulse','switch','sweep'],feel:['flow','snap','weight'],difficulty:['easy','normal','hard'],target:[3,5,7]}
const keys=['left','right','up','down','action']
export const MAX_FRAMES=7200
export const MAX_TRIALS=16
function requireThat(b,msg){if(!b)throw new TypeError(msg)}
function int(n,lo,hi){return Number.isInteger(n)&&n>=lo&&n<=hi}
export function configOf(input){
  const c=input?.applied??input?.config??input
  requireThat(c&&typeof c==='object'&&!Array.isArray(c),'需要公开完整配置或带 applied 的导出配方')
  requireThat(input?.version===undefined||input.version===1,'只支持第 1 版导出格式')
  requireThat(c.challenge===undefined,'暂不支持附加进阶目标')
  for(const name of Object.keys(c))requireThat(Object.hasOwn(fields,name)||['seed','look','grade','tempo'].includes(name),'含未知配置字段 '+name)
  const result={}
  for(const [k,opts] of Object.entries(fields)){
    requireThat(opts.includes(c[k]),'缺少或不支持的设置 '+k);result[k]=c[k]
  }
  requireThat(int(c.seed,1,9999),'种子必须为 1 至 9999')
  return {...result,seed:c.seed}
}
function maskToInput(n){return Object.fromEntries(keys.map((k,i)=>[k,!!(n&(1<<i))]))}
export function pack(masks){
  requireThat(Array.isArray(masks)&&masks.length<=MAX_FRAMES,'帧数越界')
  const runs=[]
  for(const m of masks){
    requireThat(int(m,0,31),'五键掩码须在 0 到 31')
    if(runs.at(-1)?.[0]===m)runs.at(-1)[1]++
    else runs.push([m,1])
  }
  return runs
}
export function unpack(tape){
  requireThat(Array.isArray(tape)&&tape.length<=MAX_FRAMES,'无效的按键段')
  const frames=[]
  for(const item of tape){
    requireThat(Array.isArray(item)&&item.length===2&&int(item[0],0,31)&&int(item[1],1,MAX_FRAMES-frames.length),'按键段越界')
    for(let n=0;n<item[1];n++)frames.push(item[0])
  }
  return frames
}
function stateLabel(c,s){
  switch(c.engine){
    case 'workshop':return [s.selected,s.raw,s.goods,s.level,s.coins,s.rejected,s.order.premium,s.move,s.pending]
    case 'traverse':return [s.x,s.z,s.vx,s.vz,s.fuel,s.visited,s.branches.join(','),s.charging]
    case 'survive':return [s.x,s.y,s.vx,s.vy,s.hp,s.gold,s.wind,s.shield,s.cooldown]
  }
}
function choice(c,p,s){
  if(c.engine==='workshop'){
    if(s.serial===p.serial)return
    if(s.event==='expanded')return '升级'+s.level
    if(s.event==='rejected')return '拒单'
    if(s.event==='sold')return c.pattern==='switch'?(s.amount-2*s.level===7?'高价':'低价'):(s.shipped-p.shipped===2?'大单':'小单')
    return
  }
  if(s.score===p.score)return
  if(c.engine==='survive')return s.gold>p.gold?'护盾':'提速'
  return (s.branches[p.score]==='spring'?'泉路':'近路')+(s.springs[p.score]?'补给':'未补')
}
function run(c,controller,limit,trace=false){
  const scene=create[c.engine](c)
  let s=scene.snapshot(),t=0
  const inputs=[],events=[],track=[],states=[]
  while(t<limit&&s.status==='playing'){
    const mask=controller(s,t)
    requireThat(int(mask,0,31),'控制器输出无效')
    inputs.push(mask)
    const before=s
    scene.step(1/60,maskToInput(mask))
    s=scene.snapshot();t++
    const ch=choice(c,before,s)
    if(ch)events.push({tick:t,decision:ch,score:s.score})
    if(trace){
      const a=stateLabel(c,s)
      states.push(JSON.stringify([s.status,s.score,...a]))
      if(ch||t===1||t%15===0||s.status!=='playing'||t===limit)track.push([t,s.score,...a])
    }
  }
  return {status:s.status,score:s.score,target:s.target,ticks:t,events,choices:events.map(x=>x.decision),
    hint:s.hint,tape:pack(inputs),end:stateLabel(c,s),...(trace?{track,states}:{})}
}
export function replay(input,tape,trace=false){
  const c=configOf(input),masks=unpack(tape)
  return run(c,(_,t)=>masks[t],masks.length,trace)
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function certified(c,r){
  const fresh=replay(c,r.tape,true)
  const {track,states,...plain}=fresh
  requireThat(same(plain,r),'独立实例重放未对齐，拒绝给出通过结论')
  return fresh
}
export function record(input,{option=0,horizon=MAX_FRAMES}={}){
  requireThat(int(option,0,MAX_TRIALS-1)&&int(horizon,1,MAX_FRAMES),'策略号或帧数无效')
  const c=configOf(input)
  return run(c,pilot(c,option),horizon)
}
function slim(r){
  const {states,...out}=r
  return out
}
function editOne(c,change){
  const entries=Object.entries(change||{})
  requireThat(entries.length===1,'必须且只能改一个设置')
  const [[key,value]]=entries
  requireThat(Object.hasOwn(fields,key)&&key!=='engine'&&c[key]!==value,'保持引擎和种子不变，设置须确实变化')
  return configOf({...c,[key]:value})
}
function firstDiff(a,b){
  for(let t=0;t<Math.max(a.length,b.length);t++)if(a[t]!==b[t])return t+1
  return null
}
function sameKeys(a,b){
  // 纯尾部等待，或旧按键的同前缀提前结算，都不能冒充新输入。
  const x=unpack(a),y=unpack(b)
  return y.every((key,i)=>key===(x[i]??0))
}
export function compare(input,change,{tape,option=0,budget=8,horizon=MAX_FRAMES}={}){
  const before=configOf(input),after=editOne(before,change)
  requireThat(int(budget,0,MAX_TRIALS)&&int(horizon,1,MAX_FRAMES),'预算或单路帧数越界')
  const start=tape!==undefined?replay(before,tape):record(before,{option,horizon})
  const base=certified(before,start)
  const report={schema:1,before,after,change,budget,horizon,base:slim(base)}
  if(base.status!=='won')return {...report,status:'baseline-unproven',old:null,search:null}
  const old=certified(after,replay(after,base.tape))
  const preserved=same(old.choices,base.choices)
  const mismatch=firstDiff(base.choices,old.choices)
  report.old={...slim(old),inputFrames:base.ticks,won:old.status==='won',
    decisions:old.status!=='won'?'incomplete':preserved?'same':'changed',
    firstMetricDifference:firstDiff(base.states,old.states),
    firstChoiceDifference:old.status==='won'&&mismatch?{index:mismatch,before:base.events[mismatch-1]??null,after:old.events[mismatch-1]??null}:null}
  const trials=[]
  let kept=null,other=null
  for(let i=0;i<budget;i++){
    const r=record(after,{option:i,horizon})
    const distinct=!sameKeys(base.tape,r.tape)
    const equal=same(base.choices,r.choices)
    trials.push({option:i,ticks:r.ticks,status:r.status,score:r.score,distinct,
      decisions:r.status!=='won'?'incomplete':equal?'same':'changed'})
    if(r.status==='won'&&distinct&&!(equal?kept:other)){
      const verified=certified(after,r)
      const candidate={option:i,...slim(verified)}
      if(equal)kept=candidate
      else other=candidate
    }
    if(kept&&other)break
  }
  const unknown=budget<MAX_TRIALS||trials.some(r=>r.status==='playing')?'unknown-budget':'unknown-strategies'
  const solution=kept||other
  report.search={cutShort:trials.filter(r=>r.status==='playing').length,status:solution?'alternative-won':unknown,used:trials.length,
    preserve:kept?'found':unknown,variation:other?'found':unknown,kept,other,trials}
  report.status=report.old.won?(preserved?'original-kept':'original-changed'):
    solution?'alternative-won':unknown
  return report
}
