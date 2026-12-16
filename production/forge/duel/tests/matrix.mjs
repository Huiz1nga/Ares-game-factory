import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {createScene} from '../index.mjs'
import {makeDriver,idle} from './replay.mjs'

export const base={engine:'duel',world:'ink',feel:'flow',pattern:'pulse',seed:42,target:5,difficulty:'normal'}
export const dt=1/60
const keys=['left','right','up','down','action']
const digest=data=>createHash('sha256').update(data).digest('hex')
const directions=dir=>({...idle(),left:dir<0,right:dir>0})
export const noReturn=(s)=>directions(s.phase==='cue'&&!s.airborne?Math.sign(s.goal-s.lane):s.phase==='flight'&&s.aim!==s.requiredAim?s.requiredAim:0)
// 人工增加反应时间，仍由合成输入完成。读取可见提示后额外等待 18 到 28 个逻辑步。
export const delayed=(s,i)=>{
  const delay=18+(s.round*7+s.charge*3)%11
  if(s.phaseTick<delay&&s.phase!=='window')return idle()
  if(s.canReturn&&s.phaseTick>=14+s.round%6)return {...idle(),action:true}
  return noReturn(s)
}
export function play(config,driver,verifyReplay=false){
  const g=createScene(config),opening=g.snapshot()
  assert.equal(opening.status,'playing')
  assert.equal(opening.score,0)
  assert.equal(opening.target,config.target)
  let state=opening,tick=0
  const runs=[],points=[]
  while(tick<3600&&state.status==='playing'){
    const input=driver(state,tick)
    assert.ok(keys.every(k=>typeof input[k]==='boolean'))
    const mask=keys.reduce((value,k,i)=>value|Number(input[k])<<i,0)
    if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
    else runs.push([mask,1])
    tick++
    g.step(dt,input)
    const next=g.snapshot()
    if(state.score!==next.score){
      assert.equal(next.score,state.score+1)
      assert.equal(state.phase,'return')
      points.push([tick,next.score])
    }
    state=next
  }
  assert.notEqual(state.status,'playing',JSON.stringify(config))
  assert.equal(state.tick,tick)
  assert.equal(state.score===state.target,state.status==='won')
  g.step(dt,{left:true,action:true})
  assert.deepEqual(g.snapshot(),state)
  g.reset()
  assert.deepEqual(g.snapshot(),opening)
  if(verifyReplay){
    for(const [mask,n] of runs){
      const input=Object.fromEntries(keys.map((k,i)=>[k,!!(mask&(1<<i))]))
      for(let i=0;i<n;i++)g.step(dt,input)
    }
    assert.deepEqual(g.snapshot(),state)
  }
  const {score,status,hp,misses,jumps,dodges,bestCombo,perfects,attempts,time,reason}=state
  return {runs,points,tick,time,score,status,hp,misses,jumps,dodges,bestCombo,perfects,attempts,reason}
}

export function matrix(){
  const rows=[],durations={},examples={}
  for(const pattern of ['pulse','switch','sweep'])for(const difficulty of ['easy','normal','hard'])
  for(const world of ['ink','dusk','neon','alpine'])for(const feel of ['flow','weight','snap'])for(const target of [3,5,7]){
    const seed=rows.length===1?9999:1+3569*rows.length%9999
    const config={engine:'duel',world,pattern,feel,difficulty,target,seed}
    const ok=play(config,makeDriver(config),true)
    const fail=play(config,idle),dodges=play(config,noReturn)
    assert.equal(ok.status,'won',JSON.stringify(config))
    assert.equal(ok.bestCombo,target)
    assert.equal(ok.misses,0)
    for(const f of [fail,dodges]){
      assert.equal(f.score,0)
      assert.equal(f.status,'lost')
      assert.equal(f.hp,0)
    }
    assert.equal(fail.reason,'lane')
    assert.ok(dodges.dodges>=2&&dodges.attempts===0)
    const row={config,ok,fail,dodges}
    if(target===5){
      row.slower=play(config,delayed)
      assert.equal(row.slower.status,'won',JSON.stringify(config))
      const d=durations[pattern]??={min:Infinity,max:0,withDelay:0}
      d.min=Math.min(d.min,ok.time);d.max=Math.max(d.max,ok.time)
      d.withDelay=Math.max(d.withDelay,row.slower.time)
    }
    rows.push(row)
  }
  for(const pattern of Object.keys(durations)){
    const config={...base,pattern}
    examples[pattern]={config,success:play(config,makeDriver(config),true),idle:play(config,idle,true),noReturn:play(config,noReturn,true)}
  }
  return {synthetic:true,humanEvidence:false,combinations:rows.length,wins:rows.filter(r=>r.ok.status==='won').length,
    idleLosses:rows.filter(r=>r.fail.status==='lost').length,noReturnLosses:rows.filter(r=>r.dodges.status==='lost').length,
    delayedFiveWins:rows.filter(r=>r.slower?.status==='won').length,durations,
    allInputsAndResults:digest(JSON.stringify(rows)),examples}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const file=new URL('../evidence/matrix.json',import.meta.url)
  const report={engineSha256:digest(await readFile(new URL('../index.mjs',import.meta.url))),...matrix()}
  if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(report,null,2)+'\n')
  else assert.deepEqual(JSON.parse(await readFile(file,'utf8')),report)
  const {wins,idleLosses,noReturnLosses,delayedFiveWins,durations}=report
  console.log({wins,idleLosses,noReturnLosses,delayedFiveWins,durations})
}
