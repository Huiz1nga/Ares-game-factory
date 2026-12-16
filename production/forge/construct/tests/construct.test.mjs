import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createScene} from '../index.mjs'
import * as a from '../adapter.mjs'
import {makeDriver,plan,toward} from './replay.mjs'
import {clockRate,advanceClock} from '../../../../studio/forge/runtime.mjs'
const config=(pattern,changes={})=>({engine:'construct',world:'ink',feel:'flow',seed:581,target:5,difficulty:'normal',pattern,...changes})
const types=['sweep','switch','pulse'],dt=1/60
function tap(g,k){
  g.step(dt,{[k]:true});g.step(dt,{})
}
function visit(g,id){
  let from=g.snapshot().selected
  for(let i=0;i<12&&from!==id;i++){
    tap(g,toward(from,id))
    from=g.snapshot().selected
  }
  assert.equal(from,id)
}
function edit(g,id){visit(g,id);tap(g,'action')}
function point(id){return [76+100*(id%7),88+81*Math.floor(id/7)]}
function click(g,gesture,id){
  assert.equal(gesture.tap(...point(id),g.snapshot()),true)
  for(let n=0;gesture.pending()&&n<24;n++)g.step(dt,gesture.step(g.snapshot())||{})
  assert.equal(gesture.pending(),false)
  g.step(dt,{})
}
test('单文件入口与适配器契约，非法值拒绝',()=>{
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.deepEqual(src.match(/\bexport\b/g),['export'])
  assert.doesNotMatch(src,/\b(import|fetch|eval|window|document|localStorage|Date|setTimeout)\b|Math\.random/)
  const c=config('pulse')
  for(const bad of [{seed:0},{seed:10000},{seed:1.5},{target:4},{feel:'fast'},{world:'wind'},{difficulty:'free'},{pattern:'unknown'}]){
    assert.throws(()=>createScene({...c,...bad}),TypeError)
  }
  for(const p of types){
    const cfg=config(p)
    assert.deepEqual(Object.keys(createScene(cfg)).sort(),['draw','reset','snapshot','step'])
    assert.equal(a.controlScheme(cfg)[2],true)
    assert.ok(a.firstStep(cfg).length>10&&a.decisionFor(cfg).alternative)
    assert.ok(a.explainFeel(cfg).how.includes('毫秒'))
  }
  for(const api of Object.values(a))assert.equal(api({...c,engine:'another'}),null)
})
test('公开快照可脱离游戏修改，静置与持续动作不得分',()=>{
  for(const p of types){
    const g=createScene(config(p)),s=g.snapshot()
    const copy=structuredClone(s)
    s.rocks.push(99);s.grid.fill('rock');s.built.push(3);s.houses.length=0
    if(s.shape.length)s.shape[0][0]=12
    assert.deepEqual(g.snapshot(),copy)
    for(let j=0;j<1500;j++)g.step(dt,{})
    assert.equal(g.snapshot().score,0)
    for(let j=0;j<900;j++)g.step(dt,{action:true})
    assert.equal(g.snapshot().placed,1)
    tap(g,'right');tap(g,'left');tap(g,'action')
    assert.equal(g.snapshot().stock,copy.stock)
    assert.equal(g.snapshot().removed,1)
    assert.equal(g.snapshot().score,0)
  }
})
test('自由搭建不依赖相邻解锁，材料不足保留地形，拆回可继续',()=>{
  for(const p of types){
    const g=createScene(config(p)),s=g.snapshot()
    const islands=s.grid.flatMap((k,i)=>k==='sea'?[i]:[])
    const cells=[islands.at(-1),...islands.slice(0,s.capacity-1)]
    for(const id of cells)edit(g,id)
    const extra=islands[s.capacity]
    edit(g,extra)
    assert.equal(g.snapshot().event,'empty')
    assert.deepEqual(g.snapshot().built,cells)
    edit(g,cells[0]);edit(g,extra)
    assert.ok(g.snapshot().built.includes(extra))
    assert.equal(g.snapshot().stock,0)
  }
})
test('未达标试送先提醒，移开可撤，连续两次才失心，终局冻结可重开',()=>{
  for(const p of types){
    const g=createScene(config(p)),init=g.snapshot(),id=init.grid.indexOf('goal')
    edit(g,id)
    assert.equal(g.snapshot().armed,id);assert.equal(g.snapshot().lives,init.lives)
    visit(g,init.selected);assert.equal(g.snapshot().armed,-1)
    for(let i=0;i<init.lives;i++){edit(g,id);edit(g,id)}
    const lost=g.snapshot()
    assert.equal(lost.status,'lost');assert.equal(lost.score,0)
    tap(g,'action');assert.deepEqual(g.snapshot(),lost)
    g.reset();assert.deepEqual(g.snapshot(),init)
  }
})
test('连通后选礼屋再选实际码头，拆桥取消，送完新增可复用起点',()=>{
  const c=config('sweep'),g=createScene(c)
  const path=plan(g.snapshot()),goal=path.at(-1)
  for(const id of path)edit(g,id)
  const booked=g.snapshot()
  assert.equal(booked.pickup,goal)
  assert.deepEqual(booked.origins,[booked.home])
  edit(g,path[0]);assert.equal(g.snapshot().pickup,-1)
  assert.ok(!g.snapshot().ready.includes(goal))
  edit(g,path[0]);edit(g,goal);edit(g,booked.home)
  const sent=g.snapshot()
  assert.ok(sent.remaining>0&&sent.route.length>=3)
  assert.equal(sent.route[0],sent.home);assert.equal(sent.route.at(-1),goal)
  assert.ok(sent.route.slice(1,-1).every(i=>sent.built.includes(i)))
  while(g.snapshot().remaining)g.step(dt,{})
  assert.deepEqual(g.snapshot().docks,[goal]);assert.equal(g.snapshot().score,1)
})
test('同一张岛图允许多种拼法，验证实际占地差异和后续回收',()=>{
  let checked=0
  for(let seed=1;seed<=60&&checked<4;seed++){
    const cfg=config('switch',{seed,difficulty:'easy'}),g=createScene(cfg),s=g.snapshot()
    const fits=[]
    let shape=s.shape
    for(let k=0;k<4;k++){
      const ids=shape.slice(1).map(([x,y])=>s.pin+x+7*y).sort((a,b)=>a-b)
      if(ids.every(i=>s.grid[i]==='sea')&&!fits.some(previous=>String(previous)===String(ids)))fits.push(ids)
      shape=shape.map(([x,y])=>[-y,x])
    }
    if(fits.length<2)continue
    const boards=[]
    for(const ids of fits.slice(0,2)){
      g.reset()
      for(const id of ids)edit(g,id)
      assert.deepEqual(g.snapshot().ready,[s.pin])
      edit(g,s.pin)
      while(g.snapshot().remaining)g.step(dt,{})
      const next=g.snapshot()
      assert.notEqual(next.pin,s.pin)
      assert.deepEqual(next.last.tiles,ids)
      assert.deepEqual(next.built,ids.filter(i=>i!==next.pin))
      boards.push(next.built)
    }
    assert.notDeepEqual(boards[0],boards[1]);checked++
  }
  assert.equal(checked,4)
})
test('筑堤需要真实封口和水面大小，拆一段堤石后判定随之变化',()=>{
  const c=config('pulse',{difficulty:'hard'}),g=createScene(c)
  const s=g.snapshot()
  assert.ok(s.openSea)
  const jobs=plan(s),id=jobs.pop()
  for(const j of jobs)edit(g,j)
  const done=g.snapshot()
  assert.deepEqual(done.ready,[id]);assert.equal(done.openSea,false)
  assert.equal(done.water.length,done.quota)
  edit(g,jobs[0])
  assert.equal(g.snapshot().ready.length,0)
  assert.ok(g.snapshot().water.length>done.quota)
  edit(g,jobs[0]);edit(g,id)
  while(g.snapshot().remaining)g.step(dt,{})
  assert.equal(g.snapshot().score,1)
  assert.notEqual(g.snapshot().quota,s.quota)
})
test('公开输入驱动器可连续重开，分数逐个交付，终局不超分',()=>{
  for(const p of types){
    const c=config(p,{target:7,difficulty:'hard'}),g=createScene(c),driver=makeDriver(c)
    const sets=[]
    for(let k=0;k<2;k++){
      g.reset()
      let s=g.snapshot()
      const scores=[0]
      for(let i=0;i<3600&&s.status==='playing';i++){
        g.step(dt,driver(s,i));s=g.snapshot()
        if(s.score!==scores.at(-1))scores.push(s.score)
      }
      assert.deepEqual(scores,[0,1,2,3,4,5,6,7])
      assert.equal(s.status,'won')
      tap(g,'action');assert.deepEqual(g.snapshot(),s);sets.push(s)
    }
    assert.deepEqual(...sets)
  }
})
test('触控仅换算方向与一次确认，空白、过期、中断、重置不误提交',()=>{
  for(const p of types){
    const c=config(p),t=a.createGestures(c),g=createScene(c),s=g.snapshot()
    for(const xy of [[0,0],[842,280],[200,510],[125,88],[NaN,36],point(s.rocks[0])]){
      assert.equal(t.tap(...xy,s),false)
    }
    assert.equal(t.tap(...point(s.selected),{...s,mode:'paused'}),false)
    const id=s.grid.lastIndexOf('sea')
    assert.ok(t.tap(...point(id),s))
    const moved=t.step(s)
    assert.ok(!moved.action)
    g.step(dt,moved);g.reset()
    assert.equal(t.step(g.snapshot()),null);assert.ok(!t.pending())
    assert.ok(t.tap(...point(id),g.snapshot()))
    tap(g,'right');assert.equal(t.step(g.snapshot()),null)
    assert.ok(t.tap(...point(id),g.snapshot()))
    t.clear();assert.ok(!t.pending());assert.equal(g.snapshot().placed,0)
    click(g,t,id);assert.equal(g.snapshot().placed,1)
    click(g,t,id);assert.equal(g.snapshot().removed,1)
    for(let i=0;i<3&&g.snapshot().score===0;i++){
      for(const tile of plan(g.snapshot()))click(g,t,tile)
      while(g.snapshot().remaining)g.step(dt,{})
    }
    assert.equal(g.snapshot().score,1)
  }
})
test('七种公开时钟和三种布局下，同一演示输入产生三个不同终点',()=>{
  for(const p of types)for(const tempo of ['standard','steady','quick','relaxed','watch','think','strike']){
    const endpoints=[]
    let ref
    for(const feel of ['snap','flow','weight']){
      const cfg=config(p,{feel,tempo}),g=createScene(cfg),demo=a.makeDemo(cfg)
      let debt=0
      const keys=Array.from({length:demo.frames},(_,t)=>demo.keys(t))
      if(ref)assert.deepEqual(keys,ref)
      ref=keys
      for(const input of keys)debt=advanceClock(debt,clockRate(cfg,!!input.right,0)/60,dt=>g.step(dt,input))
      const s=g.snapshot()
      assert.equal(s.score,0);assert.equal(s.placed,0)
      assert.ok(demo.metric(s).includes('列'))
      endpoints.push(1+s.selected%7)
    }
    assert.deepEqual(endpoints,tempo==='relaxed'?[6,4,3]:[7,5,4])
  }
})
test('现场 PNG、源码和 12 组首份礼物的证据可追溯',()=>{
  const read=p=>readFileSync(new URL(p,import.meta.url))
  const hash=b=>createHash('sha256').update(b).digest('hex')
  for(const [dir,key] of [['places','look'],['player','player']]){
    const info=JSON.parse(read('../evidence/'+dir+'/'+key+'.json'))
    assert.deepEqual(info.errors,[]);assert.deepEqual(info.outside,[])
    for(const n of ['index','adapter'])assert.equal(info.sources['../'+n+'.mjs'],hash(read('../'+n+'.mjs')))
    for(const f of info.photos)assert.equal(f.sha256,hash(read('../evidence/'+dir+'/'+f.name)))
    if(info.checks){
      assert.equal(info.checks.length,12)
      assert.ok(info.checks.every(r=>r.score===1&&r.initial===r.reclaimed&&r.initial===r.placed+1))
    }else assert.equal(info.views.length,24)
  }
})
