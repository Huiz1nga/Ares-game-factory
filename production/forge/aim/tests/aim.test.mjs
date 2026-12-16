import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as runtime from '../index.mjs'
import {makeDriver} from './replay.mjs'

const base={engine:'aim',pattern:'sweep',seed:37,feel:'flow',target:5,difficulty:'normal',world:'alpine'}
const patterns=['sweep','switch','pulse'],worlds=['ink','neon','alpine','dusk']
const fresh=(opt={})=>runtime.createScene({...base,...opt})
const drive=makeDriver(base)
function steps(g,n,key={}){
  for(let i=0;i<n;i++)g.step(1/60,key)
  return g.snapshot()
}
function until(g,predicate,input=drive,limit=1000){
  let s=g.snapshot()
  for(let i=0;!predicate(s)&&i<limit;i++){
    assert.equal(s.status,'playing')
    const next=input(s,s.tick)
    g.step(1/60,next)
    s=g.snapshot()
  }
  assert.ok(predicate(s),'预期条件未触发')
  return s
}
function replay(g,config=base){
  const driver=makeDriver(config)
  const s=until(g,s=>s.status!=='playing',driver,3600)
  assert.equal(s.status,'won');assert.equal(s.score,config.target)
  assert.equal(s.misses,0);assert.equal(s.clicks,config.target)
  assert.equal(s.captured.length,config.target)
  return s
}

test('单一命名导出，配置校验，初始快照独立，静置一分钟和只移动都不得分',()=>{
  assert.deepEqual(Object.keys(runtime),['createScene'])
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(import|document|window|fetch|eval|XMLHttpRequest|WebSocket)\b/)
  for(const bad of [{world:'bogus'},{target:4},{engine:'x'},{pattern:'x'},{seed:0},{seed:10000},
    {seed:2.1},{difficulty:'x'},{feel:'x'}])assert.throws(()=>fresh(bad),TypeError)
  for(const pattern of patterns){
    const g=fresh({pattern}),start=g.snapshot(),copy=g.snapshot()
    assert.equal(start.status,'playing');assert.equal(start.score,0)
    assert.equal(start.x,480);assert.equal(start.y,270)
    copy.subject.x=-1
    if(copy.points.length)copy.points[0].x=-1
    if(copy.covers.length)copy.covers[0].x=-1
    assert.deepEqual(g.snapshot(),start)
    const idle=steps(g,3600)
    assert.equal(idle.status,'playing');assert.equal(idle.score,0)
    assert.equal(idle.clicks,0);assert.notDeepEqual(idle.subject,start.subject)
    const move=steps(g,500,{right:true,down:true})
    assert.equal(move.score,0);assert.equal(move.x,921);assert.equal(move.y,450)
    g.reset();assert.deepEqual(g.snapshot(),start)
  }
})

test('只认动作按下沿，提前拍摄无效，跟稳所需帧数与命中时点一致',()=>{
  const g=fresh()
  const first=until(g,s=>s.aligned)
  assert.equal(first.ready,false);assert.equal(first.focus,1/first.focusFrames)
  const early=steps(g,1,{action:true})
  assert.equal(early.event,'early');assert.equal(early.misses,1)
  assert.equal(steps(g,120,{action:true}).clicks,1)
  g.reset()
  let count=0
  const lock=until(g,s=>s.ready,s=>{
    count=s.aligned?count+1:0
    return drive(s,s.tick)
  })
  assert.equal(lock.focus,1);assert.equal(lock.focusFrames,count+1)
  const hit=steps(g,1,{action:true})
  assert.equal(hit.score,1);assert.equal(hit.streak,1)
  assert.deepEqual(hit.captured,[{x:lock.subject.x,y:lock.subject.y,tick:lock.tick}])
  assert.equal(steps(g,480).streak,0)
  assert.equal(g.snapshot().best,1)
})

test('离开绿环的短暂余量不超过七帧，叶片遮挡立即使其失效',()=>{
  for(const pattern of ['sweep','switch']){
    const g=fresh({pattern}),lock=until(g,s=>s.ready)
    let grace=0
    for(let i=0;i<420;i++){
      const s=steps(g,1)
      if(!s.visible){
        assert.equal(s.ready,false);assert.equal(s.graceFrames,0)
      }
      if(s.graceFrames){
        grace++
        assert.ok(s.ready)
        assert.ok(s.graceFrames<=7)
        assert.ok(Math.hypot(s.x-s.subject.x,s.y-s.subject.y)<=s.radius+14)
      }
      assert.equal(s.score,lock.score)
    }
    assert.ok(grace>0)
  }
})

test('叶片真实遮挡，对准被遮住的精灵会失误，露头后能拍',()=>{
  const g=fresh({pattern:'switch'})
  const hidden=until(g,s=>!s.visible&&s.aligned,s=>drive({...s,ready:false}))
  assert.ok(hidden.covers.some(l=>((hidden.subject.x-l.x)/l.rx)**2+((hidden.subject.y-l.y)/l.ry)**2<=1))
  assert.equal(hidden.ready,false)
  const fail=steps(g,1,{action:true})
  assert.equal(fail.score,0);assert.equal(fail.event,'covered');assert.equal(fail.misses,1)
  steps(g,1)
  const lock=until(g,s=>s.ready)
  assert.equal(lock.visible,true)
  assert.equal(steps(g,1,{action:true}).score,1)
})

test('星图不可跳号，已连节点固定，后续光点继续移动，正确连拍后有连击',()=>{
  const g=fresh({pattern:'pulse'})
  until(g,s=>Math.hypot(s.x-s.points[1].x,s.y-s.points[1].y)<24,s=>drive({...s,ready:false,subject:s.points[1]}))
  const wrong=steps(g,1,{action:true})
  assert.equal(wrong.event,'order');assert.equal(wrong.score,0)
  steps(g,1)
  const hit=until(g,s=>s.score===1)
  assert.equal(hit.points[0].state,'lit');assert.equal(hit.points[1].state,'next')
  const after=steps(g,20)
  assert.deepEqual(hit.points[0],after.points[0])
  assert.notDeepEqual(hit.points[1],after.points[1])
  const combo=until(g,s=>s.score===2)
  assert.equal(combo.streak,2);assert.equal(combo.best,2)
  steps(g,1)
  const miss=steps(g,1,{action:true})
  assert.equal(miss.streak,0);assert.equal(miss.best,2)
})

test('三个手感改变加速、松手惯性和精调容差，难度影响容错、追踪和运动',()=>{
  const motion=['snap','flow','weight'].map(feel=>{
    const g=fresh({feel}),first=steps(g,2,{right:true})
    steps(g,23,{right:true})
    return [first.vx,steps(g,6).vx,first.radius]
  })
  assert.ok(motion[0][0]>motion[1][0]&&motion[1][0]>motion[2][0])
  assert.ok(motion[0][1]<motion[1][1]&&motion[1][1]<motion[2][1])
  assert.equal(new Set(motion.map(m=>m[2])).size,3)
  const levels=['easy','normal','hard'].map(difficulty=>steps(fresh({difficulty}),40))
  assert.deepEqual(levels.map(s=>s.allowance),[9,6,4])
  assert.deepEqual(levels.map(s=>s.focusFrames),[8,12,15])
  assert.deepEqual(levels.map(s=>s.radius),[62,52,44])
  assert.equal(new Set(levels.map(s=>s.subject.x)).size,3)
  for(const pattern of patterns){
    const a=steps(fresh({pattern}),60)
    for(const world of worlds)assert.deepEqual(a,steps(fresh({pattern,world}),60))
    assert.notDeepEqual(a.subject,steps(fresh({pattern,seed:28}),60).subject)
  }
})

test('用尽误拍次数判负，终局停止，重开同题可赢',()=>{
  for(const pattern of patterns){
    const g=fresh({pattern}),start=g.snapshot()
    steps(g,200,{left:true,up:true})
    for(let i=0;i<start.allowance;i++){
      steps(g,1,{action:true});steps(g,3)
    }
    const lost=g.snapshot()
    assert.equal(lost.status,'lost');assert.equal(lost.score,0);assert.equal(lost.remaining,0)
    assert.deepEqual(steps(g,61,{action:true,right:true}),lost)
    g.reset();assert.deepEqual(g.snapshot(),start)
    const end=replay(g,{...base,pattern})
    assert.deepEqual(steps(g,30,{action:true}),end)
    g.reset();assert.deepEqual(g.snapshot(),start)
  }
})

test('四场景、三机制、三手感、三难度、三目标和三个边界或中间种子，共 972 局',()=>{
  let count=0,shortest=Infinity,longest=0
  for(const pattern of patterns)for(const world of worlds)for(const feel of ['snap','weight','flow'])
    for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7])for(const seed of [1,251,9999]){
      const cfg={...base,pattern,world,feel,difficulty,target,seed}
      const g=fresh(cfg),initial=g.snapshot()
      const s=replay(g,cfg)
      count++;shortest=Math.min(shortest,s.tick);longest=Math.max(longest,s.tick)
      g.reset();assert.deepEqual(g.snapshot(),initial)
    }
  assert.equal(count,972)
  console.log({count,shortest,longest})
})
