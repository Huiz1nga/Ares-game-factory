import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as scene from '../index.mjs'
import {makeDriver} from './replay.mjs'

const base={engine:'stealth',world:'ink',pattern:'sweep',seed:285,feel:'flow',difficulty:'normal',target:5}
const worlds=['alpine','dusk','neon','ink'],patterns=['sweep','switch','pulse']
const fresh=options=>scene.createScene({...base,...options})
const driver=makeDriver(base)
function steps(g,n,key={}){
  for(let i=0;i<n;i++)g.step(1/60,key)
  return g.snapshot()
}
function until(g,test,control=driver,limit=4200){
  let s=g.snapshot()
  for(let i=0;i<limit&&!test(s)&&s.status==='playing';i++){
    g.step(1/60,control(s,s.tick));s=g.snapshot()
  }
  assert.ok(test(s),'未到预期状态 '+JSON.stringify([s.tick,s.x,s.y,s.event,s.score]))
  return s
}
function idleInLight(s){
  if(s.stunned||s.moving||s.wait)return {}
  const y=s.lamps[0].side===1?0:s.rows-1
  if(s.y!==y)return s.y>y?{up:true}:{down:true}
  return s.x<2?{right:true}:{}
}
function win(g,config=base){
  const drive=makeDriver(config)
  const s=until(g,s=>s.status!=='playing',drive)
  assert.equal(s.status,'won',JSON.stringify(config))
  assert.equal(s.score,config.target);assert.equal(s.exposed,0)
  return s
}

test('单文件约束、参数校验、首帧副本、方向不越界、静置一分钟不计分',()=>{
  const source=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(source,/\b(import|fetch|XMLHttpRequest|WebSocket|window|document|eval)\b/)
  assert.deepEqual(Object.keys(scene),['createScene'])
  for(const bad of [{engine:'x'},{target:4},{feel:'x'},{pattern:'x'},{difficulty:'x'},{seed:0},
    {world:'x'},{seed:10000},{seed:2.4}])assert.throws(()=>fresh(bad),TypeError)
  for(const pattern of patterns){
    const g=fresh({pattern}),start=g.snapshot(),a=g.snapshot()
    assert.equal(a.status,'playing')
    a.mail.x=99;a.anchor.y=7;a.lamps[0].x=1;a.position.x=4;a.cells[4]='test'
    if(a.pads.length)a.pads[0].marked=true
    if(a.covers.length)a.covers[0].x=8
    assert.deepEqual(g.snapshot(),start)
    const idle=steps(g,3600)
    assert.equal(idle.status,'playing');assert.equal(idle.score,0);assert.equal(idle.steps,0)
    assert.equal(idle.lives,idle.maxLives)
    assert.equal(steps(g,50,{left:true}).x,0)
    g.reset();assert.deepEqual(g.snapshot(),start)
  }
})

test('巡游有实体屋脊，直走被挡，灯走后才从缺口绕过；光扇被屋脊截断',()=>{
  const g=fresh(),init=g.snapshot()
  assert.equal(init.covers.length,6)
  const stopped=steps(g,init.stepFrames+3,{right:true})
  assert.equal(stopped.x,1);assert.equal(stopped.y,2);assert.equal(stopped.moving,false)
  g.reset()
  const over=until(g,s=>s.lamps[0].state==='over',()=>({}))
  const row=over.lamps[0].side===1?0:4
  assert.equal(over.cells[9*row+2],'lit')
  assert.equal(over.cells[(4-row)*9+2],'shadow')
  const away=until(g,s=>s.lamps[0].state==='away',()=>({}))
  assert.notEqual(away.cells[9*row+2],'lit')
  const passed=until(g,s=>s.x===2&&!s.moving)
  assert.equal(passed.y,row)
  assert.equal(passed.exposed,0)
})

test('藏身关须在两处阴影停稳，跳过爪印到达邮筒也不能投信',()=>{
  const g=fresh({pattern:'switch'})
  const skipped=until(g,s=>s.x===s.mail.x&&s.y===s.mail.y&&!s.moving,s=>driver({...s,pads:[]},s.tick))
  assert.equal(skipped.canPost,false)
  assert.ok(skipped.pads.every(a=>!a.marked))
  const denied=steps(g,1,{action:true})
  assert.equal(denied.event,'missing');assert.equal(denied.score,0)
  g.reset()
  const wait=until(g,s=>s.rest===1)
  assert.equal(wait.current,'shadow')
  const before=steps(g,wait.restFrames-2)
  assert.ok(before.pads.every(a=>!a.marked))
  const marked=steps(g,1)
  assert.equal(marked.event,'stamp')
  assert.equal(marked.pads.filter(a=>a.marked).length,1)
  assert.deepEqual(marked.anchor,{x:marked.x,y:marked.y})
  assert.equal(steps(g,300).score,0)
  const arrived=until(g,s=>s.canPost)
  assert.ok(arrived.pads.every(a=>a.marked))
  const sent=steps(g,1,{action:true})
  assert.equal(sent.score,1)
  assert.ok(sent.pads.every(a=>!a.marked))
  assert.notEqual(sent.mail.x,arrived.mail.x)
})

test('节拍灯周期含亮、暗、预警；中间落脚格可安全等候且静止不投信',()=>{
  const g=fresh({pattern:'pulse'}),seen=new Set()
  for(let i=0;i<440;i++){
    const s=steps(g,1)
    assert.equal(s.cells[22],'safe')
    seen.add(s.cells[20])
    assert.equal(s.cells[20]==='lit',s.lamps[0].active)
    if(s.lamps[0].state==='warning')assert.ok(s.lamps[0].openFor<=29)
  }
  assert.deepEqual(seen,new Set(['lit','dark','warning']))
  const middle=until(g,s=>s.x===4&&!s.moving)
  assert.equal(middle.y,2)
  const after=steps(g,720)
  assert.equal(after.exposed,0);assert.equal(after.score,0)
  const arrived=until(g,s=>s.canPost)
  assert.equal(steps(g,370).score,0)
  assert.equal(steps(g,48,{action:true}).score,1)
  assert.equal(arrived.score,0)
})

test('主动投信只认按下沿，提前按住不能替代送达后的点按',()=>{
  const g=fresh()
  const arrived=until(g,s=>s.canPost,s=>({...driver(s,s.tick),action:true}))
  assert.equal(arrived.score,0)
  assert.equal(steps(g,20,{action:true}).score,0)
  steps(g,1)
  const sent=steps(g,1,{action:true})
  assert.equal(sent.score,1);assert.equal(sent.event,'mail')
})

test('进入亮格累积困意，返回落脚点，次数用尽失败，终局冻结，完全重开',()=>{
  const output=[]
  for(const pattern of patterns){
    const g=fresh({pattern}),start=g.snapshot()
    const hit=until(g,s=>s.lives<s.maxLives,idleInLight)
    assert.equal(hit.event,'wake')
    assert.equal(hit.x,hit.anchor.x);assert.equal(hit.y,hit.anchor.y)
    const fail=until(g,s=>s.status==='lost',idleInLight)
    assert.equal(fail.lives,0);assert.equal(fail.score,0)
    assert.deepEqual(steps(g,120,{action:true,left:true}),fail)
    g.reset();assert.deepEqual(g.snapshot(),start)
    const end=win(g,{...base,pattern})
    assert.deepEqual(steps(g,61,{right:true}),end)
    g.reset();assert.deepEqual(g.snapshot(),start)
    output.push([pattern,'lost',fail.tick,'won',end.tick])
  }
  console.log(output)
})

test('手感确实改变行走速度和转弯缓冲，难度改变容错、等候时间和亮暗节奏',()=>{
  const motion=['snap','flow','weight'].map(feel=>{
    const g=fresh({feel})
    const {stepFrames,buffer}=g.snapshot()
    steps(g,1,{up:true});steps(g,stepFrames-3)
    steps(g,1,{right:true})
    const a=steps(g,stepFrames+4)
    assert.equal(a.x,1);assert.equal(a.y,1)
    return [stepFrames,buffer]
  })
  assert.deepEqual(motion,[[10,4],[12,7],[15,9]])
  const modes=['easy','normal','hard'].map(difficulty=>fresh({pattern:'pulse',difficulty}).snapshot())
  assert.deepEqual(modes.map(s=>s.maxLives),[4,3,2])
  assert.deepEqual(modes.map(s=>s.limit),[9,7,5])
  assert.deepEqual(modes.map(s=>s.restFrames),[13,18,23])
  assert.ok(new Set(modes.map(s=>s.lamps[0].remaining)).size>1)
  for(const pattern of patterns){
    const start=fresh({pattern}).snapshot()
    for(const world of worlds)assert.deepEqual(fresh({pattern,world}).snapshot(),start)
    assert.notDeepEqual(fresh({pattern,seed:78}).snapshot(),start)
  }
})

test('四种场景、三路线、三手感、三难度、三目标和三种子，972 局仅凭公开状态全程不碰亮格',()=>{
  let runs=0,shortest=Infinity,longest=0
  for(const pattern of patterns)for(const world of worlds)for(const feel of ['flow','snap','weight'])
    for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7])for(const seed of [1,251,9999]){
      const cfg={...base,pattern,world,feel,difficulty,target,seed}
      const g=fresh(cfg),start=g.snapshot(),end=win(g,cfg)
      shortest=Math.min(shortest,end.tick);longest=Math.max(longest,end.tick)
      runs++;g.reset();assert.deepEqual(g.snapshot(),start)
    }
  assert.equal(runs,972)
  console.log({runs,shortest,longest})
})
