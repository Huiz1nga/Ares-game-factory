import assert from 'node:assert/strict'
import test from 'node:test'
import {compareInputs,compareTapes,unpack} from './index.mjs'
import {factories,plan,branch,tapes,showAt} from './examples.mjs'
import {createScene as drive} from '../../../production/forge/drive/index.mjs'
const cfg={engine:'probe',seed:701}
const compare=(a,b)=>compareInputs(probe,cfg,a,b)
// 原创的小型观测夹具，仅用于给工具本身做反例。真实工作台另走正常入口。
function probe(config){
  let tick=0,score=0,zone=0
  return {
    step(dt,key){assert.equal(dt,1/60);tick++;if(key.action)score++;if(key.left)zone++;if(key.right)zone--},
    snapshot(){return {...config,tick,score,status:'playing',zone,age:tick*7,hint:String(tick),time:tick/60}}
  }
}
test('五键掩码与布尔输入一一对应，时间戳或非布尔值不能混入',()=>{
  for(let mask=0;mask<=31;mask++)assert.equal(compare([mask],[unpack(mask)]).state,'identical')
  for(const f of [null,undefined,true,-1,32,.4,{misspelt:true},{action:1},{left:true,dt:.5},{tick:0}]){
    assert.throws(()=>compare([f],[0]),TypeError)
  }
  assert.throws(()=>compare([0],new Array(1)),TypeError)
  assert.throws(()=>compare([],[]),/长度/)
  assert.throws(()=>compare([1],[1,0]),/等长/)
  assert.throws(()=>compare(new Uint8Array(18001),[0]),/长度/)
})
test('不同种子、配置、步频、起点或快照自报不一致，均拒绝',()=>{
  const a={config:cfg,hz:60,startTick:0,frames:[0,0]}
  for(const b of [{hz:30},{startTick:4},{config:{...cfg,seed:48}},{config:{...cfg,feel:'snap'}},{dt:1/30},{config:{seed:NaN}},{config:{}}]){
    assert.throws(()=>compareTapes(probe,a,{...a,...b}),TypeError)
  }
  assert.equal(compareTapes(probe,a,{...a,config:{seed:701,engine:'probe'}}).state,'identical')
  for(const extra of [{tick:1},{seed:44},{score:NaN},{status:'won'}]){
    assert.throws(()=>compareInputs(()=>({step(){},snapshot:()=>({status:'playing',score:0,...extra})}),cfg,[1],[2]),TypeError)
  }
})
test('原始帧不同与结算不同分开记录，顺序相同只计时差',()=>{
  const delayed=compare([0,16,0,0,16],[0,0,16,0,16])
  assert.equal(delayed.state,'timing-only')
  assert.equal(delayed.firstAligned.tick,2)
  assert.equal(delayed.firstOutcome,null)
  assert.deepEqual(delayed.final.fields,[])
  assert.equal(compare([0,0,16],[0,0,0]).state,'pending')
  assert.equal(compare([1,0],[0,0]).state,'no-effect')
})
test('时钟、年龄、临时按键、种子不能设为成果值，缺失观察值也不算通过',()=>{
  for(const key of ['tick','lastTick','age','time','timeMs','wallClock','currentFrame','seed','hint','held','selected','event','unknownField']){
    assert.throws(()=>compareInputs(probe,cfg,[0],[1],{extra:[{key,unit:'无'}]}),TypeError)
  }
  assert.throws(()=>compareInputs(probe,cfg,[0],[1],{extra:[{key:'zone'}]}))
  assert.throws(()=>compareInputs(probe,cfg,[0],[1],{extra:[{key:'zone',unit:'格',epsilon:-1}]}))
})
test('正负路线稍后重新汇合，也保留首次不同。容差临界值按闭区间。',()=>{
  const diff=epsilon=>compareInputs(probe,cfg,[1,2],[2,1],{extra:[{key:'zone',unit:'格',epsilon}]})
  const r=diff(0)
  assert.equal(r.state,'outcome')
  assert.equal(r.firstOutcome.tick,1)
  assert.deepEqual(r.final.fields,[])
  assert.equal(r.singleEdit,false)
  assert.equal(diff(2).state,'no-effect')
})
test('逆序复演拒绝不稳定结果与分歧前已经不一致的场景',()=>{
  for(const [scope,values] of [['repeat-b',[0,1,2,3]],['repeat-a',[0,1,1,3]],['before-input',[0,1,1,0]]]){
    let n=0
    function unstable(){
      const k=values[n++]
      return {step(){},snapshot(){return {score:k,status:'playing'}}}
    }
    const r=compareInputs(unstable,cfg,[0,16],[0,0])
    assert.equal(r.state,'unstable');assert.equal(r.scope,scope)
    assert.equal(r.mismatch.tick,0);assert.equal(r.firstOutcome,null)
  }
})
test('真实轮换，32 帧换人，64 帧同分不同轮休，148 帧换防扣心',()=>{
  const p=plan('roster')
  const res=branch(p)
  const {report:r}=res
  assert.deepEqual([r.firstInput.tick,r.firstResponse.tick,r.firstAligned.tick,r.firstOutcome.tick,r.firstCostAligned.tick],[32,32,64,64,148])
  assert.equal(r.singleEdit,true)
  assert.deepEqual(r.firstOutcome.fields,['resting','needRescue'])
  const states=[res.a,res.b].map(f=>showAt(p,f,64).snapshot())
  assert.deepEqual(states.map(s=>[s.score,s.hearts,s.needRescue]),[[1,3,false],[1,3,true]])
  assert.deepEqual([r.final.a.score,r.final.a.hearts,r.final.b.score,r.final.b.hearts],[2,3,1,2])
  const t=JSON.parse(JSON.stringify(tapes(p,res)))
  assert.deepEqual(compareTapes(factories.roster,t.left,t.right),r)
  assert.equal(branch(p,p.edits[1]).report.firstOutcome.tick,148)
  assert.equal(branch(p,p.edits[2]).report.state,'no-effect')
  assert.equal(branch(p,p.edits[3]).report.state,'identical')
})
test('真实轮换，只滚动选中项时没有结算，不能提前断言差异',()=>{
  const p=plan('roster'),{a,b}=branch(p)
  const run=to=>compareInputs(factories.roster,p.config,a.slice(0,to),b.slice(0,to))
  assert.equal(run(31).state,'identical')
  assert.equal(run(63).state,'response-only')
  assert.equal(run(63).firstOutcome,null)
  assert.equal(run(64).state,'outcome')
  assert.equal(run(147).firstCostAligned,null)
})
test('同一段多个编辑，只有后面的编辑导致代价。首帧反事实必须独立检验',()=>{
  const p=plan('roster'),{a,b}=branch(p)
  b[0]=4
  const r=compareInputs(factories.roster,p.config,a,b)
  assert.equal(r.firstInput.tick,1)
  assert.equal(r.changedFrames,2)
  assert.equal(r.firstOutcome.tick,64)
  assert.equal(r.replays,6)
  assert.equal(r.firstFrameOnly.state,'no-effect')
  assert.equal(r.firstFrameOnly.firstOutcome,null)
})
test('真实长音，提前一帧受损，多按一帧内容相同，截短则待观察',()=>{
  const p=plan('pulse'),{a,b,report:r}=branch(p)
  assert.deepEqual([r.firstInput.tick,r.firstAligned.tick,r.firstOutcome.tick,r.firstOutcome.verifiedAt,r.firstCostAligned.tick],[189,189,189,190,189])
  assert.equal(r.firstOutcome.aTick,190);assert.equal(r.firstOutcome.bTick,189)
  assert.deepEqual([r.final.a.score,r.final.a.lives,r.final.b.score,r.final.b.lives],[1,3,0,2])
  assert.equal(compareInputs(factories.pulse,p.config,a.slice(0,189),b.slice(0,189)).state,'pending')
  const slow=branch(p,p.edits[1]).report
  assert.equal(slow.state,'timing-only');assert.equal(slow.firstAligned.tick,190)
  assert.equal(slow.firstOutcome,null)
  assert.equal(branch(p,p.edits[2]).report.state,'no-effect')
  assert.equal(branch(p,p.edits[3]).report.state,'identical')
})
test('同一构造规则覆盖两引擎、7 种子、3 手感与 3 难度，共 126 对',()=>{
  let count=0
  for(const engine of ['roster','pulse'])for(const seed of [1,2,3,4,5,6,9999])
    for(const feel of ['flow','snap','weight'])for(const level of ['easy','normal','hard']){
      const p=plan(engine,seed,feel,level)
      const {report:r}=branch(p)
      assert.equal(r.singleEdit,true)
      assert.equal(r.state,'outcome')
      assert.equal(r.final.a.score-r.final.b.score,1)
      const field=engine==='roster'?'hearts':'lives'
      assert.equal(r.final.a[field]-r.final.b[field],1)
      count++
    }
  assert.equal(count,126)
})
test('真实驾驶，同一输入差让位置与出界时刻错开，但两边都失利',()=>{
  const c={engine:'drive',seed:808,pattern:'switch',world:'dusk',target:3,difficulty:'normal',feel:'flow'}
  const a=new Uint8Array(360),b=a.slice()
  b[9]=2
  const r=compareInputs(drive,c,a,b,{extra:[{key:'offRoad',unit:'布尔'},{key:'offset',unit:'米',kind:'response',epsilon:.05}]})
  assert.equal(r.firstInput.tick,10)
  assert.equal(r.firstResponse.tick,29)
  assert.equal(r.firstAligned.tick,139)
  assert.equal(r.state,'timing-only')
  assert.equal(r.firstOutcome,null)
  assert.deepEqual([r.final.a.status,r.final.b.status],['lost','lost'])
})
