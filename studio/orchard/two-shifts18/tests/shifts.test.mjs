import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {marketEngine} from '../../market16/market.mjs'
import {twoShifts} from '../shifts.mjs'
import {makeShiftsHTML} from '../page.mjs'
import {fast,regular,small,big,play,open,report} from './recount.mjs'

const stats=s=>[s.fruit,s.funds,s.sold,s.status]
const model=marketEngine()

test('第一天沿用原经营引擎，同样的操作开头对调会影响次日运输',()=>{
  for(const [first,delay] of [[fast,1],[regular,2]]){
    const shop=twoShifts(marketEngine)
    play(shop,first)
    assert.deepEqual(shop.view().s,model.replay({crowd:'fair',delay:2,goal:'lunch'},first))
    assert.ok(shop.view().tonight.every(x=>x.today.includes('买过')))
    for(const price of [3,5]){
      const g=open(first,price)
      assert.equal(g.view().s.delay,delay)
      assert.deepEqual(stats(g.view().s),[2,4,0,'playing'])
      g.act('a')
      assert.equal(g.view().s.fruit,delay===1?4:2)
    }
  }
})

test('边界只能改一次，改后不丢昨日账本，不可提前开门，也不可在第二天重定首轮价',()=>{
  const shop=twoShifts(marketEngine)
  assert.equal(shop.decide(3),false)
  assert.equal(shop.advance(),false)
  assert.equal(shop.compare(),null)
  assert.equal(shop.undo(),false)
  play(shop,fast)
  const closed=shop.view().s
  assert.equal(shop.view().phase,'evening')
  assert.equal(shop.change(),false)
  for(const price of [0,2,4,8,'3',null,undefined])assert.equal(shop.decide(price),false)
  assert.equal(shop.decide(5),true)
  assert.equal(shop.view().booking.lead.name,'松糕')
  assert.equal(shop.decide(3),false)
  assert.equal(shop.change(),true)
  assert.equal(shop.view().booking.lead.name,'小满')
  assert.equal(shop.change(),false)
  assert.equal(shop.act('1').ok,false)
  assert.equal(shop.undo(),false)
  assert.deepEqual(shop.view().s,closed)
  assert.ok(shop.advance())
  assert.equal(shop.change(),false)
  assert.equal(shop.advance(),false)
  const start=shop.view()
  assert.equal(start.original,5)
  assert.equal(start.quote,3)
  assert.deepEqual(start.yesterday,closed)
  assert.equal(start.s.canPrice,false)
  assert.equal(shop.act('2',2).ok,false)
  assert.deepEqual(shop.view(),start)
  play(shop,'2s1')
  assert.equal(shop.view().s.canPrice,true)
  assert.ok(shop.act('a',2).ok)
  assert.equal(shop.compare().alternate.history[3].markup,2)
})

test('同点二号窗口，来客、耗果、收款和能否再订货来自真实柜台',()=>{
  const cheap=open(fast,3),dear=open(fast,5)
  assert.equal(cheap.guests().length,8)
  assert.equal(dear.guests().length,6)
  const a=cheap.act('2').entry,b=dear.act('2').entry
  assert.deepEqual([a.buyer,a.paid,a.fruit],['小满',3,1])
  assert.deepEqual([b.buyer,b.paid,b.fruit],['松糕',5,0])
  assert.deepEqual(cheap.compare().alternate.history,[b])
  assert.deepEqual(dear.compare().alternate.history,[a])
  assert.equal(cheap.view().s.reasons.s,'')
  assert.equal(dear.view().s.reasons.s,'')
})

test('只把第 4 步小篮换大筐，开价优劣反转。两份复算均与原引擎单独跑相同',()=>{
  for(const [keys,low,high] of [[small,[1,16,6,'won'],[0,17,4,'lost']],[big,[3,14,6,'lost'],[0,21,6,'won']]]){
    const a=open(fast,3),b=open(fast,5)
    play(a,keys);play(b,keys)
    assert.deepEqual(stats(a.view().s),low)
    assert.deepEqual(stats(b.view().s),high)
    assert.equal(a.view().phase,'closed')
    assert.deepEqual(a.compare().alternate,b.view().s)
    assert.deepEqual(b.compare().alternate,a.view().s)
    for(const shop of [a,b]){
      const s=shop.view().s
      assert.deepEqual(s,model.replay(s.config,keys))
    }
    const missing=b.view().s.history.filter(h=>h.pickup===false).map(h=>h.step)
    assert.deepEqual(missing,keys===small?[6,9]:[])
  }
})

test('换价后无法出餐时在第一处中断，绝不编造其余步骤。重试次日保留客流与资格',()=>{
  const shop=open(fast,3)
  const start=shop.view()
  play(shop,'2s--21a-2')
  const before=shop.view(),alt=shop.compare()
  assert.equal(alt.alternate,null)
  assert.equal(alt.pairs.length,5)
  assert.equal(alt.blocked.step,6)
  assert.match(alt.blocked.reason,/差 1 果/)
  assert.deepEqual(shop.view(),before)
  assert.equal(shop.act('-').ok,false)
  assert.equal(shop.undo(),true)
  assert.equal(shop.view().phase,'tomorrow')
  assert.equal(shop.act('2').ok,true)
  assert.deepEqual(shop.view(),before)
  assert.ok(shop.retry())
  assert.deepEqual(shop.view(),start)
  shop.reset()
  assert.deepEqual(shop.view(),twoShifts(marketEngine).view())
})

test('快慢车均有两边各自赢、一起赢、一起输四类完整共同路线，受阻的前缀分开记录',()=>{
  const actual=report()
  assert.deepEqual(actual,JSON.parse(readFileSync(new URL('../evidence/recount.json',import.meta.url),'utf8')))
  for(const t of actual.census){
    assert.equal(t.paired,t.schoolOnly+t.fairOnly+t.both+t.neither)
    assert.ok(Math.min(t.schoolOnly,t.fairOnly,t.both,t.neither,t.blockedPrefixes)>0)
    for(const [name,run]of Object.entries(t.outcomes)){
      if(name==='blocked')continue
      assert.equal(run.prices.length,3)
      const test=open(t.first,3)
      for(const [i,k]of [...run.keys].entries())assert.ok(test.act(k,+run.prices[Math.floor(i/3)]).ok)
      assert.deepEqual(stats(test.view().s).slice(0,3).reverse(),run.school)
      assert.deepEqual(stats(test.compare().alternate).slice(0,3).reverse(),run.fair)
    }
  }
})

test('可复制成品与构建结果逐字节相同，不引用外链、存档或外置脚本',()=>{
  const html=makeShiftsHTML()
  assert.ok(readFileSync(new URL('../index.html',import.meta.url)).equals(Buffer.from(html)))
  assert.match(html,/connect-src 'none'/)
  assert.doesNotMatch(html,/\bimport\b|\bsrc=|\b(?:fetch|localStorage|indexedDB|sessionStorage|XMLHttpRequest|WebSocket)\b/)
})
