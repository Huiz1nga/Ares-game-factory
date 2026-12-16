import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {createScene} from '../index.mjs'
import {config,apply,replay,run,makeDriver} from './replay.mjs'
function step(g,input,n){
  for(let j=0;j<n;j++)g.step(1/60,input)
  return g.snapshot()
}
test('自包含导出、参数、可复位且快照只读',()=>{
  const source=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.equal(source.match(/\bexport\b/g).length,1)
  assert.doesNotMatch(source,/\b(import|eval|window|document|localStorage|fetch|Date|setTimeout)\b|Math\.random/)
  for(const patch of [{engine:'story'},{pattern:'pulse'},{target:4},{target:6},{seed:0},{seed:10000},{seed:.5},{feel:'slow'},{world:'space'},{difficulty:'medium'}])
    assert.throws(()=>createScene({...config,...patch}),TypeError)
  const g=createScene(config),start=g.snapshot()
  const s=g.snapshot()
  s.options[0].gain=100;s.selected=1;s.history.push('ignored')
  g.step(0,{action:true});g.step(NaN,{action:true})
  assert.deepEqual(g.snapshot(),start)
  const after=apply(g,'ARA')
  after.history[0].id='give';after.last.id='walk'
  assert.equal(g.snapshot().history[0].id,'keep');assert.equal(g.snapshot().last.id,'lamp')
  g.reset();assert.deepEqual(g.snapshot(),start)
})
test('第一步只写约定，互换专属路线。差额拒绝，不能预支或凭等待恢复',()=>{
  const keep=step(createScene(config),{action:true},1)
  const g=createScene(config),give=step(g,{right:true,action:true},1)
  assert.deepEqual([keep.route,keep.bag,keep.favor,keep.score],['lamp',2,0,0])
  assert.deepEqual([give.route,give.bag,give.favor,give.score],['boat',0,2,0])
  assert.deepEqual(keep.options.map(v=>v.id),['walk','lamp'])
  assert.deepEqual(give.options.map(v=>v.id),['boat','walk'])
  assert.equal(give.options[0].available,false)
  const short=apply(g,'LA')
  assert.equal(short.event,'short');assert.equal(short.history.length,1)
  const still=step(g,{},3600)
  assert.deepEqual([still.score,still.favor,still.time],[0,2,2])
  const rescue=apply(g,'RA')
  assert.deepEqual([rescue.score,rescue.favor,rescue.time],[1,2,1])
})
test('同得一分，第一封先省油会改变第二封可用路线',()=>{
  const direct=replay(config,'ARALA'),walk=replay(config,'AAA')
  assert.equal(direct.score,1);assert.equal(walk.score,1)
  assert.equal(direct.weather,'tide');assert.equal(walk.weather,'tide')
  assert.equal(direct.route,'lamp');assert.equal(walk.route,'lamp')
  assert.deepEqual([direct.bag,direct.time,direct.options[1].available],[3,2,false])
  assert.deepEqual([walk.bag,walk.time,walk.options[1].available],[4,1,true])
  const a=replay(config,'ARALARA'),b=replay(config,'AAARA')
  assert.equal(a.event,'short');assert.equal(a.score,1)
  assert.equal(b.event,'delivered');assert.equal(b.score,2)
  assert.equal(b.bag,0);assert.equal(b.time,1)
})
test('左右起手分别能赢，强行走另一边也能主动花余时补救。可在相同种子选择不同结尾',()=>{
  for(const seed of [41,42])for(const difficulty of ['easy','normal','hard']){
    const c={...config,seed,difficulty,target:3}
    const best=run(c).s
    assert.equal(best.history[1].id,seed%2?'boat':'lamp')
    const g=createScene(c),driver=makeDriver(c,{pace:2})
    let s=apply(g,seed%2?'AA':'RAA')
    assert.equal(s.score,1)
    assert.equal(s.time,best.time-1)
    for(let t=0;t<80&&s.status==='playing';t++){
      g.step(1/60,driver(s,t));s=g.snapshot()
    }
    assert.equal(s.status,'won')
    const walkLast=run(c).keys.slice(0,-2)+'A'
    const other=replay(c,walkLast)
    assert.equal(other.status,'won');assert.notEqual(best.ending,other.ending)
  }
})
test('方向按住时三档续选时长，确认只触发按下沿',()=>{
  for(const [i,feel] of ['snap','flow','weight'].entries()){
    const g=createScene({...config,feel})
    const r=step(g,{right:true},1)
    assert.equal(r.selected,1)
    assert.equal(step(g,{right:true},[20,32,44][i]-1).selected,1)
    assert.equal(step(g,{right:true},1).selected,0)
    assert.equal(step(g,{right:true},[12,20,28][i]).selected,1)
    const held=step(g,{action:true},600)
    assert.equal(held.phase,'dispatch')
    assert.equal(held.history.length,1)
    assert.equal(held.score,0)
  }
})
test('540 组完整运行，逐键重放、删方向、固定确认、静置与终局复位',()=>{
  let count=0
  for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7])
    for(const world of ['ink','alpine','dusk','neon'])for(const feel of ['flow','snap','weight'])
      for(const seed of [1,2,42,108,9999]){
        const c={...config,difficulty,target,world,feel,seed}
        const {keys,s}=run(c),lose=run(c,{lose:true})
        assert.equal(s.status,'won');assert.equal(s.score,target)
        assert.equal(s.time,s.maxTime);assert.equal(s.history.length,2*target)
        assert.equal(lose.s.status,'lost');assert.equal(lose.s.score,lose.s.maxTime)
        assert.deepEqual(replay(c,keys).history,s.history)
        assert.equal(replay(c,keys.replace(/[LR]/g,'')).status,'lost')
        const g=createScene(c),start=g.snapshot()
        assert.equal(step(g,{},600).score,0)
        const late=apply(g,lose.keys)
        assert.deepEqual(step(g,{right:true},100),late)
        g.reset();assert.deepEqual(g.snapshot(),start)
        const win=apply(g,keys)
        assert.deepEqual(step(g,{action:true},120),win)
        g.reset();assert.deepEqual(g.snapshot(),start)
        count++
      }
  assert.equal(count,540)
})
test('困难长局全部种子可按当前天气无损通关，按确认只走岸路会失败',()=>{
  for(let seed=1;seed<=9999;seed++){
    const c={...config,seed,difficulty:'hard',target:7}
    const {s}=run(c,{pace:2})
    assert.equal(s.status,'won');assert.equal(s.time,1)
    assert.equal(replay(c,'AAAA').status,'lost')
  }
})
