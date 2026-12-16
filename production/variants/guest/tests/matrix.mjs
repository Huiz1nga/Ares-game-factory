import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {kinds,scenes,config,exercise,replay} from './cases.mjs'
import {wrapGuest} from '../index.mjs'
import {wrapGoal} from '../../../goals/index.mjs'
import {wrapBudget} from '../../budget/index.mjs'
import {withConsequence} from '../../consequence/index.mjs'
import {advanceClock,clockRate} from '../../../../studio/forge/runtime.mjs'
const seeds=[1,3333,6667,9999],worlds=['dusk','neon','ink','alpine']
const difficulties=['easy','normal','hard'],feels=['snap','flow','weight'],targets=[3,5,7]
const groups={},beyond=[],readClock=[],timeouts=[]
function tally(obj,k){obj[k]=(obj[k]||0)+1}
function clean(s){
  const {hint,goal,...rest}=s
  return rest
}
function sample(c){
  const {challenge,...plain}=c,base=scenes[c.engine],g=groups[c.engine]
  const {scene,runs,end}=exercise(c,{inspect(s){
    assert.ok(s.hint&&s.goal.progress&&s.goal.summary)
    assert.ok(!s.goal.progress.includes('至少还需'),'误报预算不足')
    assert.equal(s.goal.complete,s.status==='won')
  }})
  tally(g,end.status)
  if(end.status!=='won')beyond.push({c,hint:end.hint,goal:end.goal})
  scene.reset()
  assert.deepEqual(replay(scene,runs),end)
  tally(g,'repeated')
  const native=c.engine==='story'?withConsequence(base)(plain):wrapBudget(base)({...plain,challenge:'budget'})
  assert.deepEqual(clean(replay(native,runs)),clean(end))
  tally(g,'matching')
  for(const cfg of [plain,{...plain,challenge:'decision'}]){
    const factory=wrapGoal(base)
    const ref=replay(factory(cfg),runs)
    assert.deepEqual(replay(wrapGuest(factory)(cfg),runs),ref)
    assert.deepEqual(replay(wrapGoal(wrapGuest(base))(cfg),runs),ref)
    tally(g,cfg.challenge||'ordinary')
  }
  const bad=exercise(c,{mistake:true})
  tally(g,'mistake'+bad.end.status)
  const raw=replay(base(plain),bad.runs)
  assert.equal(raw.status,bad.end.goal.baseStatus)
  if(c.engine!=='story'){
    assert.equal(raw.status,'won')
    assert.equal(bad.end.status,'lost')
    assert.ok(bad.end.budget.over>0)
    assert.match(bad.end.hint,/超出/)
    if(c.engine==='settle'){
      // 奇数目标可能在最后一座公园前就够分，不能把这种对照算成同布局。
      tally(g,end.tiles.every((v,i)=>v===bad.end.tiles[i])?'sameTiles':'earlyTownWin')
      assert.deepEqual(bad.end.tiles,raw.tiles)
    }
  }
}
for(const engine of kinds){
  groups[engine]={}
  for(const [i,difficulty] of difficulties.entries())for(const [j,feel] of feels.entries())
    for(const [k,target] of targets.entries())for(const [p,seed] of seeds.entries())
      sample(config(engine,{difficulty,feel,target,seed,world:worlds[(i+j+k+p)%4]}))
  console.log(engine,groups[engine])
}
// 真时钟使用播放器的倍率和固定步长。仅测同等输入下是否额外扣时。
for(const engine of kinds)for(const tempo of ['steady','quick','relaxed','think','watch','strike']){
  const c=config(engine,{target:3,difficulty:'hard',tempo})
  const {challenge,...base}=c
  const a=scenes[engine](base),b=wrapGuest(scenes[engine])(c)
  let debt=0,steps=0
  for(let i=0;i<600;i++)debt=advanceClock(debt,clockRate(c,false,0)/60,dt=>{
    a.step(dt,{});b.step(dt,{});steps++
  })
  const left=a.snapshot(),right=b.snapshot()
  assert.equal(left.remaining,right.remaining)
  assert.equal(left.time,right.time)
  assert.equal(right.score,0)
  assert.ok(!right.goal.complete)
  readClock.push([engine,tempo,steps,left.remaining===undefined?null:Number(left.remaining.toFixed(2))])
}
// 等待期间不调用暂停，开局读 5/10 秒之后触点每次间隔至少 1.5 秒，再用同一串输入核对普通版。
for(const engine of ['workshop','settle'])for(const wait of [300,600]){
  const row={engine,read:wait/60,won:0,lost:0,failed:[]}
  for(const target of targets)for(const feel of feels)for(let i=0;i<13;i++){
    const seed=1+Math.floor((i+.5)*9999/13)
    const c=config(engine,{world:'dusk',difficulty:'hard',target,feel,seed})
    const {end,runs}=exercise(c,{wait,gap:90})
    const {challenge,...plain}=c
    const ordinary=replay(scenes[engine](plain),runs)
    assert.equal(end.goal.baseStatus,ordinary.status)
    assert.equal(end.status,ordinary.status)
    assert.equal(end.score,ordinary.score)
    assert.equal(end.remaining,ordinary.remaining)
    if(end.status==='lost')row.failed.push({target,feel,seed,score:end.score,hint:end.hint})
    row[end.status]++
    if(end.status==='won')row.minLeft=Math.min(row.minLeft??Infinity,Number(end.remaining.toFixed(2)))
  }
  timeouts.push(row)
  console.log(engine,row.read,row.won,row.lost,row.minLeft)
}
const hash=v=>createHash('sha256').update(v).digest('hex')
const sources=Object.fromEntries(['../index.mjs','../../../goals/index.mjs','../../budget/index.mjs','../../consequence/index.mjs',
  ...kinds.map(k=>'../../../forge/'+k+'/index.mjs'),'../../../../studio/forge/gestures/index.mjs','../../../../studio/forge/runtime.mjs']
  .map(p=>[p,hash(readFileSync(new URL(p,import.meta.url),'utf8').replace(/\r\n/g,'\n'))]))
const data=JSON.stringify({sources,seeds,worlds,difficulties,feels,targets,groups,beyond,readClock,timeouts},null,2)+'\n'
const out=new URL('../matrix.json',import.meta.url)
if(process.argv.includes('--save'))writeFileSync(out,data,{flag:'wx'})
else assert.equal(hash(readFileSync(out,'utf8').replace(/\r\n/g,'\n')),hash(data),'矩阵或源码有变，请复核')
assert.deepEqual(beyond,[])
