import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as deck from '../index.mjs'
import {demo,dt,matrix,account,replay} from './matrix.mjs'
import {makeDriver} from './replay.mjs'

function table(options={}){
  const config={...demo,...options}
  const game=deck.createScene(config),read=game.snapshot,driver=makeDriver(config)
  function hold(n,keys={}){
    for(let i=0;i<n;i++)game.step(dt,keys)
    return read()
  }
  function tap(key){hold(1,{[key]:true});return hold(1)}
  function select(i){
    assert.ok(i>=0&&i<3)
    const d=(i-read().selected+3)%3
    if(d)tap(d===2?'left':'right')
    hold(read().move)
    return read()
  }
  function play(kind){
    select(read().hand.findIndex(card=>card.kind===kind))
    return tap('action')
  }
  function until(test){
    for(let n=0;n<3600;n++){
      const state=read()
      if(test(state))return hold(1) // 松开将本局推进到该状态的确认键
      hold(1,driver(state,n))
    }
    assert.fail('未在限定帧内到达')
  }
  return {game,read,hold,tap,select,play,until}
}
const all=f=>[...f.hand,...f.discard,...f.drawPile]
test('单一导出、无依赖、创建后立即快照和绘制、无效配置与时间',()=>{
  assert.deepEqual(Object.keys(deck),['createScene'])
  const raw=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(raw,/\b(import|eval|Function|fetch|document|window|XMLHttpRequest|WebSocket|requestAnimationFrame|localStorage|sessionStorage|setTimeout|Date)\b|Math\.random|https?:/)
  for(const [field,value] of [['engine','drive'],['seed',0],['seed',1.1],['seed',10000],['world','earth'],['pattern','wind'],['difficulty','expert'],['target',1],['feel',null]]){
    assert.throws(()=>deck.createScene({...demo,[field]:value}),/配置有误/)
  }
  for(const world of ['ink','alpine','dusk','neon']){
    const {game,read}=table({world})
    assert.deepEqual(Object.keys(game).sort(),['draw','reset','snapshot','step'])
    const f=read()
    assert.equal(f.time,0);assert.equal(f.status,'playing');assert.equal(f.score,0)
    let paints=0,depth=0
    const gradient=()=>({addColorStop(){}})
    const ctx=new Proxy({save(){depth++},restore(){depth--},createLinearGradient:gradient,createRadialGradient:gradient},
      {get:(o,k)=>o[k]??(()=>{paints++})})
    game.draw(ctx)
    assert.ok(paints>300);assert.equal(depth,0)
    for(const t of [NaN,0,-1,Infinity])game.step(t,{action:true})
    assert.deepEqual(read(),f)
    const copy=read()
    copy.hand[0].preview.light=999;copy.drawPile.length=0;copy.hand[1].kind=-1
    assert.deepEqual(read(),f)
  }
})
test('相同三张牌，顺序改变点灯结果与累计奖励',()=>{
  const a=table(),b=table()
  a.play(0);const blue=a.play(2);const chain=a.play(4)
  b.play(2);b.play(0);const broken=b.play(4)
  assert.equal(blue.chain,2)
  assert.equal(blue.last.bonus,1)
  assert.equal(chain.last.bonus,3)
  assert.equal(chain.energy,broken.energy)
  assert.equal(chain.chains,1)
  assert.equal(chain.generated,9)
  assert.equal(chain.score,1)
  assert.equal(broken.generated,5)
  assert.equal(broken.score,0)
  assert.equal(chain.bonus-broken.bonus,4)
  assert.deepEqual(chain.discard.map(c=>c.kind),[0,2,4])
  assert.equal(chain.drawPile.length,0)
  a.tap('right');a.hold(a.read().move)
  const after=a.tap('action')
  assert.equal(after.shuffles,1)
  assert.ok(chain.discard.some(c=>c.id===after.last.drawn))
  account(after)
})
test('构筑时换牌移除旧编号，加牌保留旧牌，新牌可以再次洗回',()=>{
  for(const add of [true,false]){
    const b=table({pattern:'switch',difficulty:'easy',target:7})
    const draft=b.until(f=>f.phase==='draft')
    const i=draft.offers.findIndex(c=>c.suit===0)
    const offer=draft.offers[i]
    const oldId=offer.replace.id
    const changed=b.read()
    changed.offers[i].replace.id=999
    assert.equal(b.read().offers[i].replace.id,oldId)
    b.select(i)
    if(add)b.tap('down')
    const next=b.tap('action')
    assert.equal(next.score,draft.score)
    assert.equal(next.plays,draft.plays)
    assert.equal(next.event,add?'add':'swap')
    assert.equal(next.deckSize,add?7:6)
    assert.equal(all(next).some(c=>c.id===oldId),add)
    assert.equal(next.hand[next.selected].kind,6)
    const freshId=next.hand[next.selected].id
    assert.ok(freshId>6)
    const played=b.tap('action')
    assert.equal(played.last.id,freshId)
    assert.equal(played.last.light,1)
    assert.ok(played.discard.some(c=>c.id===freshId))
    let drawn=false
    for(let n=0;n<16;n++){
      b.tap('down')
      const after=b.tap('action')
      account(after)
      if(after.last.drawn===freshId){drawn=true;break}
    }
    assert.ok(drawn)
  }
})
test('换光一种基础牌后仍可加入新牌，牌组长度和身份守恒',()=>{
  const b=table({pattern:'switch',target:5})
  for(let i=0;i<3;i++){
    const draft=b.until(f=>f.phase==='draft')
    const k=draft.offers.findIndex(v=>v.suit===1)
    b.select(k)
    const after=b.tap('action')
    assert.equal(after.event,i<2?'swap':'add')
    assert.equal(after.deckSize,i<2?6:7)
    account(after)
  }
  assert.equal(all(b.read()).filter(c=>c.kind===7).length,3)
})
test('循环路线精确用尽返能，满能耗能多得三点灯光',()=>{
  const a=table({pattern:'sweep'})
  const zero=a.play(4)
  assert.equal(zero.refunds,1)
  assert.equal(zero.energy,2)
  const b=table({pattern:'sweep',difficulty:'easy'})
  assert.equal(b.play(0).energy,5)
  const full=b.play(4)
  assert.equal(full.bursts,1)
  assert.equal(full.last.bonus,3)
  assert.equal(full.generated,6)
  assert.equal(full.energy,3)
  assert.equal(full.score,1)
  const plain=table({pattern:'switch',difficulty:'easy'})
  plain.play(0)
  assert.equal(plain.play(4).score,0)
})
test('能量不足显示回收，切换普通与手动回收，长按不会连出',()=>{
  const b=table({difficulty:'hard'})
  b.select(b.read().hand.findIndex(c=>c.kind===4))
  assert.match(b.read().hint,/能量不足/)
  const one=b.hold(180,{action:true})
  assert.equal(one.plays,1);assert.equal(one.score,0)
  assert.equal(one.energy,2);assert.equal(one.event,'recycle')
  b.hold(1)
  b.tap('right');b.hold(b.read().move)
  assert.equal(b.tap('down').recycle,true)
  assert.equal(b.tap('up').recycle,false)
  b.tap('down')
  const next=b.tap('action')
  assert.equal(next.energy,3)
  assert.equal(next.generated,0)
  assert.equal(next.recycle,false)
})
test('手感决定切换、首次重发与缓冲确认，改向撤消未执行操作',()=>{
  const times=[],delays=[]
  for(const feel of ['snap','flow','weight']){
    const b=table({feel})
    const f=b.hold(1,{action:true,right:true})
    assert.ok(f.pending)
    let n=1
    while(!b.read().plays&&n<22){b.hold(1);n++}
    times.push(n)
    assert.equal(b.read().plays,1)
    b.game.reset()
    b.hold(1,{left:true,action:true})
    b.hold(1,{right:true})
    assert.equal(b.hold(23).plays,0)
    b.game.reset()
    const j=b.hold(1,{right:true}).selected
    n=1
    while(b.read().selected===j&&n<40){b.hold(1,{right:true});n++}
    delays.push(n)
  }
  assert.deepEqual(times,[4,9,16])
  assert.deepEqual(delays,[15,24,32])
})
test('失败冻结、重开重玩，策略不能改写快照',()=>{
  const b=table()
  const first=b.read()
  b.until(f=>f.score===1)
  const closed=b.hold(60*first.seconds)
  assert.equal(closed.status,'lost');assert.equal(closed.score,1)
  assert.deepEqual(b.hold(80,{action:true}),closed)
  b.game.reset()
  assert.deepEqual(b.read(),first)
  function freeze(value){
    if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value)}
    return value
  }
  const drive=makeDriver(demo)
  for(let tick=0;tick<3000&&b.read().status==='playing';tick++){
    const input=drive(freeze(b.read()),tick)
    assert.deepEqual(Object.keys(input).sort(),['action','down','left','right','up'])
    assert.ok(Object.values(input).every(v=>typeof v==='boolean'))
    b.game.step(dt,input)
  }
  assert.equal(b.read().status,'won')
})
test('种子重现，难度影响初始能量、灯光门槛和期限',()=>{
  assert.deepEqual(replay(demo).trace,replay(demo).trace)
  assert.notDeepEqual(replay(demo).trace,replay({...demo,seed:74}).trace)
  const limits=['easy','normal','hard'].map(difficulty=>table({difficulty}).read())
  assert.deepEqual(limits.map(f=>f.energy),[3,2,1])
  assert.deepEqual(limits.map(f=>f.seconds),[103,73,52])
  assert.ok(limits[0].need<limits[1].need&&limits[1].need<limits[2].need)
})
test('三路线、三手感、三难度、三目标、三种子与四世界全组合',()=>{
  const r=matrix()
  assert.deepEqual([r.wins,r.idleLosses],[972,243])
})
