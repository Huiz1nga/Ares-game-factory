import {readWish} from '../../studio/forge/request.mjs'
import {profiles,byId,plan,compact,readRecipe} from '../../studio/forge/all.mjs'
import {moveDirectory,filterMoves} from '../../studio/forge/move-shelf.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'

const asPlan=x=>{assert.ok(x.match,x.problem||x.question);const {ids,difficulty,picks}=x.match;return plan(ids,{picks,difficulty})}
const wish='想要在沙海派两艘飞艇送货，和室友联机抢单，不要赛车。'
test('only matching art never silently selects an unrelated gameplay rule',()=>{
  const first=readWish(wish)
  assert.ok(!first.match&&first.question)
  assert.ok(first.options.some(z=>z.code==='dispatch.sweep'))
  const agreed=readWish(wish,{code:'dispatch.sweep'})
  const p=asPlan(agreed)
  assert.equal(p.config.engine,'dispatch')
  assert.equal(p.config.world,'dusk')
  assert.equal(p.selections[0].mode,'custom')
  assert.ok(p.rows.every(r=>r.engine!=='drive'))
  assert.deepEqual(agreed.limits.map(x=>x.id),['online'])
  assert.equal(readWish(wish,{design:'drive.switch'}).match,null)
  assert.equal(readWish(wish,{code:'drive.switch'}).match,null)
})
test('roles, avoid list, conflicting names, optional skips and limits',()=>{
  const typed=asPlan(readWish('玩法参考《杀戮尖塔》，画面像《空洞骑士》，手感借《光遇》，轻松些。'))
  assert.deepEqual(typed.ids,['D5','A3','SKY'])
  assert.equal(typed.config.difficulty,'easy')
  const denied=readWish('不要《光遇》，要滑翔，别用霓虹')
  assert.equal(asPlan(denied).config.engine,'fly')
  assert.ok(!denied.match.ids.includes('SKY'))
  assert.notEqual(asPlan(denied).config.world,'neon')
  for(const s of ['想赛车，不要赛车','手感参考《光遇》，但不要《光遇》','不要每局都下雨','我不想赛车','做个滑雪比赛',' '.repeat(1201)+'潜水']){
    assert.equal(readWish(s).match,null,s)
    assert.equal(readWish(s,{design:'drive.sweep'}).match,null,s)
  }
  const unknown='我想像《不存在的甲乙丙丁》那样分派飞艇送货'
  assert.equal(readWish(unknown).match,null)
  assert.ok(readWish(unknown).skipUnknown)
  const edited=readWish(unknown,{withoutNames:true,design:'dispatch.sweep'})
  assert.equal(asPlan(edited).config.engine,'dispatch')
  assert.equal(edited.scope.raw,unknown)
  const deduction=readWish('要交叉推理，排除嫌疑人，不要联机')
  assert.equal(asPlan(deduction).config.engine,'deduce')
  assert.deepEqual(deduction.limits,[])
  assert.equal(readWish('要交叉推理、让同桌也能实时联机').limits.some(t=>t.id==='online'),true)
})
test('steps wait for an author, keep aesthetic roles, and retain the unfulfilled request',()=>{
  const q='先搭桥，再去送货，画风要霓虹，手感要灵敏'
  const first=readWish(q)
  assert.equal(first.match,null);assert.equal(first.focus.length,2)
  const one=readWish(q,{focus:first.focus[0].key})
  assert.equal(one.scope.raw,q)
  assert.deepEqual(one.parked,['再去送货'])
  const p=asPlan(one)
  assert.equal(p.config.engine,'construct');assert.equal(p.config.world,'neon')
  assert.equal(p.config.feel,'snap')
  assert.equal(readWish(q,{focus:1111}).match,null)
  assert.equal(readWish('把手里的钱都拿去进货，低价买入，高价卖掉，还得挑一条省油的航线').match,null)
})
test('every entry is a playable manual choice with a real neighboring family, no title credit',()=>{
  const all=moveDirectory()
  assert.equal(all.length,75)
  assert.equal(new Set(all.map(m=>m.code)).size,75)
  const text='想给朋友看一场纸船梦'
  assert.equal(readWish(text).match,null)
  for(const m of all){
    const d=readWish(text,{design:m.code})
    const p=asPlan(d)
    assert.equal(p.status,'ready',m.code)
    assert.equal(p.selections[0].mode,'custom')
    assert.equal(p.config.engine+'.'+p.config.pattern,m.code)
    assert.ok(d.match.ids.every(id=>byId.has(id)))
    assert.ok(p.rows[0].available[0].some(v=>v.engine===m.engine),m.code)
    assert.deepEqual(readRecipe(compact(p)).config,p.config)
    assert.ok(!JSON.stringify(compact(p)).includes(text))
  }
  assert.equal(filterMoves(all,'换乘')[0].code,'deduce.pulse')
  assert.equal(filterMoves(all,'__proto__').length,0)
  assert.equal(profiles.length,3341)
})
