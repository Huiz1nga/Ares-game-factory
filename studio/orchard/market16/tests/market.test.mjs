import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {marketConfig,createMarket,describe,replay} from '../market.mjs'
import {makeMarketHTML} from '../page.mjs'
import {census} from './census.mjs'

const defaults={crowd:'fair',delay:2,goal:'lunch'}
const outcome=s=>[s.status,s.sold,s.funds,s.fruit]

test('只接受白名单数据，不透传第三方文本、存档、getter、符号或异常表示',()=>{
  let read=false
  const getters={get crowd(){read=true;return 'school'}}
  for(const bad of [null,true,[],new Date(),1,'fair',Object.create({goal:'volume'}),getters,
    {crowd:'constructor'},{goal:'__proto__'},{crowd:'</script>'},{goal:[]},{delay:'1'},{delay:4},
    {delay:0},{delay:NaN},{delay:Infinity},{delay:1.3},{delay:null},{delay:undefined},
    {history:[]},{comment:'动态文本'},{[Symbol()]:1},JSON.parse('{"__proto__":{}}'),
    Object.defineProperty({},'goal',{value:'volume'})]){
    for(const fn of [marketConfig,describe,createMarket,makeMarketHTML])assert.throws(()=>fn(bad))
  }
  assert.equal(read,false)
  assert.deepEqual(marketConfig(),defaults)
  assert.deepEqual(marketConfig({delay:3}),{...defaults,delay:3})
  const o={crowd:'school'}
  const g=createMarket(o)
  o.crowd='fair'
  assert.equal(g.snapshot().config.crowd,'school')
  assert.ok(Object.isFrozen(g.snapshot().config))
})

test('价签先预览，开单锁三步，出价超过预算不扣货不收款，其他客人也会看到挂牌价',()=>{
  const game=createMarket(),initial=game.snapshot()
  assert.deepEqual(game.snapshot(2).counters.map(g=>[g.pay,g.budget,g.refuses]),[[5,3,true],[7,7,false]])
  assert.deepEqual(game.snapshot(),initial)
  assert.equal(game.act('s',2).ok,false)
  assert.deepEqual(game.snapshot(),initial)
  const quote=game.act('1',2).entry
  assert.deepEqual([quote.buyer,quote.quote,quote.paid,quote.refused],['团子',5,0,'团子'])
  const locked=game.snapshot()
  assert.deepEqual(outcome(locked),['playing',0,4,2])
  assert.equal(game.act('2',0).ok,false)
  assert.throws(()=>game.snapshot(0))
  assert.deepEqual(game.snapshot(),locked)
  game.undo()
  assert.deepEqual(game.snapshot(),initial)
  assert.equal(game.act('a',2).entry.refused,'团子')
  assert.equal(game.act('2').entry.paid,7)
  game.act('-')
  assert.ok(game.snapshot().canPrice)
  assert.ok(game.act('a',0).ok)
  game.undo()
  assert.deepEqual(game.snapshot(),replay({},'a2-',[2,0,0]))
  game.reset()
  assert.deepEqual(game.snapshot(),initial)
})

test('同一操作，低价留客、适时加价、一直加价得到三种结果',()=>{
  const r=p=>replay({},'a2-a-1---',p)
  assert.deepEqual(outcome(r([0,0,0])),['lost',5,15,0])
  assert.deepEqual(outcome(r([2,0,0])),['won',5,17,0])
  const late=r([2,2,0])
  assert.deepEqual(outcome(late),['lost',4,14,1])
  assert.equal(late.history[5].refused,'小满')
  assert.equal(late.history[5].paid,0)
  assert.equal(late.history[5].pickup,true)
})

test('同价同动作对调先后，预付到货赶上第 3 步自提，不能透支或预用在途果',()=>{
  const a=replay({},'a2-s-2---'),b=replay({},'2a-s-2---')
  assert.deepEqual(outcome(a),['won',5,18,0])
  assert.deepEqual(outcome(b),['lost',4,15,1])
  assert.deepEqual(a.history.map(h=>h.key).sort(),b.history.map(h=>h.key).sort())
  assert.deepEqual([a.history[0].prepaid,a.history[0].funds,a.history[1].arrival,a.history[2].pickup],[3,1,2,true])
  assert.deepEqual([b.history[2].fruitBefore,b.history[2].pickup,b.history[2].arrival],[0,false,2])
  assert.match(replay({delay:3},'2a-s-2---').rejected,/第 5 步到/)
  assert.match(replay({},'s').rejected,/还差 1 币/)
  assert.match(replay({},'2a1').rejected,/还差 2 果/)
  assert.match(replay({},'----------').rejected,/打烊/)
  assert.throws(()=>replay({},'a',[1,1,1]))
})

test('改客流会改变相同动作，改运输会改变可使用时点，改目标不会改账目',()=>{
  const school={crowd:'school'}
  assert.deepEqual(outcome(replay(school,'2')),['playing',1,7,1])
  assert.deepEqual(outcome(replay({},'2')),['playing',1,9,0])
  assert.equal(describe(school).guests.length,8)
  assert.equal(describe().guests.length,6)
  const late=replay({delay:3},'a2-a-1---',[2,0,0])
  assert.deepEqual(outcome(late),['lost',4,14,1])
  const a=replay({delay:3,goal:'capital'},'2s--2s--2',[2,2,2])
  const b=replay({delay:3,goal:'volume'},'2s--2s--2',[2,2,2])
  assert.deepEqual(a.history,b.history)
  assert.equal(a.status,'won')
  assert.equal(b.status,'lost')
  assert.equal(replay({delay:3,goal:'volume'},'1s--2s--2').status,'won')
})

test('十八种配置独立穷举，逐步验公开状态，并证明不存在一条九步通吃脚本',()=>{
  const result=census()
  assert.deepEqual(result,JSON.parse(readFileSync(new URL('../evidence/census.json',import.meta.url),'utf8')))
  assert.equal(result.profiles.length,18)
  const pages=new Set()
  for(const row of result.profiles){
    const {config,complete,won,win,loss}=row
    assert.ok(complete>won&&won>0)
    assert.equal(replay(config,win.keys,win.prices).status,'won')
    assert.equal(replay(config,loss.keys,loss.prices).status,'lost')
    const page=makeMarketHTML(config)
    pages.add(page)
    assert.equal(page,makeMarketHTML({goal:config.goal,delay:config.delay,crowd:config.crowd}))
    assert.doesNotMatch(page,/\b(?:fetch|localStorage|sessionStorage|indexedDB|XMLHttpRequest|WebSocket)\b|\bsrc=|\bimport\b/)
    assert.match(page,/connect-src 'none'/)
  }
  assert.equal(pages.size,18)
  assert.equal(readFileSync(new URL('../index.html',import.meta.url),'utf8'),makeMarketHTML())
  const hard=result.profiles.filter(p=>p.config.delay===3&&p.config.crowd==='fair')
  assert.equal(hard.find(p=>p.config.goal==='capital').won,1)
  assert.equal(hard.find(p=>p.config.goal==='capital').openingBase,0)
  assert.equal(hard.find(p=>p.config.goal==='volume').openingPlus,0)
})
