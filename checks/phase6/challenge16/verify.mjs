// Re-run from public gameplay only. Negative cases do not change any product asset.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {apply,branches,compact,cut,load,replay} from './replay.mjs'

const sample=load()
const act=[[16,1],[0,1]]
const tap=bit=>[[bit,1],[0,1]]
const exchange=bit=>[...tap(bit),...act,[0,200]]
const focus=s=>[s.cursor,s.selection,s.score,s.moves,s.event]
const setting=scene=>scene.snapshot()

test('#089 从零输入与官方接手一致，等长的左、右、未确认和静置对照',()=>{
  const trunk=replay(sample).snapshot()
  for(const {bit,want} of Object.values(branches)){
    const steps=[...tap(bit),[0,10],...act,[0,10]]
    const a=apply(replay(sample),steps)
    assert.deepEqual(compact(a),want)
    assert.deepEqual(a,apply(replay(sample),steps))
    const without=apply(replay(sample),[...tap(bit),[0,22]])
    assert.equal(without.station,a.station)
    assert.deepEqual(compact(without).slice(1),compact(trunk).slice(1))
    const idle=apply(replay(sample),[[0,24]])
    assert.deepEqual(compact(idle),compact(trunk))
    assert.equal(a.remaining,idle.remaining)
  }
})

test('#089 即使松开，工位移动中的确认仍能自动交单',()=>{
  const s=replay(sample)
  const waiting=apply(s,[[2,1],[16,1],[0,1]])
  assert.deepEqual([waiting.move,waiting.pending,waiting.score],[8,true,1])
  const done=apply(s,[[0,8]])
  assert.deepEqual(compact(done),branches.ArrowRight.want)
  assert.deepEqual([done.move,done.pending],[0,false])
})

test('#089 错版本、丢前缀、吞松手和改时长均不得降级成新局',()=>{
  for(const variant of [
    {...sample,config:{...sample.config,seed:409}},
    {...sample,source:sample.source.slice(1)},
    {...sample,keys:sample.keys.slice(0,-1)},
    {...sample,endTick:sample.endTick+1},
    {...sample,check:'0'.repeat(64)}
  ])assert.throws(()=>replay(variant))
})

test('#092 官方切点先选梨。两种方向分别结算；提前切只会选桃',()=>{
  const picked=cut(92)
  assert.deepEqual([picked.tick,picked.s.animating,...focus(picked.s)],[148,false,10,[10],1,1,'picked'])
  const left=apply(picked.scene,exchange(1))
  const right=apply(cut(92).scene,exchange(2))
  assert.deepEqual([left.score,left.chain,left.moves,left.cleared-picked.s.cleared],[2,1,2,3])
  assert.deepEqual([right.score,right.chain,right.moves,right.cleared-picked.s.cleared],[3,7,2,23])
  const early=cut(92,126)
  assert.equal(early.s.cursor,10)
  assert.deepEqual(early.s.selection,[])
  const miss=apply(early.scene,exchange(2))
  assert.deepEqual(focus(miss),[11,[11],1,1,'picked'])
  assert.deepEqual(miss.board,early.s.board)
})

test('#092 在同一拍上，公开快照完全相等仍可能吞掉下一人的确认',()=>{
  const held=cut(92,128),released=cut(92,126)
  assert.equal(held.runs.at(-1)[0],16)
  assert.deepEqual(apply(released.scene,act),held.s)
  assert.deepEqual(focus(apply(held.scene,act)),[10,[10],1,1,'picked'])
  assert.deepEqual(focus(apply(released.scene,act)),[10,[],1,1,'cancel'])
  const normal=cut(92,130)
  assert.deepEqual(focus(apply(normal.scene,act)),[10,[],1,1,'cancel'])
})

test('#092 未结束动画的最后数拍，零输入尾帧和同快照都不足以交接',()=>{
  const queued=cut(92,398),quiet=cut(92,400)
  const tail=apply(queued.scene,tap(1))
  assert.deepEqual(tail,quiet.s)
  assert.deepEqual([tail.animating,tail.animationLeft,tail.cursor,tail.selection],[true,3,11,[]])
  for(const [scene,expected] of [[queued.scene,10],[quiet.scene,11]]){
    const s=apply(scene,[[0,2],...act])
    assert.deepEqual(focus(s),[expected,[expected],3,2,'picked'])
    assert.deepEqual(s.board,quiet.s.board)
  }
  // At seven ticks remaining that same tap is too early and is discarded.
  const early=cut(92,396).scene
  assert.equal(setting(early).animationLeft,7)
  assert.equal(apply(early,[...tap(1),[0,7]]).cursor,11)
  // A turn-ready handover at 404 has no inherited movement.
  const settled=cut(92,404)
  assert(!settled.s.animating)
  assert.deepEqual(focus(apply(settled.scene,[[0,8]])),focus(settled.s))
  assert.equal(apply(settled.scene,tap(1)).cursor,10)
})
