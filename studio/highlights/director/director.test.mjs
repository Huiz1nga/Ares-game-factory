import test from 'node:test'
import assert from 'node:assert/strict'
import {replayTrace,selectHighlight,assessCut,arrangeHighlights,discreteChange,direct} from './index.mjs'

// 仅用于规则单测的合成快照；真实轨迹对照见 compare.mjs。
function drive(n=520,scoreAt=[100,280]){
  const masks=Array.from({length:n},(_,i)=>Math.floor(i/40)%2?1:2)
  const states=Array.from({length:n+1},(_,t)=>({
    status:'playing',score:scoreAt.filter(v=>t>=v).length,distance:t*.4,offset:.2,roadLimit:4,
    curvature:Math.floor(t/80)%2?.008:-.008,offRoad:false,boost:0,
  }))
  return {engine:'drive',states,masks}
}
const cut={firstTick:0,lastTick:328}
const game=()=>{let i=0;const tr=drive();return {step(){i++},snapshot(){return tr.states[i]}}}

test('无输入、对消按键、零分、纯计分、无运动全部淘汰',()=>{
  for(const m of [0,3,4]){
    const t=drive();t.masks.fill(m)
    assert.equal(selectHighlight(t).ok,false)
  }
  assert.equal(selectHighlight(drive(420,[])).ok,false)
  const onlyScore=drive()
  for(const s of onlyScore.states)s.curvature=0
  assert.ok(assessCut(onlyScore,cut).reject.includes('action'))
  const frozen=drive()
  for(const s of frozen.states)s.distance=0
  assert.ok(assessCut(frozen,cut).reject.includes('input'))
})

test('时长含首尾，接受 90 或 240 帧，拒绝错相位和虚报帧数',()=>{
  for(const frames of [89,90,240,241]){
    const c=assessCut(drive(),{firstTick:1,lastTick:1+2*(frames-1),frames,stride:2})
    assert.equal(c.ok,frames===90||frames===240)
    assert.equal(c.cut.phase,1)
  }
  for(const c of [{...cut,stride:1},{...cut,frames:99},{...cut,lastTick:327},{...cut,firstTick:-1}]){
    assert.ok(assessCut(drive(),c).reject.includes('range'))
  }
  assert.equal(selectHighlight(drive(120)).ok,false)
})

test('仍有输入但将结束、尾帧获胜、末次增分贴尾均不入选',()=>{
  const t=drive()
  t.states[328].status='won'
  assert.ok(assessCut(t,cut).reject.includes('terminal'))
  assert.ok(assessCut(drive(345),cut).reject.includes('tail'))
  assert.ok(assessCut(drive(346),cut).ok)
  assert.ok(assessCut(drive(520,[311]),cut).reject.includes('feedback'))
  assert.equal(selectHighlight(drive(520,[516])).ok,false)
  assert.equal(selectHighlight(drive(520,[0])).ok,false)
})

test('改向按过弯计算，点按频率不影响分数，出界后实际回归才算脱险',()=>{
  const t=drive()
  t.masks=t.masks.map((_,i)=>i%2+1)
  const plain=assessCut(t,cut)
  assert.equal(plain.metrics.turns,4)
  assert.equal(plain.metrics.escapes,0)
  for(let i=140;i<174;i++)t.states[i].offRoad=true
  const rescue=assessCut(t,cut)
  assert.equal(rescue.metrics.escapes,1)
  assert.ok(rescue.rating>plain.rating)
  assert.equal(assessCut(t,{firstTick:150,lastTick:356}).metrics.escapes,0)
  t.states[325].offRoad=true
  assert.ok(assessCut(t,cut).reject.includes('aftermath'))
})

test('接手必须带分，有后续有效输入并避开无操作空间的状态',()=>{
  const t=drive()
  const a=selectHighlight(t)
  assert.ok(a.takeover.score>0&&a.takeover.remainingTicks>=36)
  assert.equal(a.takeover.frame*2+a.cut.firstTick,a.takeover.tick)
  assert.equal(a.takeover.seconds,a.takeover.frame/30)
  t.masks.fill(0,60)
  assert.equal(selectHighlight(t).ok,false)
  const risky=drive()
  for(const s of risky.states)s.offRoad=true
  assert.ok(assessCut(risky,cut).reject.includes('takeover'))
})

test('显式拒绝非法区间、超长和未知快照，复制可变状态',()=>{
  const run=runs=>replayTrace({config:{engine:'drive'},createScene:game,runs})
  for(const bad of [[[32,1]],[[-1,1]],[[1,0]],[[1,1.5]],[[1,3600],[0,1]],[[1,1,1]]])assert.throws(()=>run(bad))
  assert.throws(()=>selectHighlight({...drive(),engine:'other'}))
  assert.throws(()=>selectHighlight({...drive(),masks:[1]}))
  const tr=replayTrace({config:{engine:'story'},runs:[[16,3]],createScene(){
    const log=[]
    return {step:()=>log.push(1),snapshot:()=>({history:log,score:0,status:'playing'})}
  }})
  assert.deepEqual(tr.states.map(s=>s.history.length),[0,1,2,3])
})

test('不读取节目编号，保留输入，选择确定且弃段计数守恒',()=>{
  const config={engine:'drive',world:'ink',feel:'flow',pattern:'switch',difficulty:'normal',seed:81,target:5}
  const runs=Object.freeze([Object.freeze([1,260]),Object.freeze([2,260])])
  const data={config,createScene:game,ids:['a','b','c'],runs}
  const a=direct({...data,id:'red'}),b=direct({...data,id:'blue',author:'x'})
  assert.ok(a.ok)
  assert.deepEqual(a.cut,b.cut)
  assert.deepEqual(a.timeline,b.timeline)
  assert.deepEqual(a.timeline.runs,runs)
  assert.notEqual(a.timeline.runs,runs)
  assert.equal(a.review.tested,1+a.review.discarded.reduce((n,e)=>n+e.count,0))
  const tr=drive(),copy=structuredClone(tr)
  assert.deepEqual(selectHighlight(tr),selectHighlight(copy))
  assert.deepEqual(tr,copy)
})

test('排列跳过弃段，避免高分同类霸屏，候选不足时允许重复玩法',()=>{
  const items=['fly','fly','fly','drive','jump'].map((engine,i)=>Object.freeze({
    ok:true,id:i,world:i%2?'ink':'neon',engine,rating:i<3?90:40,author:'a'+i}))
  items.push({ok:false,id:5})
  Object.freeze(items)
  const out=arrangeHighlights(items)
  assert.deepEqual(out,arrangeHighlights(items))
  assert.equal(out.length,5)
  assert.ok(out.slice(1).every((c,i)=>out[i].engine!==c.engine))
  assert.equal(new Set(out.map(c=>c.id)).size,5)
  assert.equal(arrangeHighlights(items.slice(0,3)).length,3)
  assert.deepEqual(arrangeHighlights([]),[])
})

test('离散预览、长按、失败确认、原地等待不能冒充有效操作',()=>{
  const a={phase:'choice',serial:2,revisions:1,history:[]}
  assert.equal(discreteChange('story',a,{...a,selected:1}),null)
  assert.equal(discreteChange('story',a,{...a,history:[{}]})[0],'commit')
  assert.equal(discreteChange('workshop',a,{serial:3,event:'blocked'}),null)
  assert.equal(discreteChange('workshop',a,{serial:2,event:'sold'}),null)
  assert.equal(discreteChange('workshop',a,{serial:3,event:'made'})[0],'made')
  assert.equal(discreteChange('circuit',{moves:1},{moves:1,cursor:5}),null)
  assert.equal(discreteChange('circuit',{moves:1,score:2},{moves:2,score:1})[0],'dim')
  assert.equal(discreteChange('tactics',{turn:1},{turn:1,preview:9}),null)
  assert.equal(discreteChange('tactics',{turn:1},{turn:2,last:{turn:2,kind:'wait'}}),null)
  assert.equal(discreteChange('tactics',{turn:1},{turn:2,last:{turn:2,kind:'wait',earned:1}})[0],'round')
})

test('真实得分也要净增长，离散局只能在松键且动画就绪时接手',()=>{
  const n=360
  const tr={engine:'circuit',masks:Array(n).fill(0),states:[]}
  for(const t of [42,65,88,137,210,285,346])tr.masks[t-1]=16
  for(let t=0;t<=n;t++)tr.states.push({score:Number(t>=65)+Number(t>=137),status:'playing',
    moves:tr.masks.slice(0,t).filter(Boolean).length,animating:!!tr.masks[t-1],remaining:3})
  const good=selectHighlight(tr)
  assert.ok(good.ok)
  assert.equal(tr.masks[good.takeover.tick-1],0)
  for(const s of tr.states)s.animating=true
  assert.equal(selectHighlight(tr).ok,false)
  for(const [t,s] of tr.states.entries()){s.animating=false;s.score=+(t>60&&t<110)}
  assert.equal(selectHighlight(tr).ok,false)
})

test('跳跃接手要有刹停空间，不能在临出平台时交棒',()=>{
  const states=Array.from({length:401},(_,t)=>({
    status:'playing',score:Number(t>=85),x:t%2 ? 92 : 91,y:10,vx:250,vy:0,
    jumps:Number(t>=60),landings:Number(t>=86),platforms:[{x:0,cx:50,width:100}],
    grounded:t<60||t>=86,platform:0,
  }))
  const trace={engine:'jump',states,masks:Array(400).fill(2)}
  assert.equal(selectHighlight(trace).ok,false)
  for(const s of states)s.x-=43
  assert.equal(selectHighlight(trace).ok,true)
})

test('离散局只有游标、没有下一次操作时不建议交棒',()=>{
  const states=Array.from({length:361},(_,t)=>({
    status:'playing',score:Number(t>=42),remaining:4,moves:Number(t>=42),animating:false,
  }))
  const masks=Array(360).fill(0)
  masks[41]=16
  for(let i=60;i<350;i+=18)masks[i]=1
  assert.equal(selectHighlight({engine:'circuit',masks,states}).ok,false)
})
