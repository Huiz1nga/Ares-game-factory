import test from 'node:test'
import assert from 'node:assert/strict'
import {dev,cases,codes,read} from './frame.mjs'
import {stress,check} from './contexts.mjs'
import * as api from './safe.mjs'
import {authorChoice} from '../../fusion/weave/intent.mjs'
import {describeMechanism} from '../decision-contracts/index.mjs'
const {rankActions}=api
const list=s=>rankActions(s).map(c=>c.code)
const spans=x=>[x.verb,x.object,x.constraint].filter(Boolean)
test('只有正向操作可选，所有 75 个代码可进入作者自定菜单',()=>{
 assert.deepEqual(Object.keys(api),['rankActions'])
 for(const {sentence,ok} of dev){
   const options=rankActions(sentence)
   assert.deepEqual(options.map(x=>x.code),ok)
   for(const {code,reason} of options){
     const choice=authorChoice(0,'~'+code)
     assert.equal(choice.mode,'custom')
     assert.equal(choice.confidence,'manual')
     assert.deepEqual(choice.cues,[])
     assert.equal(reason,describeMechanism(choice).verb)
   }
 }
})
test('证据偏移指向原文，动作、对象、约束不共用字符，多个备选都需询问',t=>{
 let total=0
 const wrapped=[...stress,...check].flatMap(([,,frame])=>dev.map(x=>frame.replace('@',x.sentence)))
 for(const raw of [...dev,...cases].map(x=>x.sentence).concat(wrapped,'😀  请 核对 车票 时间','☆　先选委托，跑跳去摘星','做个 Ｓ 弯，开车左右换向','我试试一边过弯，一边跳平台，另外对准旗杆控制力度让球入洞，接着搭桥。')){
   const a=rankActions(raw)
   assert.ok(a.length<=3)
   assert.equal(new Set(a.map(x=>x.code)).size,a.length)
   assert.deepEqual(rankActions(raw),a)
   for(const {code,reason,evidence:e,strong} of a){
     total++
     assert.ok(codes.includes(code)&&reason.length>4)
     assert.equal(typeof strong,'boolean')
     assert.ok(e.verb&&e.object)
     if(strong)assert.ok(e.constraint&&a.length===1)
     for(const f of [e,...spans(e)]){
       assert.ok(f.at>=e.at&&f.size>=1&&f.at+f.size<=e.at+e.size)
       assert.equal(raw.slice(f.at,f.at+f.size),f.text)
     }
     const pieces=spans(e).sort((a,b)=>a.at-b.at)
     for(let i=1;i<pieces.length;i++)assert.ok(pieces[i-1].at+pieces[i-1].size<=pieces[i].at)
   }
 }
 t.diagnostic(total+' checked offers')
})
test('不挪用题材、否定、标题、反序、他人动作。允许有自述的另一句',()=>{
 for(const s of [null,{},24,undefined,' ','开车'.repeat(601),'车票','车票要到期了','火车票上画着一辆小车','火车经过大弯','选址','接力','过洞','搭档','避开','跳过动画','别做音乐，开车过弯','《开车过弯》','先发货再锯木板','打算先出牌再回收手牌','让电脑来开车过弯','NPC负责送货，我只负责观战','开车的时候屏幕上显示过弯教程'])assert.deepEqual(rankActions(s),[],s)
 assert.deepEqual(list('核对发车时间和车票'),['deduce.sweep'])
 assert.deepEqual(list('队友负责送货，玩家要踩踏板开桥'),['logic.switch'])
 assert.deepEqual(list('拿材料回去造东西'),['workshop.sweep'])
 assert.deepEqual(list('送货'),['dispatch.sweep'])
 for(const text of ['送货','大概想试试按编号踩踏板切换通路','能不能帮我把木箱推到目标格？','先跳到台子上，再拿好包裹去送货']){
    const a=rankActions(text)
    assert.ok(a.length&&a.every(x=>!x.strong),text)
 }
 const one=rankActions('给蛋糕定价')
 one[0].reason='changed'
 one[0].evidence.verb.text='changed'
 assert.notDeepEqual(one,rankActions('给蛋糕定价'))
})
test('单层和推荐入口分开统计，保留错误样本及净差',()=>{
 const x=read('comparison.json').retest
 assert.equal(x.original.firstOrAbstain,96)
 assert.equal(x.lexical.riskyStrong,1)
 assert.equal(x.recommended.firstOrAbstain,134)
 assert.equal(x.recommended.gain.length-x.recommended.loss.length,38)
 assert.equal(x.recommended.weakness.length,3)
 assert.equal(x.recommended.riskyStrong,0)
})
