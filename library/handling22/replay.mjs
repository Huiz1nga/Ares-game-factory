// 逐帧复用旧候选与候选方案的完全相同输入，不读题或用户数据。
import {createScene as dodge} from '../../production/forge/survive/index.mjs'
import {createScene as returnBall} from '../../production/forge/duel/index.mjs'
import {clockRate,advanceClock,edgeBuffer} from '../../studio/forge/runtime.mjs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'

function simulate(factory,cfg,source){
  const s=factory(cfg),init=s.snapshot()
  const run=()=>{
    const steps=[],inputs=[],e=edgeBuffer()
    let debt=0,award=0,points=0
    const size=typeof source==='function'?275:source.length
    for(let i=1;i<=size;i++){
      const bits=typeof source==='function'?source(i,s.snapshot()):source[i-1]
      inputs.push(bits)
      e.push(bits)
      const rate=clockRate(cfg,!!bits,award)
      award=Math.max(0,award-1000/60)
      debt=advanceClock(debt,rate/60,dt=>{
        const k=e.take()
        s.step(dt,{left:!!(k&1),right:!!(k&2),up:!!(k&4),down:!!(k&8),action:!!(k&16)})
      })
      const frame=s.snapshot()
      if(frame.score>points)award=124
      points=frame.score
      steps.push(frame)
    }
    return {steps,inputs}
  }
  const first=run()
  s.reset()
  assert.deepEqual(init,s.snapshot())
  source=first.inputs
  const second=run()
  assert.deepEqual(second.inputs,first.inputs)
  assert.deepEqual(second.steps.at(-1),first.steps.at(-1))
  return first
}
const control={feel:'snap',tempo:'steady'}
function dash(base){
  const cfg={...base,engine:'survive',pattern:'switch'}
  const play=(config,keys)=>simulate(dodge,{...cfg,...config},keys).steps
  const keys=Array.from({length:11},(_,i)=>i===1?18:2) // 右，再保持右并点按
  const burst=play(control,keys)
  const previous=play({feel:'flow',tempo:'watch'},keys)
  const afterAward=play({feel:'snap',tempo:'strike'},keys)
  assert.deepEqual(burst,afterAward)
  const reversed=play(control,[16,...Array(10).fill(2)])
  const repeated=play(control,keys.map((v,i)=>i===3?18:v))
  const walk=play(control,Array(11).fill(2))
  const x=trace=>Math.round((trace.at(-1).x-480)*1000)/1000
  const y=trace=>Math.round((trace.at(-1).y-275)*1000)/1000
  assert.ok(x(burst)>x(previous)&&x(previous)>x(walk)&&y(burst)===0)
  assert.ok(y(reversed)>100&&x(reversed)<10)
  assert.equal(repeated.at(-1).dashes,1)
  // 按同一局中右侧首个光点的位置生成一次输入。两档短按完全相同，只在拾取后变速。
  const core=dodge({...cfg,...control}).snapshot().cores.find(p=>p.x>480)
  const adjust=Math.round(Math.abs(core.y-275)/2)
  const collect=Array.from({length:68},(_,i)=>i<11?keys[i]:i<11+adjust?2|(core.y>275?8:4):i<52?2:1)
  const normal=play(control,collect),slowed=play({feel:'snap',tempo:'strike'},collect)
  const pickup=normal.findIndex(s=>s.score===1)
  assert.ok(pickup>=0)
  assert.deepEqual(normal.slice(0,pickup+1),slowed.slice(0,pickup+1))
  assert.ok(normal.at(-1).time>slowed.at(-1).time&&x(normal)!==x(slowed))
  return {right:x(burst),previousFlow:x(previous),noAction:x(walk),wrongOrderDown:y(reversed),rapidPressDashes:repeated.at(-1).dashes,
    sameAsStrikeBeforePickup:true,pickupFrame:pickup+1,normalAfter:x(normal),afterStrike:x(slowed),collect}
}
function parry(base){
  const cfg={...base,engine:'duel',pattern:'pulse',feel:'snap'}
  const plan=tempo=>{
    let sent=false
    return simulate(returnBall,{...cfg,tempo},(i,s)=>{
      if(i===1)return s.goal>s.lane?2:1
      if(!sent&&s.phase==='window'&&s.ticksToBeat<=3){sent=true;return 16}
      return 0
    }).inputs
  }
  const test=inputs=>['steady','quick'].map(tempo=>{
    const trace=simulate(returnBall,{...cfg,tempo},inputs).steps
    const first=trace.find(s=>s.score>0||s.misses>0)
    assert.ok(first)
    return {score:first.score,misses:first.misses,delta:first.beatOffset,why:first.reason}
  })
  const current=plan('steady'),old=plan('quick'),a=test(current),b=test(old)
  const early=test(current.map((key,i)=>i===1?16:key===16?0:key))
  assert.equal(a[0].score,1)
  assert.equal(b[1].score,1)
  assert.ok(early.every(x=>x.misses===1))
  return {direction:current[0],n:current.length,pressFrame:current.indexOf(16)+1,oldPressFrame:old.indexOf(16)+1,currentScript:a,oldScript:b,early}
}
export function replay(){
  const stats={setups:0,dashChangedFromFlow:0,beforePickupEqual:0,afterPickupDifferent:0,steadyOnly:0,quickOnly:0,both:0,tooEarly:0},examples=[]
  for(const [i,seed] of [1,17,39,118,407,950,8307,9999].entries())for(const difficulty of ['easy','normal','hard']){
    const cfg={seed,difficulty,target:[3,5,7][i%3],world:['ink','alpine','dusk','neon'][i%4]}
    const one=dash(cfg),two=parry(cfg)
    stats.setups++
    stats.dashChangedFromFlow+=+(one.right!==one.previousFlow)
    stats.beforePickupEqual+=+one.sameAsStrikeBeforePickup
    stats.afterPickupDifferent+=+(one.normalAfter!==one.afterStrike)
    stats[two.currentScript[1].score?'both':'steadyOnly']++
    stats[two.oldScript[0].score?'both':'quickOnly']++
    stats.tooEarly+=+two.early.every(x=>x.score===0)
    if(seed===39)examples.push({cfg,dash:one,timing:two})
  }
  return {stats,examples}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {stats,examples}=replay()
  console.log(stats,JSON.stringify(examples[1]))
}
