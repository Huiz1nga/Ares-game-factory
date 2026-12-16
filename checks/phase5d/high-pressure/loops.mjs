// 单次连续输入。普通版与进阶版共享同一段动作，再单独检验主动看盘和中途补救。
import assert from 'node:assert/strict'
import {factory,common,hashes,append,check,replay,dt,inputs,mask,limit,grid,broader,patterns,evidence,tally} from './shared.mjs'
import {makeDriver as specialize} from '../../../production/goals/tests/replay.mjs'
const catalog='aim circuit collect deck deduce dispatch drive duel fly idle jump logic merge pulse quest settle sport stealth story survive tactics traverse workshop'.split(' ')
const engines=['deck','idle','workshop']
const files=[...common,'./loops.mjs','../../../production/goals/tests/replay.mjs',
  ...catalog.map(name=>'../../../production/forge/'+name+'/index.mjs'),
  ...engines.map(name=>'../../../production/forge/'+name+'/tests/replay.mjs')]
const make=async engine=>factory((await import('../../../production/forge/'+engine+'/index.mjs')).createScene)

const command=(name,t,gap)=>name==='idle'?0:name==='hold'?16:name==='tap'?t%gap===0?16:0:
  t%gap?0:t%(2*gap)===0?2:16
function screening(create,engine){
  const result={}
  for(const pattern of patterns){
    const config={engine,pattern,world:'ink',feel:'flow',seed:42,difficulty:'normal',target:5}
    const checks=result[pattern]={}
    for(const name of ['hold','tap','rotate']){
      const g=create(config)
      for(let t=0;t<limit;t++)g.step(dt,inputs[command(name,t,18)])
      const {status,score}=g.snapshot()
      checks[name]={status,score}
    }
  }
  return result
}
const end=s=>({status:s.status,score:s.score})
const add=(q,k,s)=>{(q[k]??=tally())[s.status]++}
function play(create,c,mode,driver,gap=18,verify=false){
  const g=create(c),initial=g.snapshot(),tape=[]
  let s=initial,t=0,r=0,intervention=null
  while(s.status==='playing'&&t<limit){
    const manual=mode==='driver'||mode==='rescue'&&s.score>0
    if(mode==='rescue'&&manual)intervention??=t
    let key,span
    if(manual){
      key=mask(driver(s,t));span=1
    }else{
      key=command(mode,r,gap);span=1
      if(intervention===null&&s.score>0){
        if(mode==='pause'){
          intervention=t
          for(let i=0;i<30;i++)g.step(dt,inputs[0])
          s=g.snapshot();t+=30;continue
        }
        if(mode==='reverse'&&key===2){key=1;intervention=t}
        if(mode==='miss'&&key===16){key=0;intervention=t}
      }
      if(key===0&&r%gap!==0)span=Math.min(gap-r%gap,limit-t)
      r+=span
    }
    for(let n=0;n<span;n++){
      if(verify)append(tape,key)
      g.step(dt,inputs[key])
    }
    t+=span
    s=g.snapshot()
  }
  if(verify)check(create,c,s,tape,initial)
  const result={...end(s),intervention}
  if(s.goal)Object.assign(result,{goal:s.goal.progress,base:s.goal.baseStatus})
  if(verify&&mode==='rotate'){
    const advanced=replay(create({...c,challenge:'decision'}),tape)
    assert.equal(advanced.score,s.score)
    assert.equal(advanced.goal.baseStatus,s.status)
    const {goal,hint,status,...actual}=advanced,{hint:oldHint,status:oldStatus,...original}=s
    assert.deepEqual(actual,original)
    result.advanced={...end(advanced),goal:goal.progress,base:goal.baseStatus}
  }
  return result
}
async function series(engine,configs){
  const create=await make(engine)
  const {makeDriver}=await import('../../../production/forge/'+engine+'/tests/replay.mjs')
  const groups={},rows=[]
  for(const c of configs){
    const goal={...c,challenge:'decision'}
    const rotate=play(create,c,'rotate',null,18,true)
    const trials={old:play(create,c,'driver',makeDriver(c),18,true),rotate,
      advanced:rotate.advanced,specialist:play(create,goal,'driver',specialize(goal),18,true),
      rescue:play(create,goal,'rescue',specialize(goal),18,true)}
    delete rotate.advanced
    for(const mode of ['idle','tap','hold','pause','reverse','miss'])trials[mode]=play(create,c,mode)
    for(const gap of [12,24,30])trials['gap'+gap]=play(create,c,'rotate',null,gap)
    const group=groups[c.pattern]??={n:0,counts:{},triggered:{}}
    group.n++
    for(const [mode,r] of Object.entries(trials)){
      add(group.counts,mode,r)
      if(r.intervention!=null)add(group.triggered,mode,r)
    }
    rows.push({c,trials})
  }
  return {groups,rows}
}
async function run(){
  const source=await hashes(files)
  const first={},results={}
  for(const name of catalog)first[name]=screening(await make(name),name)
  const candidates=catalog.filter(name=>patterns.every(p=>first[name][p].rotate.status==='won'))
  console.log('公开入口右、确认循环三个分支全过',candidates)
  for(const engine of engines){
    const stress=await series(engine,grid(engine))
    const broaderRuns=await series(engine,broader(engine,8))
    results[engine]={stress,broaderRuns}
    for(const [tab,r] of Object.entries(results[engine]))for(const [p,g] of Object.entries(r.groups)){
      console.log(tab,engine,p,g.n,Object.entries(g.counts).map(([k,v])=>k+'='+v.won).join(' '))
    }
  }
  assert.deepEqual(source,await hashes(files))
  await evidence('loops.json',{synthetic:true,humanEvidence:false,hz:60,limit,source,first,candidates,results})
}
await run()
