// N. Optional targeted P1 replay is independent of the adaptive win controller and full M result.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {route,before,stable} from './wiring.mjs'
import {mounted} from './player.mjs'
import {engines,patterns,feels,configs,blind,outcome,limit} from './stage.mjs'

const args=process.argv.slice(2)
if(args.some(x=>!['--record','--mount-only','--strict','--p1'].includes(x)))throw Error('参数不支持')
const targeted=args.includes('--p1')
const start=Date.now()
const sessions=[],timing=[],rotation={},convoy=[]
if(!targeted){
  if(!args.includes('--mount-only'))await import('./run.mjs')
  const {dispatchCase}=await import('./dispatch.mjs')
  const {solveCases}=await import('./deduce.mjs')
  for(const engine of engines)for(const pattern of patterns){
    const config={...configs(engine,pattern).next().value,difficulty:'hard',feel:'weight'}
    const {tape,end}=engine==='dispatch'?dispatchCase(config):solveCases(config)
    for(const mode of ['keyboard','pad']){
      const {mode:state,...finished}=mounted(config,mode,tape,end.tick)
      assert.deepEqual(finished,end)
      assert.equal(state,'won')
      sessions.push({engine,pattern,mode,...outcome(finished)})
    }
  }
  for(const c of configs('dispatch','sweep')){
    const group=rotation[c.difficulty]??={n:0,won:0,perfect:0}
    const s=blind(c,'rotate')
    group.n++
    if(s.status==='won'){
      group.won++
      if(!s.misses)group.perfect++
    }
  }
  console.log('播放器逐字段复演',sessions.length,'场')
  console.log('右移确认循环',JSON.stringify(rotation))
}

// A full fixed-loop sweep uses the M schedule unchanged. The mounted pair holds each key for three
// frames, so the raw-frame comparison and button paths remain separate observations.
const stats={n:0,won:0,lost:0,playing:0,byDifficulty:{}}
for(const c of configs('dispatch','switch')){
  const s=blind(c,'convoy')
  const group=stats.byDifficulty[c.difficulty]??={n:0,won:0,lost:0,playing:0}
  assert.ok(['won','lost','playing'].includes(s.status))
  for(const view of [stats,group]){view.n++;view[s.status]++}
}
const intent={baseline:[[0,'left'],[6,'action']],fast:[[0,'left'],[6,'action'],[12,'right']],
  slow:[[0,'left'],[6,'action'],[18,'right']],repeat:[[0,'left'],[6,'action'],[12,'action']]}
function trial(c,mode,name){
  const tape=intent[name],trace=[]
  const end=mounted(c,mode,tape,54,3,trace)
  const received=trace.filter(x=>x[1]!=='release').map(([t,k])=>[t,k])
  const same=JSON.stringify(received)===JSON.stringify(tape)
  const count=name==='repeat'?2:1
  const delivered=end.dispatches===count&&end.lanes[0].assigned===count
  const cause=!same?'beforeScene':!delivered?'afterSceneInput':'effective'
  return {cause,dispatches:end.dispatches,assigned:end.lanes.map(l=>l.assigned),event:end.event,trace}
}
for(const mode of ['keyboard','pad']){
  const config={...configs('dispatch','switch').next().value,difficulty:'hard',feel:'weight'}
  const tape=[],keys=[]
  for(let t=0;t<limit;t+=360)tape.push([t,t?'right':'left'],[t+18,t?'down':'action'],[t+36,t?'down':'action'])
  const s=mounted(config,mode,tape,limit,3,keys)
  const seen=keys.filter(x=>x[1]!=='release').map(([t,k])=>[t,k])
  const through=JSON.stringify(seen)===JSON.stringify(tape.filter(([t])=>t<s.tick))
  convoy.push({mode,config,...outcome(s),through,seen})
  for(const feel of feels){
    const c={...config,feel}
    const trials=Object.fromEntries(Object.keys(intent).map(key=>[key,trial(c,mode,key)]))
    timing.push({mode,feel,trials})
  }
}
stable()
const issues=[]
if(stats.playing||convoy.some(r=>r.status==='playing'||!r.through))issues.push('固定循环未完成或未按时送达，保留待查')
if(stats.won/stats.n>=.8)issues.push('固定循环胜率达到 80%')
else if(stats.won/stats.n>=.2)issues.push('固定循环胜率达到 20%')
if(convoy.some(r=>r.status==='won'))issues.push('挂载样例仍可用固定循环通关')
if(timing.some(r=>Object.values(r.trials).some(t=>t.cause==='beforeScene')))issues.push('按键在送到场景前改变')
if(timing.some(r=>Object.values(r.trials).some(t=>t.cause==='afterSceneInput')))issues.push('场景收齐按键，派艇数量或目的岛有误')
console.log('装箱固定循环',JSON.stringify(stats))
console.log('播放器固定装箱循环',JSON.stringify(convoy.map(({config,seen,...r})=>r)))
console.table(timing.map(({mode,feel,trials})=>({mode,feel,
  ...Object.fromEntries(Object.entries(trials).map(([k,v])=>[k,v.dispatches])),
  different:Object.entries(trials).filter(([,v])=>v.cause!=='effective').map(([k,v])=>k+' '+v.cause).join(', ')})))
for(const issue of issues)console.log('P1 复核',issue)
const report={synthetic:true,environment:'Node EventTarget, 60 Hz, no layout or pixels',
  started:new Date(start).toISOString(),node:process.version,route,sha256:before,
  targeted,stats,intent,issues,sessions,rotation,convoy,timing}
if(args.includes('--record')){
  const file='n-mounted-'+report.started.replace(/[-:.]/g,'')+'.json'
  writeFileSync(new URL(file,import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  console.error('已记录 '+file)
}
if((targeted||args.includes('--strict'))&&issues.length)process.exitCode=1
