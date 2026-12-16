import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createScene} from '../../../production/forge/survive/index.mjs'
import {steer} from '../../../production/forge/survive/tests/replay.mjs'
import {makeDriver} from './driver.mjs'
import {grid,broader,dt,limit,mask,inputs,append,check,factory,hashes,common,evidence,tally,replay} from './shared.mjs'

export const make=factory(createScene)
export const modes=['old','oldMove','oldDash','guide','freeze','stall','wrong','slip','block','hit','stranded','noDash','noMove','idle','hold']
const defects=['freeze','stall','wrong','slip','block','hit','stranded']
const files=[...common,'./survival.mjs','./driver.mjs','../../../production/forge/survive/index.mjs',
  '../../../production/forge/survive/tests/replay.mjs']
const round=n=>Math.round(n*1000)/1000

// 所有干预都只改变当下按键。先按原输入走到首次挡伤或首次掉心时，观察者从开局已同步看画面。
// inv 与剩余秒数只在动作之后用于记录损伤成因，控制器不接收这些诊断信息。
export function run(c,mode,full=false){
  assert.ok(modes.includes(mode))
  const scene=make(c),initial=scene.snapshot(),driver=makeDriver(),old=steer(c)
  let s=initial,t=0,trigger=null,resume=null,paused=0
  const tape=[],events=[]
  const start=()=>{trigger??={tick:t,score:s.score,hp:s.hp,shield:s.shield}}
  const limited=(condition,duration)=>{
    if(condition)start()
    if(trigger&&t-trigger.tick>=duration)resume??=t
    return trigger!==null&&resume===null
  }
  while(t<limit&&s.status==='playing'){
    const before=s
    let key=mode==='old'?mask(old(s,t)):mask(driver(s,t))
    if(mode==='oldMove')key=(mask(old(s,t))&15)|(key&16)
    if(mode==='oldDash')key=(key&15)|(mask(old(s,t))&16)
    if(mode==='block'||mode==='hit'){
      if(mode==='block'?s.blocks>0:s.hits>0){start();resume??=t}
      else key=mask(old(s,t))
    }
    if(mode==='freeze'&&!trigger&&s.score>0){
      start()
      for(let f=0;f<60;f++){scene.step(0,inputs[0]);paused++}
      assert.deepEqual(scene.snapshot(),before);resume=t
    }
    if(mode==='stall'&&limited(s.score>0,30))key=0
    if(mode==='wrong'&&limited(s.score>=2,18))key=(key&5)<<1|(key&10)>>1
    if(mode==='slip'&&limited(key&16,24))key&=15
    if(mode==='stranded'&&s.score>0){
      start()
      if(s.hits===0)key=0
      else resume??=t
    }
    if(mode==='noDash')key&=15
    if(mode==='noMove')key&=16
    if(mode==='idle')key=0
    if(mode==='hold')key=16
    if(full)append(tape,key)
    scene.step(dt,inputs[key]);s=scene.snapshot();t++
    if(full&&s.serial!==before.serial){
      const event={t,type:s.event,score:s.score,hp:s.hp,shield:s.shield}
      if(s.hits>before.hits||s.blocks>before.blocks){
        const dist=before.foes.filter(e=>e.state!=='arrive'&&e.state!=='stun')
          .map(e=>Math.hypot(e.x-before.x,e.y-before.y))
        event.near100=dist.filter(d=>d<=100).length
        event.beforeInv=round(before.inv)
        event.beforeCooldown=round(before.cooldown)
        event.protectionEndsNow=before.inv>0&&before.inv<=dt
        event.input=key
      }
      events.push(event)
    }
  }
  const {status,score,hp,shield,gold,wind,hits,blocks,dashes,dodges}=s
  const out={status,score,t,hp,shield,gold,wind,hits,blocks,dashes,dodges}
  if(defects.includes(mode))Object.assign(out,{trigger,resume,paused})
  if(full){
    Object.assign(out,{events,tape,...check(make,c,s,tape,initial)})
    if(mode==='old'||mode==='guide'){
      const sameDuration={}
      for(const [name,fn] of [['idle',()=>0],['hold',()=>16],['actionTiming',v=>v&16]]){
        const r=replay(make(c),tape,fn)
        sameDuration[name]={status:r.status,score:r.score}
      }
      out.sameDuration=sameDuration
      out.playable=status==='won'&&score===c.target&&sameDuration.idle.score<c.target&&sameDuration.hold.score<c.target
    }
  }
  return out
}

function sample(c,full){
  const results={}
  for(const mode of modes)results[mode]=run(c,mode,full)
  const {guide,freeze,old}=results
  for(const field of ['status','t','hp','score','hits','dashes','blocks'])assert.equal(freeze[field],guide[field])
  if(full){
    assert.deepEqual(guide.tape,freeze.tape)
    assert.equal(guide.finalHash,freeze.finalHash)
    for(const mode of ['block','hit']){
      const next=results[mode],n=next.trigger?.tick
      if(n==null)continue
      const expand=r=>r.tape.flatMap(([k,m])=>Array(m).fill(k)).slice(0,n)
      assert.deepEqual(expand(next),expand(old))
    }
  }
  return {c,results}
}
function counts(rows){
  const byMode={},pairs={rescued:0,regressed:0,bothLost:0,bothWon:0}
  for(const {results} of rows){
    const a=results.old.status==='won',b=results.guide.status==='won'
    pairs[a?b?'bothWon':'regressed':b?'rescued':'bothLost']++
    for(const [mode,r] of Object.entries(results)){
      const q=byMode[mode]??={...tally(),triggered:0,wonAfterTrigger:0}
      q[r.status]++
      if(r.trigger!=null){
        q.triggered++
        if(r.resume!=null&&r.status==='won')q.wonAfterTrigger++
      }
    }
  }
  return {n:rows.length,pairs,byMode}
}
export async function generate(){
  const source=await hashes(files)
  const rows=Array.from(grid('survive'),c=>sample(c,true))
  // 四景只改变绘制。逐一核对，不能用换景重复夸大独立输入证据。
  const seen=new Map()
  for(const {c,results} of rows){
    const id=[c.pattern,c.feel,c.target,c.seed,c.difficulty].join('/')
    if(seen.has(id))assert.deepEqual(results,seen.get(id))
    else seen.set(id,results)
  }
  const failed=rows.filter(r=>!r.results.old.playable)
  const publicGrid={summary:counts(rows),distinct:seen.size,oldFailures:counts(failed),rows}
  const other=Array.from(broader('survive',32),c=>sample(c,false))
  const groups={}
  for(const row of other){
    const {difficulty,pattern}=row.c
    for(const name of [difficulty,difficulty+'.'+pattern])(groups[name]??=[]).push(row)
  }
  const expansion={summary:counts(other),groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,counts(v)])),
    // 保留所有非预期败局，零操作等故意负控只给分组计数。
    issues:other.flatMap(({c,results})=>{
      const bad=Object.fromEntries(Object.entries(results).filter(([k,v])=>!['idle','hold','noDash','noMove'].includes(k)&&v.status!=='won'))
      return Object.keys(bad).length?[{c,bad}]:[]
    })}
  assert.deepEqual(await hashes(files),source)
  return {synthetic:true,humanEvidence:false,hz:60,source,publicGrid,expansion}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const result=await generate()
  await evidence('survival.json',result)
  const {summary,distinct,oldFailures}=result.publicGrid
  console.log('公开压力格',summary.n,'去重',distinct,summary.pairs)
  console.log('旧失利格',oldFailures)
  for(const [name,r] of Object.entries(result.expansion.groups))console.log(name,r.n,r.pairs)
}
