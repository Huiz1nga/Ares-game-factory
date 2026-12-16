import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {games} from '../../fusion/weave/components.mjs'
import {askPriority} from './differences.mjs'
import {describeMechanism} from './index.mjs'
import {measure,overlaps,playKeys} from './probe.mjs'
import {checkAll} from './phase6/run.mjs'
import {historyCheck} from './phase6/history.mjs'
import {replayStored} from './phase6/replay.mjs'
import {spread} from './phase6/spread.mjs'

function offer(key,decision='pass'){
 const [engine,pattern]=key.split('.')
 return {engine,pattern,key,proof:{decision},confidence:'partial',mode:'rule'}
}
const row=(keys,tags=[])=>({available:[keys.map(k=>offer(k)),[],[]],tags})
const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))

test('75 份短说明与当前变体逐项一致，并返回独立副本',()=>{
 const verbs=new Set()
 for(const [engine,g] of Object.entries(games))for(const pattern of Object.keys(g.variants)){
  const c=Object.freeze({engine,pattern})
  const a=describeMechanism(c)
  assert.deepEqual(Object.keys(a),['verb','choice','cost','visible','limit'])
  for(const f of Object.values(a)){
   assert.ok([...f].length>=10&&[...f].length<=26,f)
   assert.doesNotMatch(f,/[a-zA-Z<>]|引擎|快照|帧率|百分之百|还原原作/)
  }
  assert.match(a.choice,/？$/)
  verbs.add(a.verb)
  a.verb='changed'
  assert.notEqual(describeMechanism(c).verb,a.verb)
 }
 assert.equal(verbs.size,75)
})
test('未知分支或失效选择不自动回落',()=>{
 for(const v of [null,undefined,{},[],{engine:'constructor',pattern:'pulse'},{engine:['jump'],pattern:'sweep'},{engine:'deck',pattern:'other'}])assert.equal(describeMechanism(v),null)
 const r=row(['deck.pulse','story.switch'])
 assert.equal(askPriority(r,'deck.switch'),null)
 for(const value of [null,undefined,{},row([],['探索','开放世界'])])assert.equal(askPriority(value),null)
 r.available[0][0].proof.decision='reject'
 assert.equal(askPriority(r),null)
 r.available[0][0]=offer('deck.switch')
 r.available[0][0].key='deck.pulse'
 assert.equal(askPriority(r),null)
})
test('不读身份、标题或排序之外的字段，不改变证据状态或原对象',()=>{
 const r=row(['story.sweep','deck.pulse','tactics.pulse'],['卡牌','城市营造'])
 r.available[0][1]=offer('deck.pulse','confirm')
 const before=JSON.stringify(r)
 for(const k of ['id','title','en','aliases','search'])Object.defineProperty(r,k,{get(){throw Error(k)}})
 const q=askPriority(r,'deck.pulse')
 assert.deepEqual(q.options.map(x=>x.key),['deck.pulse','story.sweep'])
 assert.equal(q.options[0].decision,'confirm')
 assert.equal(q.options[1].confidence,'partial')
 assert.equal(q.gap.supported,false)
 assert.equal('key' in q.gap,false)
 assert.match(q.gap.limit,/手牌/)
 q.options.reverse()
 assert.equal(JSON.stringify(r),before)
 assert.deepEqual(askPriority(r).options.map(x=>x.key),['story.sweep','deck.pulse'])
})
test('同一动作的变体不足以构成二选一，保留原方向',()=>{
 for(const engine of ['drive','jump','fly','traverse','survive']){
  const r=row(['sweep','switch','pulse'].map(x=>engine+'.'+x))
  assert.equal(askPriority(r),null)
  r.available[0].push(offer('deck.pulse'))
  assert.deepEqual(askPriority(r,engine+'.switch').options.map(x=>x.key),[engine+'.switch','deck.pulse'])
 }
 for(const k of ['sport','workshop','settle','duel','stealth'])assert.equal(askPriority(row([k+'.sweep',k+'.pulse'])),null)
 assert.equal(askPriority(row(['deck.switch','deck.pulse'])).options.length,2)
})
test('明确缺口永远不能作为候选；宽泛节奏、故事材料和否定词不足以触发建议',()=>{
 const one=tags=>askPriority(row(['jump.sweep'],tags))
 for(const tags of [['快节奏','动作','平台游戏'],['探索','搜集日记'],['非多人','物理'],['无联机','合作'],['没有自由驾驶','开放世界'],['合作','不支持多人']])assert.equal(one(tags),null)
 for(const tags of [['节奏','平台游戏'],['合作','合力搬运'],['驾驶','越野'],['探索生存','制作'],['平台解谜','踩开关'],['卡牌','建造'],['即时战略'],['多人'],['开放世界'],['调查','场景解谜'],['装备','成长'],['建造','沙盒']]){
  const q=one(tags)
  assert.equal(q.options.length,1)
  assert.equal(q.gap.supported,false)
  assert.ok(!q.gap.key&&q.gap.limit)
 }
})
test('历史 138 条轨迹和八组重叠严格复核，另核六个新增分支与当前全目录配对',async()=>{
 const result=await checkAll()
 assert.deepEqual([result.pairs,result.tracks,result.frames,result.newFrames],[75,150,25570,1972])
 assert.equal(result.common.results.length,8)
 const old=load('summary.json')
 assert.deepEqual(result.common,old.common)
 assert.deepEqual(result.archive.totals,old.totals)
 assert.deepEqual(result.archive.gaps,old.gaps)
 assert.deepEqual(result.atCapture.current,load('phase6/summary.json').current)
 assert.deepEqual(result.atCapture.filtered,load('phase6/summary.json').filtered)
 assert.deepEqual(result.current,load('phase6/catalog-21.json').current)
 assert.deepEqual(result.filtered,load('phase6/catalog-21.json').filtered)
 assert.equal(result.current.returnsConflict,0)
})
test('能回船卸货的选项只提示跨局限制，其他选项仍不承诺返程',()=>{
 const tags=['探索生存','搜集物资']
 const base=row(['survive.switch','expedition.sweep','story.sweep'],tags)
 for(const key of [undefined,'expedition.sweep']){
   const q=askPriority(base,key)
   assert.match(q.gap.limit,/能回船卸货.*下一局不保留库存/)
   assert.equal(q.gap.supported,false)
   assert(!('key' in q.gap))
 }
 const noReturn=askPriority(row(['survive.switch','story.sweep'],tags))
 assert.match(noReturn.gap.limit,/没有携带收获返程/)
 assert.equal(askPriority(row(['expedition.sweep'],[])),null)
})
test('历史数值、原选项文案和三处新文字都必须精确一致，不能笼统忽略 survive',async()=>{
 const info=await measure(),common=await overlaps(info.cases)
 const first=info.cases.find(c=>c.engine==='survive'&&c.pattern==='sweep')
 const second=info.cases.find(c=>c.engine==='survive'&&c.pattern==='switch')
 function rejects(object,field,wrong){
   const before=object[field]
   object[field]=wrong
   try{assert.throws(()=>historyCheck(info,common),assert.AssertionError)}
   finally{object[field]=before}
 }
 rejects(first.A.observed,'shield',first.A.observed.shield+1)
 rejects(first.B,'frames',first.B.frames+1)
 rejects(first.contract,'visible','其他描述')
 rejects(first.contract,'choice','先拿金光护盾还是青光提速？')
 rejects(second.contract,'cost','非指定改写')
 rejects(first.contract,'limit','其余字段不得忽略')
 rejects(common.results[4].same,'speed',0)
 historyCheck(info,common)
})
test('仅按已录按键复演 150 条，坏输入与未知路径拒绝',async()=>{
 assert.deepEqual(await replayStored(),{pairs:75,tracks:150,frames:25570})
 for(const input of [[['z',1]],[['a',0]],[['rr',3]],[['d',1.5]],[['l',18001]],[]])
   await assert.rejects(playKeys('construct','sweep',input))
 await assert.rejects(playKeys('../construct','pulse',[['a',1]]))
})
test('六个分支各 108 组首段对照，保留等潮更费氧和更省氧两类反例',async()=>{
 const r=await spread()
 assert.deepEqual(r['expedition.pulse'].facts,{waitUsesMore:72,waitUsesLess:36})
 assert.deepEqual(r['construct.pulse'].facts,{corrected:108,rockAlongEdge:99,onlyWalls:9})
})
test('首轮以外的难度和目标也可建立并接收操作',async()=>{
 for(const engine of Object.keys(games)){
  const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
  for(const pattern of Object.keys(games[engine].variants)){
   for(const [difficulty,seed,target,world,feel] of [['easy',1,3,'neon','flow'],['hard',9999,7,'dusk','weight']]){
    const cfg={engine,pattern,difficulty,seed,target,world,feel}
    const scene=createScene(cfg)
    assert.ok(describeMechanism(cfg))
    scene.step(1/60,{right:true,action:true})
    assert.ok(Number.isFinite(scene.snapshot().score))
    scene.reset()
    assert.equal(scene.snapshot().status,'playing')
   }
  }
 }
})
