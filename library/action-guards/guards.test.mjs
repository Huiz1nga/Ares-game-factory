import test from 'node:test'
import assert from 'node:assert/strict'
import {actionGuards,checkAction} from './review.mjs'
import {panel,read} from './panel.mjs'
import {authorChoice} from '../../fusion/weave/intent.mjs'
const allCodes='drive jump fly traverse survive aim duel pulse stealth story workshop quest tactics idle logic circuit deck sport collect merge settle dispatch deduce construct expedition'.split(' ').flatMap(e=>['sweep','switch','pulse'].map(p=>e+'.'+p))
const tags=report=>report.rules.filter(r=>r.state==='active').map(r=>r.kind+':'+r.code)

test('逐句核实原话范围、引用关系、决策继承、调用确定性，登记复检差异',t=>{
 let spans=0
 const suspended=[]
 for(const row of panel){
   const {raw,prior}=row
   const source=JSON.stringify(prior)
   for(const v of Object.values(prior))if(Array.isArray(v))Object.freeze(v)
   const out=actionGuards(raw,Object.freeze(prior))
   assert.equal(JSON.stringify(prior),source)
   assert.deepEqual(actionGuards(raw,prior),out)
   if(out.suspended)suspended.push(row.n)
   const ids=out.rules.map(x=>x.id)
   const prove=r=>{
     assert.ok(r.start>=0&&r.end>r.start&&r.end<=raw.length)
     assert.equal(raw.slice(r.start,r.end),r.text)
     spans++
   }
   for(const r of out.rules){
     if(r.origin==='utterance')prove(r)
     else assert.deepEqual([r.start,r.end,r.text],[null,null,null])
     if(r.evidence){prove(r.evidence);assert.ok(r.start<=r.evidence.start&&r.end>=r.evidence.end)}
     if(r.state==='retired')assert.ok(ids.includes(r.retiredBy))
   }
   for(const link of out.links){
     if(link.from!=null)assert.ok(ids.includes(link.from))
     assert.ok(ids.includes(link.to))
     prove(link.trigger)
   }
   for(const q of [...out.questions,...out.conflicts])for(const id of q.rules)assert.ok(ids.includes(id))
 }
 assert.deepEqual(suspended,[30])
 const raw='🚦  玩法必须推 木箱；我不许搭桥。'
 const a=actionGuards(raw)
 assert.equal(a.rules[0].evidence.text,'推 木箱')
 assert.equal(a.rules[1].evidence.text,'搭桥')
 t.diagnostic(spans+' exact spans across 108 inputs, extra suspension '+suspended)
})
test('75 种作者选择互相对照，任意高分不能覆盖既有禁令和保留',t=>{
 let count=0
 for(const candidate of allCodes){
   const c=authorChoice(0,'~'+candidate)
   assert.equal(c.mode,'custom')
   const frozen=Object.freeze({...c,score:Number.MAX_VALUE,rank:1,confidence:'strong',priority:Infinity})
   for(const prior of allCodes){
     const ban=actionGuards('只换画面',{current:candidate,forbidden:[prior]})
     const keep=actionGuards('只换画面',{current:prior,kept:[prior]})
     assert.equal(checkAction(ban,frozen).decision==='block',prior===candidate)
     assert.equal(checkAction(keep,frozen).decision==='block',prior!==candidate)
     assert.deepEqual(checkAction(keep,candidate),checkAction(keep,frozen))
     count+=2
   }
 }
 t.diagnostic(count+' hard comparisons')
})
test('家族、局部行为、共用操作以及替换与游戏内换牌',()=>{
 const r=actionGuards('必须卡牌，别回收手牌')
 assert.deepEqual(r.required,['deck'])
 assert.deepEqual(r.forbidden,['deck.sweep'])
 assert.equal(checkAction(r,'deck.sweep').decision,'block')
 assert.equal(checkAction(r,'drive.sweep').decision,'block')
 assert.equal(checkAction(r,'deck.switch').decision,'ask')
 assert.equal(checkAction(actionGuards('不要长按'),'jump.pulse').decision,'block')
 assert.equal(checkAction(actionGuards('不要长按'),'jump.switch').decision,'review')
 const p=Object.freeze({current:Object.freeze({engine:'deck',pattern:'switch'})})
 const action=actionGuards('把牌组里的旧牌换新牌',p)
 assert.deepEqual(action.forbidden,[])
 assert.equal(action.links.length,0)
 assert.equal(action.current,'deck.switch')
 assert.deepEqual(tags(action),['current:deck.switch','want:deck.switch'])
 const edit=actionGuards('把换牌改成射门',p)
 assert.equal(edit.current,null)
 assert.equal(edit.links[0].kind,'replaces')
 assert.deepEqual(tags(edit),['want:sport.sweep'])
})
test('纠错只撤最近一步，另行要求和前后手都在，不能自动组合',()=>{
 const prior={forbidden:['fly'],kept:['construct.sweep']}
 const a=actionGuards('先搭桥，再推箱子，我刚说错了，改成派人送货',prior)
 assert.deepEqual(a.forbidden,prior.forbidden)
 assert.deepEqual(a.kept,prior.kept)
 assert.deepEqual(a.proposals.map(x=>x.code),['construct.sweep','dispatch.sweep'])
 assert.equal(a.proposals[1].kind,'append')
 assert.equal(a.needsAnswer,true)
 assert.equal(a.rules.filter(r=>r.state==='retired').length,1)
 assert.equal(checkAction(a,'construct.sweep').decision,'ask')
 assert.equal(checkAction(a,'fly.switch').decision,'block')
 const b=actionGuards('改成踩踏板',{current:'logic.sweep',kept:['logic.sweep']})
 assert.ok(b.links.some(x=>x.kind==='protected'))
 assert.ok(b.conflicts.length)
 assert.equal(b.current,'logic.sweep')
})
test('高风险语句暂缓沿用原决定，含混输入无自动选择',()=>{
 for(const phrase of ['不能拿掉射门','别改成开车','我得自己挑搭档','我想让路人去送货','不能让别人搭桥','别让别人开车','禁止删掉开车']){
   const state=actionGuards(phrase,{forbidden:['jump']})
   assert.ok(state.suspended,phrase)
   assert.deepEqual(state.forbidden,['jump'])
   assert.deepEqual(state.proposals,[])
   assert.equal(checkAction(state,'jump.pulse').decision,'block')
   assert.equal(checkAction(state,'story.switch').decision,'ask')
 }
 for(const raw of [null,'',{},'《没闭合','别做'.repeat(501),'先推箱，'.repeat(100),'如果可以就搭桥','必须隐身穿墙','不能不送货']){
   const s=actionGuards(raw)
   assert.ok(s.needsAnswer)
   assert.equal(checkAction(s,'deck.sweep').decision,'ask')
 }
 assert.ok(actionGuards('别删',{current:'bad'}).needsAnswer)
 assert.equal(checkAction({},null).decision,'ask')
})
test('保留封存前分数与公开长句反例，不据复检结果重标',()=>{
 const baseline=JSON.parse(read('evaluation.json'))
 assert.equal(baseline.summary.check.exact,44)
 assert.equal(baseline.summary.check.n,45)
 const counter=JSON.parse(read('crosscheck.json'))
 assert.equal(counter.forbid['unresolved-or-different'],3)
 assert.equal(counter.require['unresolved-or-different'],3)
})
