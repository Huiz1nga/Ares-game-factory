import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeLunch,replay} from '../market.mjs'
import {makePage} from '../package.mjs'
import {enumerate} from './recount.mjs'

const run=(delay,keys)=>replay(makeLunch,delay,keys)
function result(s){
  assert.equal(s.rejected,undefined)
  return [s.status,s.sold,s.funds,s.fruit]
}

test('对调开头两步，消费和下单都成功，第 3 步余货决定自提',()=>{
  const stock=run(2,'a2-s-2---'),serve=run(2,'2a-s-2---')
  assert.deepEqual(result(stock),['won',5,18,0])
  assert.deepEqual(result(serve),['lost',4,15,1])
  assert.equal(stock.history[2].pickup,true)
  assert.equal(serve.history[2].pickup,false)
  assert.equal(stock.history[2].fruitBefore,2)
  assert.equal(serve.history[2].fruitBefore,0)
  assert.deepEqual(stock.history.map(h=>h.action).sort(),serve.history.map(h=>h.action).sort())
})

test('同输入改变到货速度，有翻转也有同结果，先出餐也能赢',()=>{
  assert.deepEqual(result(run(1,'1---s--2-')),['won',5,16,0])
  assert.deepEqual(result(run(2,'1---s--2-')),['lost',4,13,1])
  assert.deepEqual(result(run(2,'a2-a-1---')),['won',5,15,0])
  assert.deepEqual(result(run(3,'a2-a-1---')),['lost',4,12,1])
  for(const d of [1,2,3])assert.deepEqual(result(run(d,'1a--a1-2-')),['won',5,15,0])
})

test('交够五单仍可能资金不足，单等不通关，逾期不可补交',()=>{
  assert.deepEqual(result(run(2,'1a--a1---')),['lost',5,13,1])
  assert.deepEqual(result(run(2,'---------')),['lost',2,10,0])
  assert.match(run(2,'-1').rejected,/无人/)
  assert.equal(run(2,'--2').history.at(-1).pickup,false)
})

test('试算不把非法操作变成等待，车辆未归与不够钱都保留原步',()=>{
  const reversed=run(3,'2a-a-1---')
  assert.equal(reversed.at,4)
  assert.match(reversed.rejected,/第 5 步到/)
  assert.equal(reversed.history.length,3)
  const game=makeLunch(),initial=game.snapshot()
  assert.match(game.act('s').why,/还差 1 币/)
  assert.equal(game.act('?').ok,false)
  assert.deepEqual(initial,game.snapshot())
  game.act('a')
  const copy=game.snapshot()
  copy.van.due=-10;copy.history[0].key='-';copy.counters[0].pay=900
  assert.deepEqual(game.snapshot(),run(2,'a'))
  game.undo()
  assert.deepEqual(initial,game.snapshot())
  for(const k of 'a2-s-2---')game.act(k)
  const closed=game.snapshot()
  assert.equal(game.act('-').ok,false)
  assert.deepEqual(game.snapshot(),closed)
  game.undo()
  assert.deepEqual(game.snapshot(),run(2,'a2-s-2--'))
  game.reset()
  assert.deepEqual(initial,game.snapshot())
})

test('三档规则逐步核算合法前缀、错误、撤回和九步结算',()=>{
  assert.deepEqual([1,2,3].map(enumerate).map(c=>[c.complete,c.won,c.lacksMoneyOnly,c.lacksOrdersOnly,c.lacksBoth]),[
    [17805,8513,4701,646,3945],[2712,783,435,203,1291],[680,121,27,47,485]
  ])
})

test('成品与纯构建逐字节一致，三种单文件只改变规则值，无外链与浏览器存储',()=>{
  const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
  const css=read('style.css'),html=makePage(2,css)
  assert.equal(read('橘子山午市.html'),html)
  for(const d of [1,2,3]){
    const source=makePage(d,css)
    assert.equal(source,html.replace('data-delay="2"','data-delay="'+d+'"'))
    assert.doesNotMatch(source,/\b(?:fetch|localStorage|sessionStorage|indexedDB|XMLHttpRequest|WebSocket)\b|\b(?:href|src)=["']https?:/i)
    assert.match(source,/connect-src 'none'/)
  }
  for(const d of [0,4,NaN,'1',null]){
    assert.throws(()=>makePage(d,css),RangeError)
    assert.throws(()=>makeLunch(d),RangeError)
  }
})
