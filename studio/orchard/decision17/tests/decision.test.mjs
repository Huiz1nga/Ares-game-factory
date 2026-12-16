import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {marketEngine} from '../../market16/market.mjs'
import {decisionDay} from '../day.mjs'
import {makeDecisionHTML} from '../page.mjs'
import {examples,recount} from './recount.mjs'
const api=decisionDay(marketEngine)
const open=(goal,p)=>{const day=api.start(goal);assert.equal(day.choose('1',p).ok,true);return day}
const snapshot=s=>[s.fruit,s.funds,s.sold,s.step]

test('同一批来客、预算和开局，只有达标条件改变。必须先亲自报价',()=>{
  const a=api.start('capital'),b=api.start('volume')
  assert.deepEqual(api.spec('capital').guests,api.spec('volume').guests)
  assert.deepEqual(snapshot(a.view()),[2,4,0,1])
  assert.deepEqual(snapshot(b.view()),[2,4,0,1])
  assert.equal(a.compare(),null)
  for(const [k,p]of [['a',0],['2',2],['1',undefined],['1',1],['1','2']])
    assert.equal(a.choose(k,p).ok,false)
  assert.deepEqual(snapshot(a.view()),[2,4,0,1])
  assert.deepEqual([a.view().goal.orders,a.view().goal.funds,b.view().goal.orders,b.view().goal.funds],[5,24,6,15])
})

test('3 币与 5 币对调，松糕和大筐会交换可操作性。错误点击不走时钟',()=>{
  const a=open('volume',0),b=open('volume',2)
  const av=a.view(),bv=b.view()
  assert.deepEqual(snapshot(av),[1,7,1,2])
  assert.deepEqual(snapshot(bv),[2,4,0,2])
  assert.equal(bv.history[0].refused,'团子')
  assert.deepEqual(a.compare().here,b.compare().there)
  assert.deepEqual(b.compare().here,a.compare().there)
  assert.match(a.choose('2').why,/还差 1 果/)
  assert.match(b.choose('s').why,/还差 1 币/)
  assert.equal(a.choose('s',2).ok,false)
  assert.deepEqual(a.view(),av);assert.deepEqual(b.view(),bv)
  assert.ok(a.choose('s').ok);assert.ok(b.choose('2').ok)
  assert.deepEqual(snapshot(a.view()),[1,2,1,3])
  assert.deepEqual(snapshot(b.view()),[0,11,1,3])
  assert.equal(a.compare().blocked.step,2)
  assert.equal(b.compare().blocked.step,2)
  a.undo();assert.deepEqual(a.view(),av)
  a.reset();assert.equal(a.compare(),null)
})

test('相同按键换目标会反向判定，改价也可能同结果或中途不可继续',()=>{
  const [many,manyFail,cash,cashFail,loss,same]=examples()
  assert.deepEqual([many,manyFail,cash,cashFail,loss,same].map(g=>g.status),['won','lost','won','lost','lost','won'])
  assert.deepEqual(many.history,manyFail.history)
  assert.deepEqual(cash.history,cashFail.history)
  assert.deepEqual([many.sold,many.funds,cash.sold,cash.funds,loss.funds],[7,19,5,24,20])
  assert.match(many.blocked.reason,/差 1 币/);assert.match(cash.blocked.reason,/差 1 果/)
  assert.deepEqual(same.alternate,{status:'won',sold:6,funds:18})
})

test('补救不改本局。只退回必要步数，提示的操作能继续走完',()=>{
  for(const goal of ['capital','volume'])for(const p of [0,2]){
    const day=open(goal,p),before=day.view(),r=day.rescue()
    assert.deepEqual(day.view(),before)
    assert.equal(r.removed,goal==='capital'&&!p?1:0)
    if(goal==='volume'&&p===2)assert.equal(r.key,'a')
    if(r.removed)day.undo()
    while(day.view().status==='playing'){
      const s=day.view(),h=day.rescue()
      assert.deepEqual(day.view(),s)
      assert.equal(h.removed,0)
      assert.ok(day.choose(h.key,h.price).ok)
    }
    assert.equal(day.view().status,'won')
  }
})

test('九步全部合法路径，6 条漏掉第一单仍能救回数量目标',()=>{
  const result={totals:recount(),examples:examples()}
  assert.deepEqual(result,JSON.parse(readFileSync(new URL('../evidence/recount.json',import.meta.url),'utf8')))
  assert.deepEqual(result.totals.map(t=>[t.routes,t.capital,t.volume,t.both]),[[2051,0,470,0],[3717,8,6,0]])
  assert.equal(result.totals[1].second.a.volume,6)
})

test('仅两个已知目标或空白选择器能导出，原始文件与构建逐字节一致',()=>{
  const index=readFileSync(new URL('../index.html',import.meta.url))
  assert.ok(index.equals(Buffer.from(makeDecisionHTML())))
  for(const bad of ['goal','</script>',{},'lunch',true,4,[],{history:[]}]){
    assert.throws(()=>makeDecisionHTML(bad));assert.throws(()=>api.start(bad))
  }
  for(const goal of [null,'capital','volume']){
    const page=makeDecisionHTML(goal)
    assert.match(page,/connect-src 'none'/)
    assert.doesNotMatch(page,/\bimport\b|\bsrc=|\b(?:fetch|sessionStorage|localStorage|indexedDB|XMLHttpRequest|WebSocket)\b/)
  }
})
