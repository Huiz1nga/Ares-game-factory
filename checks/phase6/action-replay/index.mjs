// 只用于离线质检。允许传入新构建工厂或已创建的公开场景，无需工作台注册。
import {challengeFor,makeDriver} from './driver.mjs'
export {challengeFor,makeDriver}
export {makeDriver as strategy}
const keys=['left','right','up','down','action']
const pads=Array.from({length:32},(_,m)=>Object.freeze(Object.fromEntries(keys.map((k,i)=>[k,!!(m&1<<i)]))))
export const toMask=x=>keys.reduce((m,k,i)=>x[k]?m|1<<i:m,0)
export function buttons(m){
  if(!Number.isInteger(m)||m<0||m>31)throw TypeError('五键掩码必须是 0 到 31')
  return pads[m]
}
const maxTicks=18000
export function duration(runs){
  if(!Array.isArray(runs))throw TypeError('需要按键段')
  let n=0
  for(const row of runs){
    if(!Array.isArray(row)||row.length!==2||!Number.isSafeInteger(row[1])||row[1]<1)throw TypeError('按键段应为 [掩码, 正整数帧数]')
    buttons(row[0]);n+=row[1]
    if(n>maxTicks)throw RangeError('超过五分钟上限')
  }
  return n
}
export function apply(scene,runs){
  const ticksExecuted=duration(runs)
  for(const [m,n] of runs)for(let i=0;i<n;i++)scene.step(1/60,pads[m])
  return {...scene.snapshot(),ticksExecuted}
}
export function fromRuns(runs){
  const n=duration(runs)
  let end=0
  const stops=runs.map(([m,len])=>[end+=len,pads[m]])
  return (s,i)=>{
    if(s.status!=='playing'||!Number.isInteger(i)||i<0||i>=n)return {}
    let a=0,b=stops.length
    while(a<b){const mid=(a+b)>>>1;if(stops[mid][0]>i)b=mid;else a=mid+1}
    return stops[a][1]
  }
}
function checkStart(s,c) {
  const k=challengeFor(c)
  if(s.status!=='playing'||s.score!==0||s.target!==c.target||!k||c.challenge!==k)
    throw new Error('需要正确的挑战配置和初始状态')
  if(k==='budget'?(s.budget?.key!==c.engine+'.'+c.pattern||s.budget.tick!==0||s.budget.spent!==0):
    (s.phase!==(c.engine==='story'?'choice':'contract')||s.consequence?.balance!==1||
      s.consequence.ledger.length||s.consequence.rejected||s.time!==0))throw Error('挑战未挂载或未重开')
  for(const field of ['world','pattern','feel','difficulty','seed','engine'])
    if(s[field]!==undefined&&s[field]!==c[field])throw Error('参数不符 '+field)
}
function marker(s,tick){
  const b=s.budget,k=s.consequence
  return [tick,s.score,s.status,s.phase??'',b?.spent??k.balance,b?.baseStatus??k.rejected,
    b?.last?.code??k?.last?.key??null,k?.ledger.length??0]
}
function mark(log,s,tick){
  const prev=log.at(-1)
  const b=s.budget,k=s.consequence
  if(!prev||s.score!==prev[1]||s.status!==prev[2]||(s.phase??'')!==prev[3]||
    (b?.spent??k.balance)!==prev[4]||(b?.baseStatus??k.rejected)!==prev[5]||(k?.ledger.length??0)!==prev[7])
    log.push(marker(s,tick))
}
export function verdict(s) {
  const b=s.budget,k=s.consequence
  const out={status:s.status,score:s.score,target:s.target}
  if(s.seconds)Object.assign(out,{seconds:s.seconds,leftFrames:Math.round(s.remaining*60)})
  if(b)Object.assign(out,{base:b.baseStatus,limit:b.limit,spent:b.spent,over:b.over,counts:b.counts,firstOver:b.firstOver})
  if(k)Object.assign(out,{balance:k.balance,rejected:k.rejected,ledger:k.ledger.map(e=>[e.key,e.before,e.after,e.cost,e.gain,e.mercy])})
  if(s.people)Object.assign(out,{ending:s.ending?.id??null,stock:s.stock})
  if(s.mission!==undefined)Object.assign(out,{missions:s.history.map(h=>[h.decision,h.stars,h.fruit,h.hp]),reason:s.reason})
  return out
}
function append(runs,m){
  if(runs.at(-1)?.[0]===m)runs.at(-1)[1]++
  else runs.push([m,1])
}
// scene 由调用者创建，传入时必须刚开局。遇锁的探针只记到第三次拒绝，明确记作 playing。
export function record(scene,c,opts={}){
  const {cap=maxTicks,wait=0,abortAfterReject=3}=opts
  if(!Number.isSafeInteger(cap)||cap<1||cap>maxTicks||!Number.isSafeInteger(wait)||wait<0||
    !Number.isSafeInteger(abortAfterReject)||abortAfterReject<=0)throw RangeError('帧范围或拒绝上限不合法')
  const act=makeDriver(c,opts),runs=[],marks=[]
  let s=scene.snapshot(),tick=0
  checkStart(s,c)
  mark(marks,s,tick)
  while(tick<cap&&s.status==='playing'&&(s.consequence?.rejected??0)<abortAfterReject){
    const m=tick<wait?0:toMask(act(s,tick-wait))
    append(runs,m)
    scene.step(1/60,pads[m])
    s=scene.snapshot()
    mark(marks,s,++tick)
  }
  return {format:'action-replay/1',hz:60,config:{...c},ticks:tick,runs,marks,result:verdict(s)}
}
// 在刚创建或 reset 后的场景上使用。核对中间决策和末帧，提前结束、缺少变体都不能作通过。
export function verifyTape(scene,tape){
  if(tape?.format!=='action-replay/1'||tape.hz!==60||duration(tape.runs)!==tape.ticks||!tape.ticks)throw TypeError('回放格式或时长不符')
  let s=scene.snapshot(),tick=0
  const marks=[]
  checkStart(s,tape.config);mark(marks,s,tick)
  for(const [m,n] of tape.runs)for(let i=0;i<n;i++){
    if(s.status!=='playing')throw Error('提前结算于帧 '+tick)
    scene.step(1/60,pads[m])
    s=scene.snapshot()
    mark(marks,s,++tick)
  }
  if(JSON.stringify(marks)!==JSON.stringify(tape.marks)){
    const i=marks.findIndex((v,j)=>JSON.stringify(v)!==JSON.stringify(tape.marks?.[j]))
    throw Error('动作或计分帧有差异，首次差异帧 '+(marks[i]?.[0]??tick))
  }
  if(JSON.stringify(verdict(s))!==JSON.stringify(tape.result))throw Error('末帧结算不一致')
  return {ticks:tick,matched:true,won:s.status==='won'&&s.score===s.target,result:verdict(s)}
}

// 供导出方传入单场景工厂。先在操作中途重开，再核对原按键、原时长和所有标记。
// matched 只代表复现成功。负例也必须 matched，只有 won 才能作为通关证据。
export function checkExport(build,tape) {
  const create=typeof build==='function'?build:build?.createScene
  if(typeof create!=='function')throw TypeError('需要 createScene 工厂')
  if(tape?.format!=='action-replay/1'||duration(tape.runs)!==tape.ticks)throw TypeError('回放格式不符')
  const scene=create({...tape.config})
  for(const op of ['step','snapshot','draw','reset'])if(typeof scene?.[op]!=='function')throw TypeError('场景缺少 '+op)
  const initial=scene.snapshot()
  checkStart(initial,tape.config)
  const start=JSON.stringify(initial)
  const input=fromRuns(tape.runs)
  for(let i=0;i<Math.floor(tape.ticks/2);i++){
    const s=scene.snapshot()
    scene.step(1/60,input(s,i))
  }
  scene.reset()
  if(JSON.stringify(scene.snapshot())!==start)throw Error('中途重开状态不一致')
  const verified=verifyTape(scene,tape)
  scene.reset()
  if(JSON.stringify(scene.snapshot())!==start)throw Error('终局重开状态不一致')
  return verified
}
