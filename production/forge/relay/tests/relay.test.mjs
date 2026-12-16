import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createScene} from '../index.mjs'
import {createGestures,firstStep,decisionFor,makeDemo,controlScheme,explainFeel,makeDriver} from '../adapter.mjs'
import {patterns,sample,run} from './replay.mjs'
const dt=1/60
function controls(c){
  const scene=createScene(c),read=scene.snapshot
  function press(k='',n=1){for(let i=0;i<n;i++)scene.step(dt,k?{[k]:true}:{})}
  function tap(k){
    press(k);press()
    while(read().move||read().pending||read().transfer)press()
  }
  function rescue(){
    const driver=makeDriver(c)
    for(let i=0;i<3400&&read().status==='playing';i++)scene.step(dt,driver(read(),i))
    assert.equal(read().status,'won')
    return read()
  }
  return {scene,read,press,tap,rescue}
}
test('自包含，三套提示与错误配置',()=>{
  assert.doesNotMatch(readFileSync(new URL('../index.mjs',import.meta.url),'utf8'),/\b(import|eval|fetch|document|window\.|AudioContext)\b/)
  for(const api of [createGestures,firstStep,decisionFor,makeDemo,controlScheme,explainFeel]){
    assert.equal(api({engine:'other',pattern:'pulse'}),null)
    assert.equal(api({engine:'relay',pattern:'other'}),null)
    for(const p of patterns)assert.ok(api(sample(p)))
  }
  const c=sample('sweep')
  for(const patch of [{seed:0},{seed:10000},{seed:1.1},{target:8},{target:2},{target:'5'},{world:'x'},{engine:'x'},
    {pattern:'x'},{feel:'x'},{difficulty:'x'}])assert.throws(()=>createScene({...c,...patch}),TypeError)
  for(const p of patterns)assert.match(firstStep(sample(p)),/同屏轮流/)
})
test('快照不泄露位置、路钱与历史，零时间不消费输入',()=>{
  for(const p of patterns){
    const {read,scene,rescue}=controls(sample(p)),before=read()
    const copy=read()
    if(copy.platforms.length)copy.platforms[0][0].x+=13
    if(copy.roads.length)copy.roads[1].pop()
    copy.actors[0].col=100
    copy.latched.pop()
    for(const dt of [0,-1,NaN,Infinity])scene.step(dt,{action:true})
    assert.deepEqual(read(),before)
    const done=rescue(),external=read()
    external.history[0].positions.pop()
    if(external.lastStroke)external.lastStroke.mark=100
    assert.deepEqual(read(),done)
    scene.reset()
    assert.deepEqual(read(),before)
  }
})
test('同一关先撞门扣一步，再开门可补救。踏板在过桥之前离开会关门',()=>{
  const c=sample('sweep')
  const {tap,read,rescue}=controls(c)
  tap('up');tap('right');tap('right')
  assert.equal(read().bumps,1)
  assert.equal(read().energy,15)
  assert.equal(read().actors[0].col,1)
  tap('down');tap('right');tap('right')
  assert.deepEqual(read().open,[true,false])
  tap('right');assert.equal(read().open[0],false)
  tap('left');tap('up');tap('right')
  assert.equal(read().latched[0],true)
  tap('down');tap('right');assert.equal(read().open[0],true)
  const result=rescue()
  assert.equal(result.history[0].left,4)
  assert.equal(result.opens,10)
  assert.equal(run(c).end.history[0].left,7)
})
test('双向花费。两种可行渡口，错走中间会在回程超支，绕一步后也能救回',()=>{
  const c=sample('switch')
  for(const cross of [1,2,3]){
    const {tap,read}=controls(c)
    for(let i=0;i<cross;i++)tap('right')
    tap('action')
    assert.equal(read().passes,0)
    for(let i=cross;i<4;i++)tap('left')
    assert.equal(read().canPass,true)
    const prior=read()
    tap('action')
    assert.equal(read().carrier,0)
    assert.equal(read().cost-prior.cost,prior.fares[cross])
    for(let i=cross;i<4;i++)tap('action')
    if(cross===2){
      assert.equal(read().status,'lost');assert.equal(read().reason,'fare')
      assert.equal(read().score,0)
    }else{
      assert.equal(read().score,1)
      assert.equal(read().history[0].cost,15)
      assert.equal(read().history[0].cross,cross)
      assert.equal(read().history[0].steps,8-cross)
    }
  }
  const {tap,rescue}=controls(c)
  tap('up');tap('left');tap('right')
  assert.equal(rescue().history[0].left,0)
})
test('两桨连中，休息补力要断连。提前划空与超时均可挽救，分开按两位搭档也能得分',()=>{
  const c=sample('pulse')
  const {tap,read,press,rescue}=controls(c)
  tap('action')
  assert.equal(read().lastStroke.grade,'miss')
  assert.equal(read().energy,5)
  while(Math.abs(read().landing-read().center)>read().window)press()
  tap('left')
  assert.equal(read().lastStroke.grade,'good')
  assert.equal(read().streak,1)
  assert.equal(read().energy,4)
  tap('down')
  assert.equal(read().energy,6);assert.equal(read().streak,0)
  tap('down');assert.equal(read().energy,6);assert.equal(read().rests,1)
  press('',read().deadline-read().clock)
  assert.equal(read().lastStroke.grade,'late')
  assert.equal(read().energy,4)
  for(let i=0;i<2;i++){
    while(Math.abs(read().landing-read().center)>.022)press()
    const {active,landing}=read()
    tap(active?'right':'left')
    assert.equal(read().lastStroke.mark,landing)
    assert.equal(read().lastStroke.grade,'perfect')
    assert.equal(read().active,1-active)
  }
  assert.equal(read().score,1)
  assert.equal(read().energy,6)
  press('',read().wait)
  assert.equal(read().rest,true)
  assert.equal(read().energy,6)
  assert.equal(rescue().misses,2)
})
test('移动中最多记最后一键，长按遇门只扣一次，触控走到关闭的门即停',()=>{
  const c=sample('sweep')
  const {press,read,scene}=controls(c)
  press('right');press('up');press('left')
  assert.equal(read().queued,'l')
  press('',30)
  assert.equal(read().moves,2);assert.equal(read().active,1)
  press('up');press('right',200)
  assert.equal(read().bumps,1)
  assert.equal(read().cost,4)
  scene.reset()
  const g=createGestures(c)
  assert.ok(g.tap(872,213,read()))
  for(let t=0;t<100;t++)scene.step(dt,g.step(read())||{})
  assert.equal(read().bumps,1)
  assert.equal(read().actors[0].col,1)
  assert.equal(read().cost,2)
  assert.equal(g.pending(),false)
})
test('直点不替玩家做时机判断或跨越暂停、错局与重开',()=>{
  for(const p of patterns){
    const c=sample(p),g=createGestures(c),s=createScene(c)
    const tap=(x=852,y=493,v=s.snapshot())=>g.tap(x,y,v)
    for(const pair of [[0,0],[NaN,321],[870,540],[-1,124],[400,502]])assert.equal(tap(...pair),false)
    for(const patch of [{mode:'paused'},{seed:99},{world:'invalid'},{phase:'celebrate'},{status:'lost'}])
      assert.equal(tap(852,493,{...s.snapshot(),...patch}),false)
    assert.ok(tap())
    assert.deepEqual(g.step(s.snapshot()),{action:true})
    assert.equal(g.pending(),false)
    s.step(dt,{})
    assert.ok(tap())
    s.reset()
    assert.equal(g.step(s.snapshot()),null)
    assert.equal(g.pending(),false)
    assert.ok(tap())
    g.clear()
    assert.equal(g.step(s.snapshot()),null)
    if(p==='pulse'){
      assert.ok(tap(100,492));assert.deepEqual(g.step(s.snapshot()),{down:true})
    }else{
      assert.ok(tap(77,493));assert.deepEqual(g.step(s.snapshot()),{left:true})
      assert.ok(tap(693,493));assert.deepEqual(g.step(s.snapshot()),{right:true})
    }
  }
})
test('所有种子首关均有可走通的机关顺序、可省和超支的渡口以及可达金心',()=>{
  for(let seed=1;seed<=9999;seed++){
    const start=p=>createScene({...sample(p),seed,difficulty:'hard'}).snapshot()
    const s=start('sweep')
    const a=s.leader,b=1-a
    assert.ok((s.gates[a]-s.plates[a])*s.direction>0&&(s.plates[b]-s.gates[b])*s.direction>0)
    const v=start('switch')
    const walk=(k,j,l)=>v.roads[k].slice(Math.min(j,l),Math.max(j,l)).reduce((x,y)=>x+y,0)
    const expenses=[1,2,3].map(i=>walk(v.leader,v.start,i)+v.fares[i]+2*walk(1-v.leader,i,v.finish))
    assert.equal(Math.min(...expenses)+2,v.energy)
    assert.ok(Math.max(...expenses)>v.energy)
    const w=start('pulse')
    assert.ok(w.window*.44>1/w.period&&w.center>w.window&&w.center<1-w.window&&w.deadline>2*w.period)
  }
})
