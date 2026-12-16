import test from 'node:test'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import * as api from './index.mjs'
import {profiles} from '../../studio/forge/all.mjs'
import {authorChoice} from '../../fusion/weave/intent.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {controlScheme} from '../../studio/forge/runtime.mjs'

const {startingPoints}=api
const ask=(...tags)=>startingPoints({genre:'',tags})
const codes=(...tags)=>ask(...tags).map(c=>c.code)
const delivered=new Set(profiles.flatMap(x=>startingPoints(x).map(c=>c.code)))
const branches=Object.entries(games).flatMap(([key,g])=>Object.keys(g.variants).map(p=>key+'.'+p)).sort()

test('公开入口只读原始标签和品类，输入冻结也能工作',t=>{
 assert.deepEqual(Object.keys(api),['startingPoints'])
 for(const row of profiles){
  const raw=Object.freeze({genre:row.genre,tags:Object.freeze([...row.tags])})
  const selections=startingPoints(new Proxy(row,{
   get(obj,k){assert.ok(['genre','tags'].includes(k),String(k));return obj[k]},
   ownKeys(){assert.fail('enumerating profile')},
   has(){assert.fail('testing profile properties')},
   set(){assert.fail('writing to profile')}
  }))
  assert.deepEqual(selections,startingPoints(raw))
  assert.ok(selections.length<=3)
  assert.equal(new Set(selections.map(c=>c.code)).size,selections.length)
  assert.equal(new Set(selections.map(c=>c.reason)).size,selections.length)
  assert.ok(new Set(selections.map(c=>c.question)).size<=1)
  for(const c of selections){
   assert.deepEqual(Object.keys(c).sort(),['code','limit','question','reason','tag'])
   assert.ok([...raw.tags,raw.genre].includes(c.tag))
   assert.ok(c.question.endsWith('？') && c.reason.length>=6 && c.limit.length>=6)
   assert.ok(branches.includes(c.code))
  }
 }
 t.diagnostic(profiles.length+' rows, '+delivered.size+' distinct options')
})

test('无动作线索或输入无效，明确留空',()=>{
 for(const x of [undefined,null,{},[],{genre:'剧情',tags:'竞速'},{genre:'赛车',tags:[null]}, {tags:['节奏']}]){
  assert.deepEqual(startingPoints(x),[])
 }
 assert.deepEqual(ask('合作','动作','沙盒','物理','管理','冒险','角色自定义','开放世界','科幻','解谜','体育','清洁','钓鱼','手机','战争','生物收集','社交聚会游戏','隐藏身份'),[])
 assert.deepEqual(codes('足球','管理'),[])
 assert.deepEqual(codes('双人抬举','转向过门'),[])
 assert.deepEqual(codes('手牌','管理'),[])
 assert.deepEqual(codes('竞速','滑雪'),[])
})

test('同一条线索能问出两个不同操作，来源保留原样，改动输出不会污染下一次结果',()=>{
 const a=ask('手牌管理','隐藏身份')
 assert.deepEqual(a.map(x=>x.code),['deck.sweep','deck.pulse'])
 assert.match(a[0].reason,/能量/)
 assert.match(a[1].reason,/顺序/)
 a[0].reason='replaced'
 assert.match(ask('手牌管理')[0].reason,/能量/)
 assert.deepEqual(codes('挂机游戏'),['idle.sweep','idle.pulse'])
 assert.deepEqual(codes('分路推进'),['dispatch.sweep','tactics.pulse'])
 assert.deepEqual(codes('职业选择'),['quest.switch'])
 assert.deepEqual(codes('同伴好感'),['story.sweep'])
 const raw=' ３Ｄ 平台 '
 const b=startingPoints({genre:raw,tags:[]})
 assert.equal(b.length,3)
 assert.ok(b.every(c=>c.tag===raw&&c.code.startsWith('jump.')))
 const c=ask('手牌管理','城市建设','跳跃','跳跃','点球')
 assert.equal(c.length,3)
 assert.equal(new Set(c.map(x=>x.tag)).size,3)
})

test('只在模拟作者主动选择后创建分支，逐一对比同种子空置和按键',async t=>{
 // Exercise unattested branches with isolated design terms, kept out of the product counts.
 const probes=['飞行转向','折返寻路','光路','配对消除','潜行检查点','滑行解谜','时间线推理','星图连线']
 const all=new Set([...delivered,...probes.flatMap(p=>codes(p))])
 assert.deepEqual([...all].sort(),branches)
 let pairs=0
 const blank={left:false,right:false,up:false,down:false,action:false}
 for(const code of all){
  const selected=authorChoice(0,'~'+code)
  assert.equal(selected?.mode,'custom')
  assert.equal(selected.confidence,'manual')
  assert.deepEqual(selected.cues,[])
  const {engine,pattern}=selected
  assert.equal(engine+'.'+pattern,code)
  assert.ok(controlScheme(selected)[1]?.length,code)
  const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
  for(const seed of [7,8613]){
   const cfg={engine,pattern,world:'dusk',feel:'flow',target:5,difficulty:'normal',seed}
   const a=createScene({...cfg}),b=createScene({...cfg})
   assert.deepEqual(a.snapshot(),b.snapshot(),code)
   assert.equal(a.snapshot().status,'playing')
   let changed=false
   for(let i=0;i<120;i++){
    const k=i%60
    a.step(1/60,{right:k<15,left:k>=36&&k<44,up:k>=16&&k<20,down:k>=45&&k<49,action:k>=22&&k<31||k===53})
    b.step(1/60,{...blank})
    if(i%5===0&&!isDeepStrictEqual(a.snapshot(),b.snapshot()))changed=true
   }
   assert.ok(changed,code+' seed '+seed)
   a.reset()
   b.reset()
   assert.deepEqual(a.snapshot(),b.snapshot(),code+' reset '+seed)
   pairs++
  }
 }
 t.diagnostic(all.size+' branches, '+pairs+' paired runs, '+(all.size-delivered.size)+' branches triggered by extra design terms')
})
