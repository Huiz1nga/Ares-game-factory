import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import * as replay from './playback.mjs'
import * as reference from '../../phase5c/playback.mjs'
const saved=JSON.parse(await readFile(new URL('./evidence/examples.json',import.meta.url),'utf8'))
const examples=Object.values(saved)
const base={engine:'construct',world:'neon',feel:'flow',difficulty:'hard',target:3,seed:6275,pattern:'sweep'}
const dt=1/60
test('已有六分支的按键、画布触点和重置都能原样复现',async()=>{
  assert.equal(examples.length,6)
  for(const {c,keys,touch,match} of examples){
    assert.ok(match.frames&&match.scores&&match.effects&&match.logic&&match.outcome)
    assert.deepEqual(await replay.tracePair(c),{keys,touch,match})
    assert.deepEqual(await reference.trace(c),keys)
    const g=(await replay.factory(c))(c)
    const raw=replay.fromRuns(keys.runs),finger=replay.touchPlayer(c,touch.taps)
    for(let i=0;i<keys.frame;i++)g.step(dt,raw(g.snapshot(),i))
    assert.equal(await replay.digest(g.snapshot()),keys.end)
    assert.deepEqual(raw(g.snapshot()),{})
    for(let pass=0;pass<2;pass++){
      g.reset();finger.reset()
      for(let t=0;t<touch.frame;t++)g.step(dt,finger.step(g.snapshot(),t).input)
      assert.equal(finger.consumed(),touch.taps.length)
      assert.equal(await replay.digest(g.snapshot()),touch.end)
    }
  }
})
test('每种节奏、分段及得分停顿。共享键盘协议逐项相同，直点时间另外核对',async()=>{
  for(const c0 of [base,{...base,engine:'expedition',pattern:'pulse'}]){
    for(const tempo of ['standard','watch','think','strike','quick','relaxed','steady']){
      const c={...c0,tempo},pair=await replay.tracePair(c)
      assert.deepEqual(pair.keys,await reference.trace(c))
      for(const size of [1,2,3,6]){
        assert.deepEqual(replay.displaySchedule(c,pair.keys,size),reference.displaySchedule(c,pair.keys,size))
        const rows=replay.touchSchedule(c,pair.touch,size)
        assert.equal(rows.reduce((n,r)=>n+r[3],0),pair.touch.frame)
        assert.deepEqual(rows.filter(r=>r[1]!=null).map(r=>r.slice(0,3)),pair.touch.taps)
        assert.ok(Math.abs(rows.reduce((n,r)=>n+r[4],0)-pair.touch.ms)<.500001)
      }
    }
  }
})
test('不完整录制可截断键盘，不猜未完成的目标。例外输入显式拒绝',async()=>{
  for(const engine of ['construct','expedition']){
    const c={...base,engine}
    const pair=await replay.tracePair(c,2)
    assert.equal(pair.keys.frame,2);assert.equal(pair.keys.status,'playing')
    assert.equal(pair.touch,null);assert.equal(pair.match,null)
    assert.deepEqual(pair.keys,await reference.trace(c,2))
    const a=await replay.trace(c,0)
    assert.equal(a.reset,true);assert.deepEqual(a.events,[[0,0]])
    assert.deepEqual(replay.displaySchedule(c,a),[])
  }
  for(const v of [{engine:'none'},{pattern:'none'},{challenge:'decision'}])
    assert.throws(()=>replay.makeDriver({...base,...v}))
  await assert.rejects(()=>replay.trace(base,-1))
  for(const tape of [[[32,1]],[[2,-1]],[[4,0]],[[2,.8]],[[5,1,3]],['bad']])assert.throws(()=>replay.fromRuns(tape))
  for(const list of [[[4,160,120],[4,121,410]],[[0,960,240]],[[0,0,540]],[[0,NaN,40]]])
    assert.throws(()=>replay.touchPlayer(base,list))
})
test('触点错位、漏帧、重复和未受理命令不会静默补发',()=>{
  const p=examples[0],g=replay.factory(p.c)(p.c)
  const player=replay.touchPlayer(p.c,p.touch.taps)
  const s=g.snapshot()
  assert.throws(()=>player.step(s,1))
  player.step(s,0)
  assert.throws(()=>player.step(s,0))
  assert.throws(()=>replay.applyTouches(g,p.c,{taps:[[0,943,529]],frame:10}))
  assert.throws(()=>replay.applyTouches(g,p.c,{taps:[[1,45,43]],frame:1}))
  assert.deepEqual(s,g.snapshot())
})
test('移去按键类别和末次点击，只比较原回放长度内的结果',()=>{
  for(const {c,keys,touch} of examples){
    const g=replay.factory(c)(c)
    for(const bits of [15,16,0]){
      g.reset()
      const s=replay.apply(g,keys.runs,m=>m&bits)
      assert.equal(s.score,0);assert.notEqual(s.status,'won')
      assert.equal(s.ticksExecuted,keys.frame)
    }
    g.reset()
    const s=replay.applyTouches(g,c,{...touch,taps:touch.taps.slice(0,-1)})
    assert.ok(s.score<c.target);assert.equal(s.tick,touch.frame)
  }
})
