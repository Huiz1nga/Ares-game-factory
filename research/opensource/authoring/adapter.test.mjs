import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import * as module from './index.mjs'
import {available} from '../../../fusion/weave/components.mjs'
const {checksFor}=module
const db=JSON.parse(readFileSync(new URL('./mechanisms.json',import.meta.url),'utf8'))
const refs=new Map(db.mechanisms.map(m=>['author-'+m.id,m.url]))
const base={engine:'logic',world:'ink',pattern:'sweep',feel:'flow',seed:9999,difficulty:'normal',target:3}
const patterns=['sweep','switch','pulse']

function assertCards(c){
  const cards=checksFor(c)
  assert.equal(cards.length,3)
  assert.equal(new Set(cards.map(a=>a.id)).size,3)
  for(const card of cards){
    assert.deepEqual(Object.keys(card).sort(),['do','expect','id','limit','name','source'])
    assert.equal(card.source,refs.get(card.id))
    assert.match(card.source,/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[a-f0-9]{40}\/.+#L\d+/)
    for(const k of ['name','do','expect','limit']){
      assert.ok(card[k].length>=6 && card[k].length<=105,card[k])
      assert.doesNotMatch(card[k],/undefined|NaN|[<>\n]/)
    }
  }
  return cards
}

test('浏览器独立模块只有目标入口，不读取外部数据',()=>{
  const code=readFileSync(new URL('./index.mjs',import.meta.url),'utf8')
  assert.deepEqual(Object.keys(module),['checksFor'])
  assert.doesNotMatch(code,/\b(import|require|eval|fetch|document|window\.|localStorage|Math\.random|Date\.)\b/)
})

test('所有在用引擎和基础配置都有三张可溯源、可独立修改的卡',()=>{
  let count=0
  for(const engine of available)
  for(const pattern of patterns)
  for(const target of [3,5,7])
  for(const difficulty of ['easy','normal','hard'])
  for(const feel of ['flow','snap','weight'])
  for(const world of ['ink','dusk','neon','alpine']){
    const c=Object.freeze({engine,pattern,target,difficulty,feel,world,seed:1+count*137%9999})
    const cards=assertCards(c)
    assert.equal(cards[2].id,'author-seed')
    assert.deepEqual(checksFor(c),cards)
    cards[0].name='modified'
    assert.notEqual(checksFor(c)[0].name,'modified')
    count++
  }
  assert.equal(count,available.length*324)
})

test('每种检查均可路由。改目标、难度、路线及种子边界可观察',()=>{
  const seen=new Set()
  for(const engine of available) for(const pattern of patterns)
  for(const checkFocus of ['seed','target','world','feel','difficulty','pattern','replay','search','undo','export','batch','rollback','preview','challenge']){
    const cards=assertCards({...base,engine,pattern,checkFocus})
    cards.forEach(r=>seen.add(r.id))
    if(checkFocus==='seed') assert.match(cards[0].do,/9999.*换成 1 /)
    if(checkFocus==='batch') assert.deepEqual(cards.slice(0,2).map(c=>c.id),['author-pack','author-failure'])
    if(checkFocus==='difficulty') assert.match(cards[0].do,/挑战/)
    if(checkFocus==='target') assert.match(cards[0].do,/3改到5/)
  }
  assert.deepEqual(seen,new Set(refs.keys()))
  assert.match(checksFor({...base,checkFocus:'pattern'})[0].do,/踏板/)
  assert.match(checksFor({...base,engine:'workshop'})[0].limit,/2 份木料与 5 币/)
})

test('缺失、不合法和继承属性名称不构造虚假检查，不回显输入文本',()=>{
  for(const c of [undefined,null,[],{},...['constructor','__proto__','toString',{},'unknown'].map(engine=>({...base,engine})),
    {...base,pattern:'x'},{...base,target:4},{...base,seed:0},{...base,seed:1.3},{...base,difficulty:'extreme'}]){
    assert.deepEqual(checksFor(c),[])
  }
  assert.deepEqual(checksFor({...base,checkFocus:'__proto__',title:'<x>',extra:'<x>'}),checksFor(base))
})
