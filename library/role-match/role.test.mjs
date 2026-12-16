import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as api from './index.mjs'
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {specFor,roles} from './roles.mjs'
import {read,sha,get,verified} from './source.mjs'
import {extract} from './extract.mjs'
import {storeText} from './language.mjs'
const {dispatchFor,scopeFor}=api
const record=(summary,genre='任务调度',play=[])=>({genre,summary,play})
const choice=(engine,pattern='sweep',decision='pass')=>({engine,pattern,proof:{decision}})
const sample=['在三条航线之间调派两名信使按时限处理订单','在两座工厂之间分配工人，采集、加工原料并装箱','根据风向预报提前安排队员前往不同站点']
test('仅有两个公开入口，21 类旧玩法均按实际变体取说明',()=>{
 assert.deepEqual(Object.keys(api).sort(),['dispatchFor','scopeFor'])
 const engines=new Set(roles.map(x=>x.engine))
 assert.equal(engines.size,21)
 for(const engine of engines)for(const pattern of ['sweep','switch','pulse']){
  assert.ok(specFor(engine,pattern))
  const s=scopeFor(record('','其他'),choice(engine,pattern))
  assert.equal(s.kind,'analogy')
  assert.ok(s.why&&s.loss)
 }
})
test('三个调度方向需要控制成员并具有匹配的额外约束',()=>{
 for(const [i,t] of sample.entries()){
  const r=Object.freeze(record('🍊开场。'+t))
  const [v]=dispatchFor(r)
  assert.equal(v.pattern,['sweep','switch','pulse'][i])
  assert.equal(v.confidence,'strong')
  const {at,size}=v.archive
  assert.equal(r.summary.slice(at,at+size),t)
  assert.equal(scopeFor(r,v).kind,'core')
  assert.equal(scopeFor(r,{...v,proof:{decision:'confirm'}}).kind,'analogy')
  assert.equal(scopeFor(r,{...v,witness:{...v.witness,actionAt:456}}).kind,'none')
  assert.equal(scopeFor(record(r.summary,'多人角色扮演'),v).kind,'part')
 }
})
test('无任务优先级不伪造时限或周期，只送待确认',()=>{
 const r=record('给三名队员分配任务')
 const [v]=dispatchFor(r)
 assert.equal(v.confidence,'partial')
 assert.equal(v.pattern,'sweep')
 assert.equal(scopeFor(r,v).kind,'analogy')
 assert.equal(scopeFor(r,{...v,mode:'custom'}).kind,'custom')
})
test('不由玩家调配、只选队友、否定、分资源、多人、宣传全部拒绝',()=>{
 for(const summary of [
 '队员们自己分配任务','没有给队员分配任务的入口','拒绝给工人分配任务','由电脑给队员分配任务',
 '队友会安排队员前往据点','招募船员后由船长安排各个队员承担不同工作','选择不同队员参加任务',
 '四人联机各自负责一条路线','小队成员一起分配任务，分别负责不同区域','游戏无需安排船员工作',
 '你扮演一名信使，接受船长分配的任务','替商人开车送货','招募信使与伙伴一起送货',
 '未来版本会给三名队员分配任务','安排队员的上场顺序','分配资源升级设施','分配角色成长点',
 '通过选项选择一名队员','给队员分配行动点','把队员安排在前后排，自动战斗'
 ])assert.equal(dispatchFor(record(summary)).length,0,summary)
 for(const text of ['The AI will assign workers to different jobs.','You cannot assign workers to different jobs.',
 'Assign tasks to your friends.','Your friends will assign tasks to different workers.','Trailer: assign workers to different jobs.']){
  const [, ,orders]=extract(record(''),[{lang:'english',summary:text,description:''}])
  assert.equal(orders.length,0,text)
 }
})
test('档案名、编号与语言版本不投票，语义关系决定结果',()=>{
 const r=record(sample[1])
 const a=dispatchFor({...r,id:'dummy-one',title:'赛车',series:'测试'})
 const b=dispatchFor({...r,id:'dummy-two',title:'生存',series:'另一系列'})
 assert.deepEqual(a,b)
 assert.deepEqual(dispatchFor({title:sample[1],genre:'模拟',play:[]}),[])
 const order=extract(r,[{lang:'english',summary:'Assign workers to different jobs.',description:''},{lang:'schinese',summary:sample[1],description:''}])[2]
 assert.equal(order.length,1)
 assert.equal(order[0][0],'switch')
})
test('确认、次选、作者补答和手动改编独立，原选顺序不变',()=>{
 const a=Object.freeze({...choice('story'),key:'story.sweep'}),b=Object.freeze({...choice('collect','switch'),key:'collect.switch'})
 const r=Object.freeze({...record('你整理散落的物件，把它们放回合适的位置。','整理'),available:[[a,b]]})
 assert.equal(scopeFor(r,a).kind,'analogy')
 assert.equal(scopeFor(r,b).kind,'core')
 assert.equal(scopeFor(r,b.key).kind,'core')
 for(const k of ['?dispatch.pulse','@collect.sweep','@jump',{...b,mode:'custom'},{...a,rule:'author-answer'}])
   assert.equal(scopeFor(r,k).kind,'custom')
 for(const c of [null,undefined,'random','@unknown.sweep',{engine:'toString',pattern:'sweep'},{...b,proof:{decision:'veto'}},{...b,key:'story.switch'}])
   assert.equal(scopeFor(r,c).kind,'none')
 assert.equal(scopeFor(r,{...b,proof:{decision:'confirm'}}).kind,'analogy')
 assert.equal(r.available[0][0],a)
})
test('主要选择需要因果与玩家控制，竞争主线和动作方向优先',()=>{
 const a=record('你在赛道上反复漂移过弯，争取最快圈速。','赛道竞速')
 assert.equal(scopeFor(a,choice('drive')).kind,'core')
 assert.notEqual(scopeFor({...a,genre:'车队经营与竞速'},choice('drive')).kind,'core')
 assert.notEqual(scopeFor(record('由电脑驾驶赛车过弯完成赛道。','竞速'),choice('drive')).kind,'core')
 assert.equal(scopeFor(record('观察对手射门，守门员扑救球门前的来球。','足球'),choice('sport')).kind,'analogy')
 assert.notEqual(scopeFor(record('你的选择决定多种结局。','选择取向'),choice('story')).kind,'core')
 const x=scopeFor(record('与朋友在开放世界中体验多人实时指挥和物理模拟。','模拟'),choice('tactics'))
 for(const text of ['联机','开放世界','实时指挥','拟真物理'])assert.ok(x.loss.includes(text))
})
test('来源核验严格核对编号、语言、名称和 SHA-256',()=>{
 const r={steamId:123,title:'样品',en:'Example',aliases:[]}
 const s={name:'Example',lang:'schinese',id:123,summary:'简述',description:'补充'}
 s.digest=sha([s.name,s.summary,s.description].join('\n'))
 assert.equal(verified(r,s,'schinese'),true)
 for(const patch of [{id:124},{lang:'english'},{digest:'x'},{summary:'错'},{name:'Other',digest:sha('Other\n简述\n补充')}])
   assert.equal(verified(r,{...s,...patch},'schinese'),false)
})
test('全量档案和候选封存，运行时只含证据坐标和摘要',()=>{
 const old=JSON.parse(read('base.json'))
 assert.equal(new Set(records.map(stamp)).size,3341)
 assert.equal(sha(old),JSON.parse(read('scope.json')).identity)
 assert.equal(Object.values(old).flat().length,6256)
 const json=JSON.parse(read('results.json'))
 assert.equal(json.sample.tickets,148)
 assert.equal(json.sample.distinct,145)
 assert.equal(json.first.none,292)
 assert.deepEqual(json.byPattern,{'sweep/part':1,'switch/part':7,'sweep/analogy':9,'switch/analogy':5})
 for(const n of ['proofs','flags'])assert.ok(!/[\u4e00-\u9fff]|https?:/.test(read(n+'.mjs')))
})
test('实库所有调度候选能定位，改写标题与错误摘要无法借用商店证据',()=>{
 let n=0
 for(const r of records){
   const ds=dispatchFor(r)
   assert.ok(ds.length<=1)
   for(const v of ds){
     n++
     const {actionAt:a,actionSize:k}=v.witness
     const {at,size}=v.archive||v.store.evidence[0]
     assert.ok(a>=at&&k>0&&a+k<=at+size)
     assert.notEqual(scopeFor(r,v).kind,'core')
     if(v.store){
       assert.equal(dispatchFor({...r,title:r.title+'-异名',summary:''}).some(x=>x.store),false)
       assert.equal(scopeFor(r,{...v,store:{...v.store,digest:'bad'}}).kind,'none')
       if(process.env.ROLE_MATCH_SOURCE==='1'){
         const raw=get(r,v.store.lang)
         assert.equal(raw.digest,v.store.digest)
         assert.equal(storeText(raw).slice(a,a+k).length,k)
       }
     }else assert.equal(r.summary.slice(a,a+k).length,k)
   }
 }
 assert.equal(n,22)
})
