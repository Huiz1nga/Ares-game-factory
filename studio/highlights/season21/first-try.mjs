// 接手后 0 到 60 步开始操作的完整扫描。终点统一，含不操作和按错的原局对照。
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {decorate} from '../../forge/finish.mjs'
import {batonKit} from '../portable/baton.mjs'
import {clips} from './manifest.mjs'
import {tapes} from './takes.mjs'
import {goals,visible} from './goals.mjs'
import {read,base,expand,decode,digest} from './choreography.mjs'
const kit=batonKit(),rows=[]
for(const [i,c] of clips.entries()){
  const {config,id,engine}=c,goal=goals[i]
  const {createScene}=await import('../../../production/forge/'+engine+'/index.mjs')
  const make=decorate(createScene,true)
  const {lead,main,other,cut:[,h,,last]}=tapes[i]
  const point=kit.seal(make,config,lead,54),duration=last-h
  function trial(runs,detail=false){
    const {scene,s}=kit.open(make,config,point)
    const keys=expand(runs)
    assert.equal(keys.length,duration)
    let success=null,miss=null
    const hashes=[]
    for(const [j,key] of keys.entries()){
      scene.step(1/60,decode(key))
      const snap=scene.snapshot()
      if(detail)hashes.push(digest(snap))
      if(success===null&&miss===null){
        if(goal.test(snap,s))success=h+j+1
        else if(goal.miss(snap,s)||snap.status==='lost')miss=h+j+1
      }
    }
    const end=scene.snapshot()
    return {success,miss,status:end.status,...visible[engine](end),...(detail?{runs,endHash:digest(end),traceHash:digest(hashes)}:{})}
  }
  const win=trial(main,true),counter=trial(other,true),idle=trial([[0,duration]],true)
  const proof=read('choices.json')[i]
  assert.deepEqual([win.endHash,counter.endHash],[proof.endHash,proof.altHash])
  assert.ok(win.success&&counter.miss&&!counter.success&&!idle.success)
  assert.notEqual(win.endHash,idle.endHash)
  assert.equal(idle.status,'playing')
  assert.equal(kit.seal(make,config,[[0,h]]),null)
  const first=main[0][1]
  function vary(d){
    const path=structuredClone(main)
    path[0][1]=d
    path.at(-1)[1]+=first-d
    return trial(path.filter(([,n])=>n>0))
  }
  const sweep=Array.from({length:61},(_,d)=>({d,...vary(d)}))
  const hits=sweep.filter(r=>r.success).map(r=>r.d)
  assert.ok(hits.includes(first)&&hits.length>=10)
  const intervals=[]
  for(const tick of hits){
    if(intervals.at(-1)?.[1]===tick-1)intervals.at(-1)[1]=tick
    else intervals.push([tick,tick])
  }
  const failed=sweep.filter(r=>!r.success)
  const stagger=[]
  if(engine==='sport')for(let n=1;n<=6;n++){
    const r=trial([[0,first-n],[2,n],...main.slice(1)])
    assert.ok(r.success)
    stagger.push({directionEarlyBy:n,hit:r.success})
  }
  const blank=make(config)
  for(let t=0;t<last;t++)blank.step(1/60,decode(0))
  const startIdle={status:blank.snapshot().status,...visible[engine](blank.snapshot()),hash:digest(blank.snapshot())}
  assert.equal(startIdle.score,0)
  rows.push({id,goal:goal.title,startHash:proof.startHash,first,win,counter,idle,startIdle,attempts:sweep.length,passed:hits.length,intervals,failed,stagger})
  console.log(id,'接手后等待 0–60 步',hits.length,'/ 61，成功窗口',intervals,'不按键',idle.reason??idle.last??idle.event)
}
const result={synthetic:true,humanEvidence:false,rows}
if(process.argv.includes('--record'))writeFileSync(base('first-try.json'),JSON.stringify(result,null,2)+'\n')
else assert.deepEqual(result,read('first-try.json'))
