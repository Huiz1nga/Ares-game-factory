import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createScene} from '../index.mjs'
import {config,makeDriver,run,replay,tap,path} from './replay.mjs'
const step=(g,input,n)=>{for(let i=0;i<n;i++)g.step(1/60,input);return g.snapshot()}
test('单模块与参数边界。快照修改、非法步长都不能改变真实局面',()=>{
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.equal(src.match(/\bexport\b/g)?.length,1)
  assert.doesNotMatch(src,/\b(import|eval|fetch|window|document|localStorage|Date|setTimeout)\b|Math\.random/)
  for(const change of [{engine:'quest'},{pattern:'switch'},{target:4},{target:6},{seed:0},{seed:10000},{seed:1.2},
    {feel:'unknown'},{world:''},{difficulty:'medium'}])assert.throws(()=>createScene({...config,...change}),TypeError)
  const g=createScene(config),initial=g.snapshot(),v=g.snapshot()
  v.current.pop();v.next.push(3);v.players[1].available=false
  g.step(0,{action:true});g.step(NaN,{action:true})
  assert.deepEqual(g.snapshot(),initial)
  const after=tap(g,'action');after.history[0].score=500
  assert.equal(g.snapshot().history[0].score,1)
  g.reset();assert.deepEqual(g.snapshot(),initial)
})
test('同得一分，下轮阵容不同。轮休经等待不会消失，可换防补救',()=>{
  const a=path(config,['right','action','left','action'])
  const g=createScene(config)
  assert.deepEqual(a[1].current,[0]);assert.equal(a[1].resting,1)
  const b=tap(g,'action')
  assert.deepEqual(a[1].current,b.current);assert.equal(b.score,1);assert.equal(b.resting,0)
  assert.equal(b.needRescue,true);assert.equal(a[1].needRescue,false)
  assert.equal(step(g,{},3600).resting,0)
  const denied=tap(g,'action')
  assert.equal(denied.event,'rest')
  assert.equal(denied.score,1);assert.equal(denied.hearts,3)
  tap(g,'right');const sub=tap(g,'action')
  assert.equal(sub.event,'rescue');assert.equal(sub.hearts,2);assert.equal(sub.resting,1)
  tap(g,'left');const fixed=tap(g,'action')
  assert.equal(fixed.score,2);assert.equal(fixed.hearts,2);assert.equal(a.at(-1).hearts,3)
  const driver=makeDriver(config,{pace:2})
  for(let i=0;i<100;i++)g.step(1/60,driver(g.snapshot(),i))
  assert.equal(g.snapshot().status,'won')
})
test('手感影响连续选人，松键可再选，同帧先选人再确认',()=>{
  const durations=[]
  for(const feel of ['snap','flow','weight']){
    const g=createScene({...config,feel})
    const a=step(g,{right:true},1)
    assert.equal(a.selected,1)
    assert.equal(step(g,{right:true},a.repeatDelay-1).selected,1)
    assert.equal(step(g,{right:true},1).selected,2)
    assert.equal(step(g,{right:true},a.repeatGap).selected,0)
    assert.equal(step(g,{right:true,left:true},50).selected,0)
    g.reset()
    const b=step(g,{right:true,action:true},1)
    assert.equal(b.resting,1);assert.equal(b.score,1)
    assert.equal(step(g,{action:true},300).score,1)
    durations.push([a.repeatDelay,a.repeatGap])
  }
  assert.deepEqual(durations,[[14,8],[24,14],[34,20]])
})
test('540 组实按。三难度、三目标、三手感、四场景、五种子。胜负、复演、删方向、静置与重置',()=>{
  let total=0
  for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7])
    for(const world of ['ink','alpine','dusk','neon'])for(const feel of ['flow','snap','weight'])
      for(const seed of [1,17,42,708,9999]){
        const c={...config,difficulty,target,world,feel,seed}
        const winner=run(c),loser=run(c,{lose:true}),g=createScene(c),initial=g.snapshot()
        assert.equal(winner.status,'won');assert.equal(winner.score,target)
        assert.equal(winner.hearts,initial.maxHearts);assert.equal(winner.history.length,target)
        assert.equal(loser.status,'lost');assert.equal(loser.hearts,0)
        for(const play of [winner,loser]){
          const v=replay(c,play.keys,play.tick+200)
          assert.deepEqual(v.history,play.history)
          assert.equal(v.status,play.status);assert.equal(v.tick,play.tick)
          const d=makeDriver(c,{lose:play===loser})
          for(let j=0;j<play.tick;j++)g.step(1/60,d(g.snapshot(),j))
          assert.deepEqual(g.snapshot(),v);g.reset();assert.deepEqual(g.snapshot(),initial)
        }
        const only=replay(c,winner.keys,winner.tick,k=>k==='action'?k:null)
        assert.ok(only.score<=1);assert.notEqual(only.status,'won')
        assert.equal(step(g,{},900).score,0)
        assert.ok(step(g,{action:true},900).score<=1)
        for(let i=0;i<60;i++)tap(g,'action')
        assert.ok(g.snapshot().score<=1);assert.notEqual(g.snapshot().status,'won')
        total++
      }
  assert.equal(total,540)
})
test('所有 9999 个合法种子的困难七轮可零损通过，轮休不能靠定期确认解开',()=>{
  for(let seed=1;seed<=9999;seed++){
    const c={...config,seed,target:7,difficulty:'hard'}
    const g=createScene(c)
    for(let i=0;i<7;i++){
      const s=g.snapshot(),p=s.players.find(v=>v.available&&v.matches&&!v.neededNext)
      assert.ok(p)
      if(s.current.length===2)assert.ok(s.current.includes(s.next[0]))
      if(p.id!==s.selected)tap(g,(p.id-s.selected+3)%3===1?'right':'left')
      const v=tap(g,'action')
      assert.equal(v.score,i+1);assert.deepEqual(v.current,s.next)
      assert.equal(v.hearts,2)
      const repeat=tap(g,'action')
      assert.equal(repeat.score,v.score);assert.equal(repeat.resting,p.id)
    }
    assert.equal(g.snapshot().status,'won')
  }
})
