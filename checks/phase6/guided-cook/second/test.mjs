import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cases,caseSHA} from '../cases.mjs'
import {handwork as check} from '../../../../studio/forge/handwork/index.mjs'

const baseline=JSON.parse(readFileSync(new URL('baseline/observations.json',import.meta.url)))
const task={'手作':'manual','经营':'shop','待问':'unclear','调度':'dispatch'}
const party={'未提':'none','同机轮流':'turns','同机同时':'simultaneous','在线同局':'online','待问':'unknown','各玩':'file'}
test('public positives match the original 18 frozen expectations for activity and participation',()=>{
 assert.equal(baseline.caseSHA,caseSHA)
 assert.deepEqual(baseline.rows.map(r=>r.id),cases.map(c=>c.id))
 for(const [i,row] of baseline.rows.entries()){
   const m=check(row.positive)
   assert.equal(m?.activity,task[cases[i].intent],row.id)
   assert.equal(m?.play,party[cases[i].party],row.id)
   assert.ok(!['manual','unclear'].includes(m.activity)||['hold','ask'].includes(m.mode))
   assert.ok(m.reason&&(!['hold','ask'].includes(m.mode)||m.question))
 }
})
test('manual work requires a capability even with named references',()=>{
 for(const s of [
  '左手揉两下再反复折面团','手动反复揉折','把面皮翻折几次','沿虚线缝一条围巾','按图穿针走线','自己逐针绣花',
  '用手指给曲奇挤花','必须手动装饰蛋糕','切换裱花嘴在边缘画花','拖动陶泥塑形','按拉坯力度做陶罐',
  '自己掌握火候再出炉','根据颜色调节炉温','面包进炉后手动翻面','经营糕点店，我自己揉面接单'
 ]){
   const m=check(s,true)
   assert.equal(m?.mode,'hold',s)
   assert.equal(m.activity,'manual',s)
   assert.equal(m.keepReference,true,s)
   assert.ok(m.limits.some(v=>v.id==='handwork'),s)
 }
})
test('no background, reference, figurative gesture or unrelated operation should be turned into work',()=>{
 for(const s of [
   '背景里是店员裱花','面包铺只是布景，玩家靠节拍跳跃','想在面包店门口跑酷',
   '去找奶酪和面包','用一根针挑气球','换个视角把两幅画面揉在一起',
   '在派对上驾驶飞艇','滑翔穿门，飞过手工陶杯展厅','调节温度控制飞船引擎',
   '装饰自己的房间，拖椅子归位','一起轮流划桨点灯','把同色货物合在一起',
   '自己驾驶货车赶去送货','玩一局三消','',null
 ])assert.equal(check(s),null,s)
 for(const s of ['玩法参考《陶艺烘焙经营》，视觉参考《揉面工坊》','画风像《手工蛋糕》','烘焙题材'])assert.equal(check(s,true),null,s)
})
test('delegation is not a mandatory gesture',()=>{
 for(const s of ['让店员揉面，我来报价','机器自动烤，面包师负责裱花，我负责进货','揉面交给伙计，我在前台接单','我做生意，员工控制火候','经营陶杯店，拉坯让师傅做','单人经营刺绣店','卖曲奇和面包，负责备货']){
   const m=check(s)
   assert.equal(m?.activity,'shop',s)
   assert.deepEqual(m.steps,[],s)
   assert.equal(m.mode,'check',s)
 }
 assert.equal(check('让店员收款，我自己揉面')?.activity,'manual')
})
test('a customer order differs from assigning delivery',()=>{
 for(const s of ['蛋糕店来单后备货交单','只接订单然后报价','经营一家外卖铺','看顾客预算卖蛋糕','自己采苹果、榨汁、交订单'])assert.equal(check(s)?.activity,'shop',s)
 for(const s of ['把订单分给骑手','分派配送订单','派两辆货车送包裹','按截止时间调度无人机','给不同司机分配订单','按路况安排配送路线'])assert.equal(check(s)?.activity,'dispatch',s)
 const both=check('开店接单，然后分派订单给骑手')
 assert.equal(both.activity,'mixed')
 assert.equal(both.mode,'ask')
 assert.equal(check('经营烘焙铺还要亲手挤奶油')?.shop,true)
})
test('sharing does not make a co-op session or remove explicit synchronisation',()=>{
 for(const s of ['单人网页游戏，分享给朋友','把离线版发给好友各自打开','发网页给姐姐分别玩','经营小店，导出文件一人一份']){
   const m=check(s)
   assert.equal(m?.play,'file',s)
   assert.deepEqual(m.limits,[])
 }
 for(const s of ['联网合作开店','联机揉面，文件发给朋友各自玩','同步订单，还要发文件各玩一份','朋友异地开同一家店，一起备货','手作坊要在线同局']){
   const m=check(s)
   assert.equal(m?.play,'online',s)
   assert.equal(m.mode,'hold',s)
   assert.ok(m.limits.some(v=>v.id==='online'))
 }
 assert.equal(check('同一台电脑卖蛋糕，分开按键，还想发文件各玩一份')?.play,'simultaneous')
 assert.equal(check('共用一台设备经营小摊')?.play,'local')
 assert.equal(check('和妹妹一起缝制玩偶')?.play,'unknown')
 assert.equal(check('和朋友轮流揉面')?.limits.length,2)
})
test('both explicit manual input and independent sharing survive',()=>{
 const marker=check('自己调炉温控制火候，做完发文件给朋友各自玩')
 assert.equal(marker.play,'file')
 assert.equal(marker.mode,'hold')
 assert.deepEqual(marker.limits.map(l=>l.id),['handwork'])
})

import {handworkLimits} from '../../../../studio/forge/handwork/index.mjs'
test('limits compose without removing synchronisation, editing the host or swallowing unrelated gaps',()=>{
 const original=Object.freeze([{id:'resume'},{id:'together'}].map(Object.freeze))
 const file=check('采果交单，发文件给朋友各自玩')
 assert.deepEqual(handworkLimits(file,original),[{id:'resume'}])
 const online=check('实时联机，亲手擀面，做完发给朋友各自玩')
 const merged=handworkLimits(online,original)
 assert.deepEqual(merged.map(v=>v.id),['resume','together','online','handwork'])
 assert.deepEqual(handworkLimits(online,merged),merged)
 assert.deepEqual(handworkLimits(file,merged),merged)
 assert.deepEqual(handworkLimits(null,original),original)
 assert.equal(check('给异地朋友发网页各自玩')?.play,'file')
 assert.equal(check('我把面团和黄油揉在一起')?.play,'none')
 assert.equal(check('手作只是背景，我在路上跑酷'),null)
})
