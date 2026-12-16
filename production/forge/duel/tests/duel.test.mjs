import test from 'node:test'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver,idle} from './replay.mjs'
import {base,dt,play,noReturn,matrix} from './matrix.mjs'

const scene=(c={})=>createScene({...base,...c})
const hold=(g,n,input=idle())=>{for(let i=0;i<n;i++)g.step(dt,input);return g.snapshot()}
function until(g,condition,driver=idle,limit=1000){
  for(let k=0;k<=limit;k++){
    const s=g.snapshot()
    if(condition(s))return s
    if(s.status!=='playing')break
    g.step(dt,driver(s,k))
  }
  assert.fail('观察上限内未达到预期阶段 '+JSON.stringify(g.snapshot()))
}
const toFlight=(g)=>until(g,s=>s.phase==='flight',noReturn)
const toBeat=(g,remaining)=>until(g,s=>s.ticksToBeat===remaining,noReturn)
const press={action:true}
const steer=d=>({left:d<0,right:d>0})

test('开场立即可读，未步进保持静止，公开落台信息不能篡改本局',()=>{
  for(const c of [{engine:'jump'},{world:'unknown'},{pattern:'timed'},{difficulty:'medium'},
    {seed:0},{seed:10000},{seed:'1'},{seed:1.4},{target:1},{feel:'heavy'}]){
    assert.throws(()=>scene(c),TypeError)
  }
  const g=scene(),s=g.snapshot()
  assert.equal(s.phase,'cue')
  assert.equal(s.status,'playing')
  assert.equal(s.tick,0)
  assert.equal(s.score,0)
  assert.notEqual(s.goal,s.lane)
  const other=g.snapshot()
  other.pads[0].x=2000
  for(const n of [0,-1,NaN,Infinity])g.step(n,{left:true,action:true})
  assert.deepEqual(g.snapshot(),s)
  g.step(dt/2,{})
  assert.equal(g.snapshot().tick,0)
  g.step(dt/2,{})
  assert.equal(g.snapshot().tick,1)
})

test('三种跳跃的到位帧、轨迹和反应缓冲不同。冲突方向抵消，按住不连跳',()=>{
  const samples=[]
  for(const [feel,frames,buffer] of [['flow',16,8],['weight',22,5],['snap',10,3]]){
    const g=scene({feel,pattern:'switch'})
    assert.equal(hold(g,2,{left:true,right:true}).jumps,0)
    const at5=hold(g,5,{left:true})
    samples.push(at5.x)
    assert.equal(at5.bufferFrames,buffer)
    assert.ok(at5.airborne)
    assert.ok(at5.y<at5.pads[1].y)
    assert.equal(hold(g,frames-6,{left:true}).lane,1)
    assert.equal(hold(g,1,{left:true}).lane,0)
    assert.equal(hold(g,30,{left:true}).jumps,1)
  }
  assert.equal(new Set(samples).size,3)
  const g=scene({feel:'flow',pattern:'switch'})
  hold(g,7,{left:true});hold(g,1)
  assert.equal(hold(g,1,{right:true}).queued,1)
  assert.equal(hold(g,23).lane,1)
  assert.equal(g.snapshot().jumps,2)
})

test('时机线只在判定区内或合法缓冲内接受回弹，抵达对面之前不记分',()=>{
  const g=scene(),s=toFlight(g)
  toBeat(g,1)
  const response=hold(g,1,press)
  assert.equal(response.phase,'return')
  assert.equal(response.quality,'perfect')
  assert.equal(response.beatOffset,0)
  assert.equal(response.score,0)
  assert.equal(hold(g,response.phaseTicks-1).score,0)
  assert.equal(hold(g,1).score,1)
  g.reset()
  toBeat(g,s.earlyWindow+s.bufferFrames+1)
  assert.ok(hold(g,1,press).buffered)
  assert.equal(hold(g,s.bufferFrames).beatOffset,-s.earlyWindow)
  g.reset()
  toBeat(g,s.earlyWindow+s.bufferFrames+2)
  assert.equal(hold(g,1,press).event,'early')
  const tooEarly=until(g,s=>s.phase==='miss',()=>press)
  assert.equal(tooEarly.reason,'early')
  assert.equal(tooEarly.score,0)
  g.reset()
  toBeat(g,-s.lateWindow+1)
  assert.equal(hold(g,1,press).beatOffset,s.lateWindow)
  g.reset()
  toBeat(g,-s.lateWindow)
  assert.equal(hold(g,1,press).reason,'late')
})

test('方向线先到亮台再读回弹方向，原地转向不会走下台，方向错误无分',()=>{
  const g=scene({pattern:'switch'})
  const start=toFlight(g)
  assert.equal(start.pads.length,3)
  assert.equal(Math.abs(start.requiredAim),1)
  assert.equal(start.aim,0)
  const wrong=hold(g,1,steer(-start.requiredAim))
  assert.equal(wrong.lane,start.lane)
  assert.equal(wrong.aimReady,false)
  until(g,s=>s.ticksToBeat===1)
  assert.equal(hold(g,1,press).event,'turn')
  const miss=until(g,s=>s.phase==='miss')
  assert.equal(miss.reason,'aim')
  assert.equal(miss.score,0)
  g.reset()
  const next=toFlight(g)
  hold(g,1,steer(next.requiredAim))
  until(g,s=>s.ticksToBeat===1)
  assert.equal(hold(g,1,press).quality,'perfect')
  assert.equal(until(g,s=>s.score===1).misses,0)
})

test('连跳线的第二次脱险不可跳过。中断丢失充能，困难局需三段',()=>{
  const g=scene({pattern:'sweep'})
  const first=until(g,s=>s.charge===1,noReturn)
  assert.equal(first.phase,'cue')
  assert.notEqual(first.goal,first.lane)
  assert.notEqual(first.pads[0].y,first.pads[1].y)
  const miss=until(g,s=>s.phase==='miss')
  assert.equal(miss.reason,'lane')
  assert.equal(miss.charge,0)
  assert.equal(miss.score,0)
  const hard=toFlight(scene({pattern:'sweep',difficulty:'hard'}))
  assert.equal(hard.charge,3)
  assert.equal(hard.dodges,3)
})

test('一次漏拍打断连拍，但已送回的星铃与最高连拍保留',()=>{
  const g=scene()
  until(g,s=>s.score===2,makeDriver(base))
  const miss=until(g,s=>s.phase==='miss')
  assert.equal(miss.combo,0)
  assert.equal(miss.bestCombo,2)
  assert.equal(miss.score,2)
  assert.equal(miss.hp,miss.maxHp-1)
  assert.equal(until(g,s=>s.status==='won',makeDriver(base)).score,5)
})

test('长按、只闪不弹和不操作均不能得分。失败冻结，重置可以恢复',()=>{
  for(const pattern of ['pulse','switch','sweep']){
    const c={...base,pattern}
    for(const drive of [idle,noReturn,s=>({...noReturn(s),action:true})]){
      const result=play(c,drive,true)
      assert.equal(result.status,'lost')
      assert.equal(result.hp,0)
      assert.equal(result.score,0)
    }
  }
})

test('换景不改时序。种子会改变首个方向和预告时长，难度影响体力和窗口',()=>{
  const opening=scene().snapshot()
  const other=scene({seed:2}).snapshot()
  assert.notEqual(opening.goal,other.goal)
  assert.notEqual(opening.phaseTicks,other.phaseTicks)
  const easy=scene({difficulty:'easy'}).snapshot(),hard=scene({difficulty:'hard'}).snapshot()
  assert.ok(easy.hp>hard.hp&&easy.earlyWindow>hard.earlyWindow&&easy.phaseTicks>hard.phaseTicks)
  const guide=makeDriver(base)
  const result=play(base,guide)
  for(const world of ['neon','dusk','alpine'])assert.deepEqual(play({...base,world},guide),result)
})

test('324 组获胜并复播，双对照零分失败，108 组五目标延迟输入仍在一分钟内完成',()=>{
  const data=matrix()
  for(const key of ['combinations','wins','idleLosses','noReturnLosses'])assert.equal(data[key],324)
  assert.equal(data.delayedFiveWins,108)
  for(const entry of Object.values(data.durations))assert.ok(entry.max<60&&entry.withDelay<60)
})
