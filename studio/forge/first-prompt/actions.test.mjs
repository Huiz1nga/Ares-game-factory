// Scripted inputs only in development. No test data, replays or controls in index.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openingPrompt} from './index.mjs'
import {base,make,matrix,tap,key,readPrompt} from './probe.mjs'

const patterns=['sweep','switch','pulse']
const text=q=>Object.values(q).join(' ')
const close=(a,b)=>Math.abs(a-b)<1e-6

test('workshop • gather, process, fulfil on 216 starts, preserve the site names and costs',()=>{
  let n=0, builds=0, overBudget=0
  for(const {c} of matrix()){
    if(c.engine!=='workshop')continue
    const g=make(c),s=g.snapshot(),p=readPrompt(c,g)
    assert.deepEqual(s.available,[true,false,false,false])
    assert.ok(p.check.includes(s.station))
    assert.ok(p.check.includes(String(s.crop)+(c.pattern==='switch'?'袋':'份')+s.rawName))
    assert.equal(readPrompt(c,g).question,p.question)
    const gathered=tap(g,'a')
    assert.equal(gathered.raw,s.crop)
    assert.equal(gathered.coins,s.coins-s.restock)
    assert.equal(gathered.score,0)
    const after=readPrompt(c,g)
    assert.ok(after&&after.question!==p.question)
    assert.equal(openingPrompt(c,key(g,'r',1)),null)
    const arrived=key(g,'',22)
    assert.ok(text(after).includes(arrived.station))
    const made=tap(g,'a')
    assert.equal(made.goods,1)
    assert.equal(made.raw,s.crop-s.recipe)
    assert.equal(made.score,0)
    const offer=readPrompt(c,g)
    tap(g,'r')
    assert.ok(text(offer).includes(g.snapshot().station))
    const sold=tap(g,'a')
    assert.equal(sold.coins,made.coins+made.order.reward)
    assert.equal(sold.score,1)
    assert.equal(sold.goods,0)
    assert.equal(readPrompt(c,g),null)
    n++

    // A second route spends the same two logs, or tests a different price.
    if(c.pattern==='sweep'){
      const b=make(c)
      tap(b,'a');tap(b,'l')
      const built=tap(b,'a')
      assert.ok(after.question.includes(gathered.upgrade.name))
      assert.equal(built.coins,s.coins-gathered.upgrade.price)
      assert.equal(built.raw,s.crop-gathered.upgrade.wood)
      assert.ok(built.rawLimit>s.rawLimit&&built.level>0)
      assert.equal(built.score,0)
      builds++
    }else if(c.pattern==='switch'&&made.order.budget<made.order.high){
      const b=make(c)
      tap(b,'a');tap(b,'r');tap(b,'a');tap(b,'r')
      const quoted=tap(b,'u')
      assert.equal(quoted.order.accepted,false)
      assert.ok(text(readPrompt(c,b)).includes('扣时间'))
      const rejected=tap(b,'a')
      assert.equal(rejected.score,0)
      assert.ok(rejected.penalty>0)
      assert.equal(rejected.goods,made.goods)
      overBudget++
    }
  }
  assert.equal(n,216)
  assert.equal(builds,72)
  assert.ok(overBudget>0)
})

test('traverse • the two forks share a finish, entering at speed is not enough',()=>{
  // Recorded keyboard starts extended to the first lantern, seed 7269, weight.
  for(const pattern of patterns){
    const c=base('traverse.'+pattern)
    const paths=['spring','near'].map(which=>{
      const g=make(c),s=g.snapshot(),q=readPrompt(c,g)
      const spring=which==='spring',short=pattern==='pulse'
      assert.ok(q.question.includes(spring?'左边蓝泉':'右边近路'))
      key(g,spring?'ul':'ur',90)
      const midway=key(g,'u',62)
      assert.equal(midway.visited,Number(spring))
      assert.equal(midway.score,0)
      if(spring)assert.equal(readPrompt(c,g),null)
      key(g,spring?'ur':'ul',spring?(short?130:180):32)
      const near=key(g,'u',spring?(short?0:22):(short?65:119))
      assert.ok(Math.hypot(near.x-s.next.goal.x,near.z-s.next.goal.z)<s.capture)
      assert.ok(near.speed>0)
      assert.equal(near.score,0)
      const still=key(g,'',42)
      assert.ok(close(still.speed,0))
      assert.equal(still.score,1)
      assert.equal(still.branches[0],which)
      assert.equal(readPrompt(c,g),null)
      return still
    })
    assert.ok(paths[0].fuel>paths[1].fuel)
    assert.ok(paths[1].travel<paths[0].travel)
  }
})

test('survive • two actual pickups, each scores once and discards the other option',()=>{
  for(const pattern of patterns){
    const c=base('survive.'+pattern)
    for(const [d,k] of [['ru','gold'],['ld','wind']]){
      const g=make(c),s=g.snapshot(),p=readPrompt(c,g)
      assert.ok(p.question.includes(k==='gold'?'右偏上的盾':'左偏下的双箭头'))
      key(g,d,16)
      const t=key(g,d[0],54)
      assert.equal(t.score,1)
      assert.equal(t.hp,s.hp)
      assert.equal(t.gold+t.wind,1)
      assert.equal(t[k],1)
      assert.equal(t.shield,Number(k==='gold'))
      assert.equal(t.speed>s.speed,k==='wind')
      assert.equal(t.recharge<s.recharge,k==='wind')
      assert.ok(!t.cores.some(a=>s.cores.some(b=>close(a.x,b.x)&&close(a.y,b.y))))
      assert.equal(readPrompt(c,g),null)
      g.reset()
      assert.deepEqual(readPrompt(c,g),p)
    }
    const fresh=make(c)
    assert.equal(openingPrompt(c,key(fresh,'la',1)),null,'do not cover dodge feedback')
    assert.equal(openingPrompt(c,{...make(c).snapshot(),cores:[{},{}]}),null)
  }
})

test('dispatch • first window, no hint for queued commands, distinguish inbound and arrived',()=>{
  const c=base('dispatch.pulse'),g=make(c),s=g.snapshot()
  assert.equal(s.window.need,2)
  assert.equal(s.upcoming.need,1)
  assert.match(readPrompt(c,g).question,/西港要2艇/)
  assert.equal(openingPrompt(c,key(g,'la',1)),null)
  key(g,'',16);key(g,'a',1)
  assert.match(readPrompt(c,g).check,/已到0艇，在途2艇/)
  key(g,'',s.flight)
  assert.match(readPrompt(c,g).check,/已到2艇，在途0艇/)
  key(g,'',s.window.due-g.snapshot().tick)
  assert.equal(g.snapshot().score,1)
  assert.equal(readPrompt(c,g),null)
})

test('invalid or unrelated fields must not turn into hints or reveal hidden moves',()=>{
  for(const type of ['logic','collect','tactics','merge','deduce','circuit','settle','story']){
    for(const pattern of patterns){
      const c=base(type+'.'+pattern),s=make(c).snapshot()
      const q=openingPrompt(c,s)
      for(const extra of [{suggested:[31,42]},{answer:'选择答案'},{solution:'执行操作'},{hint:'<img>'},{verdict:true}]){
        assert.deepEqual(openingPrompt(c,{...s,...extra}),q)
      }
      for(const e of [{mode:'paused'},{mode:'lost'},{status:'won'},{pending:true},{animating:true},{score:1}])
        assert.equal(openingPrompt(c,{...s,...e}),null)
    }
  }
})
