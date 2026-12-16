import test from 'node:test'
import assert from 'node:assert/strict'
import {authorChoice} from '../../fusion/weave/intent.mjs'
import {createScene as story} from '../../production/forge/story/index.mjs'
import {createScene as quest} from '../../production/forge/quest/index.mjs'
import {createScene as workshop} from '../../production/forge/workshop/index.mjs'
import {confirm,sha,valid,load} from './pool.mjs'
import {explicitLink} from './policy.mjs'
import {movesFor} from './public.mjs'
const setup=(factory,key,seed)=>{
 // Simulate a creator selecting an operation; never grant a verified status.
 const {engine,pattern}=authorChoice(0,'~'+key)
 const s=factory({engine,pattern,world:'ink',feel:'snap',target:5,difficulty:'easy',seed})
 const run=(key,n=20)=>{for(let i=0;i<n;i++)s.step(1/60,{left:false,right:false,up:false,down:false,action:false,...(i===0&&key?{[key]:true}:{})})}
 const pick=j=>{run(j?'right':'left');run('action')}
 return {run,pick,get:s.snapshot}
}
const seeds=[1,14,705,9999]
test('身份、语种和摘要受校验，重复语言不能创造第二份证据',()=>{
 const r={steamId:654321,title:'合成小镇',en:'Imaginary Village',aliases:[]}
 const fake=(lang,name,description)=>{
  const summary='demo',digest=sha([name,summary,description].join('\n'))
  return {id:r.steamId,lang,name,summary,description,digest}
 }
 const en=fake('english',r.en,'Collect resources to craft items.')
 const zh=fake('schinese','本地名称','这是一段合成的简介'.repeat(8))
 assert.equal(confirm(r,en,zh).state,'linked')
 assert.equal(confirm(r,en,fake('schinese',r.title,zh.description)).state,'direct')
 assert.equal(confirm(r,en,fake('schinese',r.title,en.description)).state,'fallback')
 assert.equal(confirm(r,{...en,description:'changed'},zh).state,'mismatch')
 assert.equal(valid({...en,lang:'x'},r.steamId,'english'),false)
 assert.equal(valid(en,r.steamId+1,'english'),false)
 assert.deepEqual(movesFor(r),[])
 for(const x of [null,{},[],{steamId:-8},{steamId:8,en:4,title:false}])assert.deepEqual(movesFor(x),[])
})
test('保守规则要求两处动作间存在直接关系，任意词、并列与相邻位置不够',()=>{
 const bridge=word=>explicitLink('甲'+word+'乙',{at:0,size:1},{at:1+word.length,size:1})
 for(const s of ['','，',' and ',' over ',' or ','以外还有','也能','决定与'])assert.equal(bridge(s),null)
 for(const s of [' to ',' lead to ','将决定','取决于','用于','并将其'])assert.ok(bridge(s))
})
test('公开子集仅指向下面三种已实测玩法',()=>{
 assert.deepEqual(Object.keys(load('projection.json').byBranch).sort(),['quest.pulse','story.sweep','workshop.sweep'])
})
test('选择帮谁能改变同局送信结局',t=>{
 for(const seed of seeds){
  const endings=new Set()
  for(let bits=0;bits<32;bits++){
   const s=setup(story,'story.sweep',seed)
   for(let j=0;j<5&&s.get().status==='playing';j++){
    s.pick((bits>>j)&1)
    s.pick(1)
   }
   const v=s.get()
   assert.ok(v.ending&&v.status!=='playing')
   if(v.status==='won')endings.add(v.ending.id)
  }
  t.diagnostic('seed '+seed+' winning routes '+[...endings].join('/'))
  assert.ok(endings.size>1)
 }
})
test('原料不足无法加工，采够后消耗木料增加木板',()=>{
 for(const seed of seeds){
  const a=setup(workshop,'workshop.sweep',seed),b=setup(workshop,'workshop.sweep',seed)
  const recipe=a.get().recipe
  for(let i=0;i<recipe;i++){a.run('action');b.run(null)}
  const stock=a.get().raw
  for(const s of [a,b]){s.run('right');s.run('action')}
  assert.equal(b.get().goods,0)
  assert.ok(a.get().goods>0)
  assert.equal(a.get().raw,stock-recipe)
 }
})
test('相同经验，学习会扣点并获得双收次数，休息不会',()=>{
 for(const seed of seeds){
  const a=setup(quest,'quest.pulse',seed),b=setup(quest,'quest.pulse',seed)
  const slot=a.get().options.findIndex(o=>o.kind==='train')
  const cost=a.get().options[slot].cost
  a.pick(slot);b.pick(1-slot)
  assert.equal(b.get().experience-a.get().experience,cost)
  assert.ok(a.get().charges>b.get().charges)
 }
})
