import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as sport from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {patterns,example,run,matrix} from './audit.mjs'

const {createScene}=sport
const dt=1/60
function first(config,adjust=(_s,u)=>u){
  const game=createScene(config),drive=makeDriver(config)
  const trace=[game.snapshot()]
  while(trace.length<600&&!trace.at(-1).attempt){
    const s=trace.at(-1)
    game.step(dt,adjust(s,drive(s,s.tick)))
    trace.push(game.snapshot())
  }
  const end=trace.at(-1)
  assert.equal(end.attempt,1)
  return {trace,end,reason:end.last.reason}
}
test('单导出、无外部加载、创建即有提示、快照独立、非法参数拒绝',async()=>{
  const code=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.deepEqual(Object.keys(sport),['createScene'])
  assert.doesNotMatch(code,/\b(import|eval|fetch|XMLHttpRequest|WebSocket|Function)\b/)
  for(const pattern of patterns){
    const cfg=Object.freeze(example(pattern)),game=createScene(cfg)
    const s=game.snapshot()
    assert.equal(s.status,'playing');assert.equal(s.score,0);assert.equal(s.tick,0)
    assert.equal(s.target,5);assert.ok(s.hint.length>4)
    const before=structuredClone(s)
    s.ball.y=900
    if(s.green)s.green[0]=99
    if(s.hole)s.hole.sand[0].rx=-3
    if(s.goal)s.goal.wallHalf=321
    if(s.receive)s.receive.open=0
    assert.deepEqual(game.snapshot(),before)
    for(const bad of [{engine:'jump'},{world:'green'},{target:4},{target:'5'},{seed:0},{seed:1.6},{seed:10000},{feel:'spin'},{difficulty:0},{pattern:'bad'}])
      assert.throws(()=>createScene({...cfg,...bad}),TypeError)
  }
})
test('972 组同配置对照，公开接口可赢，去方向后全部零分失败',()=>{
  for(const row of Object.values(matrix().rows)){
    assert.equal(row.runs,324);assert.equal(row.wins,row.runs);assert.equal(row.perfect,row.runs)
    assert.equal(row.centerLosses,row.runs);assert.equal(row.centerGoals,0)
    assert.ok(row.longest5<60)
  }
})
for(const pattern of patterns){
  const cfg=example(pattern)
  test(pattern+' · 60 秒无操作、按住确认、只连按、时机完美但不动，均无得分',()=>{
    for(const mode of ['idle','hold','mash','center']){
      const r=run(cfg,mode)
      assert.equal(r.score,0)
      if(mode==='idle'){assert.equal(r.status,'playing');assert.equal(r.tick,3600);assert.equal(r.attempt,0)}
      if(mode==='mash'||mode==='center'){assert.equal(r.status,'lost');assert.equal(r.hp,0)}
    }
  })
  test(pattern+' · 逐帧复现、胜负冻结、重开与参数生效',()=>{
    const game=createScene(cfg),initial=game.snapshot()
    for(const mode of ['win','center']){
      const plan=run(cfg,mode)
      for(const [frames,input] of plan.keys)for(let i=0;i<frames;i++)game.step(dt,input)
      const s=game.snapshot()
      assert.equal(s.status,mode==='win'?'won':'lost')
      assert.equal(s.score,mode==='win'?cfg.target:0)
      assert.deepEqual(s.last,plan.events.at(-1))
      game.step(dt,{left:true,action:true})
      assert.deepEqual(game.snapshot(),s)
      game.reset();assert.deepEqual(game.snapshot(),initial)
    }
    assert.notEqual(initial.aimTarget,createScene({...cfg,seed:100}).snapshot().aimTarget)
    const motion=['flow','snap','weight'].map(feel=>{
      const g=createScene({...cfg,feel})
      for(let i=0;i<10;i++)g.step(dt,{right:true})
      const speed=g.snapshot().velocity
      for(let i=0;i<5;i++)g.step(dt,{})
      return [speed,g.snapshot().velocity/speed]
    })
    assert.ok(motion[1][0]>motion[0][0]&&motion[0][0]>motion[2][0])
    assert.ok(motion[1][1]<motion[0][1]&&motion[0][1]<motion[2][1])
    const levels=['easy','normal','hard'].map(difficulty=>createScene({...cfg,difficulty}).snapshot())
    assert.deepEqual(levels.map(s=>s.hp),[4,3,2])
    const [a,b,c]=levels.map(s=>s.receive?.window??s.goal?.half??s.hole.radius)
    assert.ok(a>b&&b>c)
  })
}
const changePower=amount=>(s,u)=>s.phase==='charge'?{...u,action:s.power<amount}:u
test('足球 · 横向弯曲，飞越防线，到门框内才计分，原点、太轻、太重和偏出各自失败',()=>{
  const cfg=example('sweep'),{trace,end}=first(cfg)
  const mid=trace.find(s=>s.ball.z>=s.goal.wallZ)
  assert.ok(Math.abs(mid.ball.x-mid.goal.wallX)>mid.goal.wallHalf)
  const straight=trace[0].ball.x+(end.ball.x-trace[0].ball.x)*mid.ball.z/end.distance
  assert.ok(Math.abs(straight-mid.ball.x)>1.2)
  assert.ok(Math.max(...trace.map(s=>Math.abs(s.ball.x)))>Math.abs(end.ball.x)+.28)
  assert.ok(mid.ball.y>1&&mid.score===0)
  assert.ok(Math.abs(end.ball.z-end.distance)<1e-8)
  assert.ok(end.ball.y<end.goal.height&&Math.abs(end.ball.x)<end.goal.half)
  assert.equal(end.last.reason,'goal')
  assert.equal(run(cfg,'center').events[0].reason,'wall')
  assert.equal(first(cfg,changePower(.08)).reason,'short')
  assert.equal(first(cfg,changePower(.987)).reason,'high')
  assert.equal(first(cfg,(s,u)=>s.phase==='charge'?{action:u.action,left:true}:u).reason,'wide')
})
test('网球 · 发球反弹后击球，左右回球方向可控，守方追球，方向错误被接住',()=>{
  const cfg=example('switch'),{trace,end}=first(cfg)
  const bounce=trace.findIndex(s=>s.receive.bounced),swing=trace.findIndex(s=>s.phase==='return')
  assert.ok(bounce>0&&bounce<swing&&trace[bounce].ball.y<.2)
  assert.ok(trace[bounce+6].ball.y>trace[bounce].ball.y)
  assert.ok(trace[swing-1].receive.canSwing&&trace[swing-1].receive.inReach)
  assert.ok(trace[swing].rival!==end.rival)
  assert.equal(end.last.reason,'winner')
  assert.ok(Math.abs(end.ball.x-end.rival)>1.16)
  assert.equal(new Set(run(cfg).events.map(e=>e.reply)).size,2)
  assert.equal(first(cfg,(s,u)=>u.action?{left:s.receive.open>0,right:s.receive.open<0,action:true}:u).reason,'caught')
  assert.equal(first(cfg,(s,u)=>({...u,action:s.phase==='receive'})).reason,'early')
  assert.equal(first(cfg,(_s,u)=>({...u,action:false})).reason,'late')
  assert.equal(run(cfg,'center').events[0].reason,'reach')
})
test('高尔夫 · 滚速衰减、坡面偏转、短推、过洞和陷沙',()=>{
  const cfg=example('pulse'),{trace,end}=first(cfg)
  const path=trace.filter(s=>s.phase==='flight').map(s=>s.ball)
  assert.ok(path[10].z-path[9].z>path[60].z-path[59].z)
  assert.ok(Math.abs(path[10].x/path[10].z-path[60].x/path[60].z)>.005)
  assert.equal(end.last.reason,'cup')
  assert.equal(end.ball.z,end.hole.z);assert.equal(end.ball.x,end.hole.x)
  assert.equal(first(cfg,changePower(.08)).reason,'short')
  assert.equal(first(cfg,changePower(.987)).reason,'over')
  const bunker=first(cfg,(s,u)=>s.phase==='aim'?{right:s.aim<6.4,action:s.aim>=6.4}:
    s.phase==='charge'?{action:s.power<(s.green[0]+s.green[1])*.5}:u)
  assert.equal(bunker.reason,'sand')
})


test('已对准时首个和末个绿区帧都可命中，含瞄准边缘、低速与高速蓄力',()=>{
  for(const pattern of ['pulse','sweep'])for(const difficulty of ['easy','normal','hard'])
  for(const feel of ['flow','weight','snap'])for(const seed of [1,4,9,22,29,58,99,237,1006,9999])
  for(const bias of [-1,1])for(const upper of [false,true]){
    const cfg={...example(pattern),seed,difficulty,feel}
    let speed=0,prev=0
    const {trace,end}=first(cfg,(s,u)=>{
      if(s.phase==='aim'){
        const edge=s.hole?s.hole.radius*.46:difficulty==='hard'?.30:.52
        const coast=s.velocity/(60*Math.expm1(s.brake/60))
        const dx=s.aimTarget+bias*(edge-.085)-s.aim-coast
        if(Math.abs(dx)>.08)return {left:dx<0,right:dx>0}
        return {action:s.aligned&&Math.abs(s.velocity)<.025}
      }
      if(s.phase==='charge'){
        if(s.power>prev)speed=s.power-prev
        prev=s.power
        return {action:upper?s.power+speed<s.green[1]:s.power<s.green[0]}
      }
      return u
    })
    const released=trace.findLast(s=>s.phase==='charge')
    assert.ok(released.aligned&&released.power>=released.green[0]&&released.power<=released.green[1])
    assert.equal(end.score,1,JSON.stringify({cfg,upper,bias,aim:end.aim,reason:end.last.reason}))
  }
})

