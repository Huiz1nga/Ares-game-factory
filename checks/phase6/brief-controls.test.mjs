import test from 'node:test'
import assert from 'node:assert/strict'
import {readWish} from '../../studio/forge/request.mjs'
import {plan,presets} from '../../studio/forge/all.mjs'
import {createScene} from '../../production/forge/survive/index.mjs'
import {actionContext} from '../../library/action-context/index.mjs'
import {scopeIntent} from '../../library/intent-scope/index.mjs'

const base=plan(presets.traverse)
const ideas=['我想自己躲追兵、捡光团。最好是雪山，手感轻快，别替我走。','我要自己躲开追兵、捡光团，最好是雪山，别自动替我走。']
test('manual control survives confirmation, with an explicit world and no forced motion',()=>{
  for(const raw of ideas){
    const direct=readWish(raw,{},base)
    assert.equal(direct.match,null)
    assert.ok(direct.options.some(o=>o.code==='survive.sweep'))
    assert.ok(!direct.shelf.some(o=>['drive','fly'].includes(o.engine)))
    const q=readWish(raw,{code:'survive.sweep'},base)
    assert.equal(q.scope.raw,raw)
    assert.equal(q.match.spec.world,'alpine')
    assert.equal(q.avoid.length,1)
    if(raw.includes('轻快'))assert.equal(q.match.spec.feel,'snap')
    const p=plan(q.match.ids,{picks:q.match.picks})
    assert.equal(p.config.engine,'survive')
    assert.equal(p.config.world,'alpine')
    const idle=createScene(p.config),move=createScene(p.config)
    const start=idle.snapshot()
    for(let i=0;i<69;i++){idle.step(1/60,{});move.step(1/60,{left:true})}
    assert.equal(idle.snapshot().score,0)
    assert.equal(move.snapshot().score,1)
    assert.ok('x' in start)
    assert.deepEqual([idle.snapshot().x,idle.snapshot().y],[start.x,start.y])
  }
  assert.equal(readWish('别替我决定我要玩什么').match,null)
  for(const e of ['drive.switch','fly.sweep'])assert.equal(readWish('我想自己移动，不要自动替我走',{design:e},base).match,null)
})
test('art and previous voices cannot override real, fresh instructions',()=>{
  const cases=[
    ['用夜景当背景，玩左右接音符','pulse.switch'],
    ['画面像水墨山水，人物要等探照灯扫过去再送信','stealth.sweep'],
    ['几个岛之间架桥，把货物送过去','construct.sweep'],
    ['弯道出来就得左右打方向，想开这种车','drive.switch'],
    ['一拨一拨两个一起来追，躲着吃光球','survive.pulse']
  ]
  for(const [s,code] of cases){
    const q=readWish(s,{},base)
    assert.equal(q.options[0]?.code,code,s)
    assert.ok(!q.match,s)
    const c=readWish(s,{code},base)
    assert.equal(c.match?.picks?.[0],'~'+code,s)
  }
  assert.deepEqual(actionContext('主播说，玩左右接音符').actions,[])
  assert.ok(!readWish('拿着照片对证词，找出对不上的车票').match)
  const changed=readWish('原先考虑过打拍子，后来想想还是只想玩推箱子',{},base)
  assert.equal(changed.match?.spec.engine,'logic')
  assert.ok(!changed.keep.some(s=>s.includes('打拍子')))
})
test('in-game card exchange is distinct from replacing the rules of a draft',()=>{
  const input='我想把牌组里旧牌换成新牌，保留当前画风'
  const q=readWish(input,{},base)
  assert.deepEqual(q.avoid,[])
  assert.equal(q.match.picks[0],'~deck.switch')
  assert.deepEqual(q.match.ids.slice(1),base.ids.slice(1))
  assert.equal(readWish(input).match,null)
  assert.deepEqual(scopeIntent('把换牌玩法换成推箱子').avoid,['换牌玩法'])
  assert.deepEqual(scopeIntent('把旧牌玩法换成新牌').avoid,['旧牌玩法'])
})
