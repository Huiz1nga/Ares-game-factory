// 可选的本地迁移检验。只对造场现有四个模块注入五键。六个 HTML 均不依赖这些模块。
// 在本目录执行 node bridge.mjs。随平台改动出现断言失败时，先复核组件版本。
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createScene as pulse } from '../../../production/forge/pulse/index.mjs'
import { createScene as jump } from '../../../production/forge/jump/index.mjs'
import { createScene as dispatch } from '../../../production/forge/dispatch/index.mjs'
import { createHarvest } from '../../../production/forge/harvest/index.mjs'

const hashes=Object.fromEntries(['pulse','jump','dispatch','harvest'].map(id=>[id,createHash('sha256')
  .update(readFileSync(new URL('../../../production/forge/'+id+'/index.mjs',import.meta.url))).digest('hex')]))
const tick=(scene,input={})=>scene.step(1/60,{action:false,left:false,right:false,up:false,down:false,...input})
const rounds=24
const configs=Array.from({length:rounds},(_,i)=>({
  world:['ink','dusk','alpine','neon'][i%4],
  target:[3,5,7][i%3],seed:1+((i*379+73)%9999),difficulty:'normal'
}))

function strike(config,feel,offset){
  const scene=pulse({...config,feel,engine:'pulse',pattern:'pulse'})
  const start=scene.snapshot().next.start
  for(let n=1;n<=start+offset;n++)tick(scene,{action:n===start+offset})
  const v=scene.snapshot()
  assert.equal(v.hits+v.misses,1)
  return {start,hit:v.hits===1,reason:v.last,early:v.earlyTicks,late:v.lateTicks}
}
function walk(config,feel,after){
  const scene=jump({...config,feel,engine:'jump',pattern:'sweep'})
  let grounded=scene.snapshot().grounded
  for(let i=0;grounded&&i<120;i++){
    tick(scene,{right:true})
    grounded=scene.snapshot().grounded
  }
  assert.ok(!grounded)
  for(let i=1;i<=after;i++)tick(scene,{right:true,action:i===after})
  const v=scene.snapshot()
  return {after,jumps:v.jumps,kind:v.jumpKind}
}
function pull(difficulty,hold){
  const scene=createHarvest({difficulty,target:3})
  let failureTick=null
  for(let n=1;n<=160;n++){
    tick(scene,{action:n<=hold})
    if(failureTick===null&&scene.snapshot().failures)failureTick=n
  }
  const v=scene.snapshot()
  return {hold,failureTick,progressMs:v.tension.progressMs,failures:v.failures}
}
function deliver(config,feel,later){
  const scene=dispatch({...config,feel,engine:'dispatch',pattern:'sweep'})
  const start=scene.snapshot(), job=start.lanes.find(lane=>lane.need===2)
  // 由公开剩余工作秒数、航程、截止帧推第二艇最迟出港帧。发令和到岗当帧均算一次。
  const second=job.due-Math.ceil(job.workSeconds*60)-start.flight+2
  assert.ok(second>start.travel+3)
  for(let n=1;n<=job.due;n++){
    tick(scene,{left:n===1&&job.id<start.selected,right:n===1&&job.id>start.selected,
      action:n===second-2||n===second+later})
  }
  const v=scene.snapshot()
  assert.equal(v.dispatches,2)
  assert.equal(v.score+v.misses,1)
  return {due:job.due,cost:job.cost,flight:start.flight,first:second-2,second:second+later,score:v.score,misses:v.misses}
}
const evidence={hashes,configCount:rounds,configs:'seed=1+((i*379+73)%9999), i=0..23, world=i%4, target=i%3, normal'}
for(const cfg of configs){
  const a=[-7,8].map(d=>[strike(cfg,'flow',d),strike(cfg,'weight',d)])
  assert.deepEqual(a.map(row=>row.map(x=>x.hit)),[[true,false],[false,true]])
  assert(a.flat().every(x=>x.start===a[0][0].start))
  const b=[6,7,8,9].map(n=>[walk(cfg,'flow',n),walk(cfg,'snap',n)])
  assert.deepEqual(b.map(row=>row.map(x=>x.jumps)),[[1,1],[1,0],[1,0],[0,0]])
  const c=['flow','snap','weight'].map(feel=>[deliver(cfg,feel,0),deliver(cfg,feel,1)])
  assert.deepEqual(c.map(row=>row.map(x=>x.score)),[[1,0],[1,0],[1,0]])
  if(cfg===configs[0])evidence.first={cfg,pulse:a,jump:b,dispatch:c}
}
evidence.harvest=['easy','normal','hard'].map(difficulty=>{
  const trials=[80,81,87].map(frames=>pull(difficulty,frames))
  assert.deepEqual(trials.map(x=>x.failureTick),[null,87,87])
  assert.deepEqual(trials.map(x=>x.progressMs),[729.167,0,0])
  return {difficulty,trials}
})
evidence.traces={pulse:4*rounds,jump:8*rounds,dispatch:6*rounds,harvest:9}
evidence.total=Object.values(evidence.traces).reduce((a,b)=>a+b,0)
if (process.argv.includes('--check')){
  assert.deepEqual(evidence, JSON.parse(readFileSync(new URL('bridge.json',import.meta.url),'utf8')))
  console.log(evidence.total,'条合成输入核对通过，四份本地文件哈希与采样时一致')
}else console.log(JSON.stringify(evidence,null,2))
