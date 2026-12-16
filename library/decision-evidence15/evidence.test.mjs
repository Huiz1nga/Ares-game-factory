import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {evidenceFor,inspect,directions} from './index.mjs'
import {examples} from './sources.mjs'
import {render} from './render.mjs'
import {createScene as workshop} from '../../production/forge/workshop/index.mjs'
import {createScene as story} from '../../production/forge/story/index.mjs'
import {createScene as pulse} from '../../production/forge/pulse/index.mjs'

test('目录和商店身份、来源定位、反例及保守边界',t=>{
  const prior=JSON.stringify(examples)
  const table=Object.fromEntries(Object.keys(directions).map(k=>[k,{candidate:0,ask:0,exclude:0}]))
  const items=records.filter(r=>evidenceFor(r))
  assert.equal(items.length,examples.length)
  assert.equal(new Set(items.map(r=>r.steamId)).size,examples.length)
  for(const row of items){
    const note=evidenceFor(row)
    assert.ok(note.original&&note.input&&note.section&&note.limit)
    assert.ok(['store.steampowered.com','www.playstation.com','support.team17.com'].includes(new URL(note.source).hostname))
    assert.equal('rating' in note||'decision' in note||'engine' in note,false)
    table[note.family][note.status]++
    for(const wrong of [{id:'unbound'},{steamId:0},{en:row.en+' II'},{url:row.url+'wrong'}])
      assert.equal(evidenceFor({...row,...wrong}),null)
  }
  assert.equal(JSON.stringify(examples),prior)
  for(const group of Object.values(table))assert.ok(group.candidate>=2&&group.exclude>=1)
  t.diagnostic(JSON.stringify(table))
})

test('单一输入不补全另一步，规定次序不能当成自由改序',()=>{
  const status=(family,...facts)=>inspect(family,facts)?.status
  for(const [family,{required}] of Object.entries(directions)){
    assert.equal(status(family),'exclude')
    assert.equal(status(family,...required),'candidate')
    for(const item of required)assert.equal(status(family,item,item),'ask')
    assert.equal(inspect(family,'订单 解谜 音游'),null)
    assert.equal(inspect(family,['tag']),null)
  }
  assert.equal(status('supply','replenish','fulfil','fixed'),'ask')
  assert.equal(status('supply','rush'),'exclude')
  assert.equal(status('clue','revisit'),'exclude')
  assert.equal(status('rhythm','timed','preview'),'ask')
  assert.equal(status('rhythm','spatial','avoid'),'ask')
  assert.equal(inspect('constructor',[]),null)
})

test('预览与笔记一致，无脚本、表单或自动外部资源',()=>{
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8').trim().replaceAll('\r\n','\n')
  assert.equal(html,render().trim())
  assert.equal((html.match(/<article /g)||[]).length,examples.length)
  assert.doesNotMatch(html,/<(?:form|script|iframe|img|video|link)\b|url\s*\(/iu)
  for(const x of examples){
    assert.ok(html.includes('id="'+x.id+'"'))
    assert.ok(html.includes('href="'+x.source+'"'))
  }
})

const settings=[1,53,9999].flatMap(seed=>['snap','flow','weight'].map(feel=>({world:'ink',difficulty:'normal',target:3,seed,feel})))
function run(factory,cfg,engine,pattern){
  const scene=factory({...cfg,engine,pattern}), read=()=>scene.snapshot()
  const press=k=>scene.step(1/60,k?{[k]:true}:{})
  const tap=k=>{press(k);for(let i=1;i<20;i++)press()}
  return {read,press,tap}
}

test('库存 · 同样一杯果汁，小单可交，大单缺货，再生期无法连采',()=>{
  for(const cfg of settings){
    for(const big of [false,true]){
      const {tap,read}=run(workshop,cfg,'workshop','pulse')
      tap('action')
      assert.ok(read().regrow>0&&!read().available[0])
      tap('right');tap('action');tap('right')
      assert.equal(read().goods,1)
      tap(big?'up':'down');tap('action')
      const s=read()
      assert.deepEqual([s.score,s.goods,s.event],big?[0,1,'blocked']:[1,0,'sold'])
      if(big)assert.ok(s.error.includes('缺'))
      assert.equal(s.regrow,0)
    }
  }
})

test('线索 · 先看错误答复，认下失油或用一次改口，原两项没有新增',()=>{
  for(const cfg of settings){
    for(const change of [false,true]){
      const {tap,read}=run(story,cfg,'story','switch')
      const s=read(), c=s.clue
      const firstMatch=c.pairs.find(p=>p.object===s.options[0].object).mark===c.mark
      const correct=(firstMatch!==c.negative)!==c.reversed
      tap(correct?'right':'left');tap('action')
      assert.equal(read().verdict,false)
      assert.deepEqual(read().committed,s.committed)
      if(change){
        tap('left');tap('action')
        assert.deepEqual(read().options,s.options)
        assert.equal(read().revisions,s.revisions-1)
        tap('action')
        assert.equal(read().verdict,true)
      }
      tap('action')
      assert.equal(read().committed.oil,s.committed.oil-Number(!change))
      assert.equal(read().history[0].correct,change)
    }
  }
})

test('拍点 · 方向正确且准时、同拍错向、方向正确但抢拍三种不同反馈',()=>{
  for(const cfg of settings){
    for(const expected of ['perfect','wrong','early']){
      const {read,press}=run(pulse,cfg,'pulse','switch'),s=read()
      const when=s.next.start-(expected==='early'?s.earlyTicks+1:0)
      for(let i=1;i<when;i++)press()
      press(expected==='wrong'?(s.next.key==='left'?'right':'left'):s.next.key)
      const after=read()
      assert.equal(after.last,expected)
      assert.equal(after.combo,Number(expected==='perfect'))
      assert.equal(after.lives,s.lives-Number(expected!=='perfect'))
    }
  }
})
