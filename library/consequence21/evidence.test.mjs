import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {verify,sha} from '../route-bilingual19/catalog.mjs'
import {extract,decide} from './extract.mjs'
import {compare,publish} from './compare.mjs'
import {candidates} from './index.mjs'
import {relations} from './relations.mjs'
const zh='schinese',en='english'
const positives=[
  [zh,'inventory','你要权衡卖出存货，还是留着扩建。'],
  [en,'inventory','Balance growth against selling your inventory.'],
  [zh,'rent','购入公寓，收取房租。'],
  [en,'rent','Buy apartments and rent them out.'],
  [zh,'reinvest','把经营所得投入扩建餐厅，吸引更多的顾客。'],
  [en,'reinvest','Spend your revenue to expand the restaurant to accommodate more guests.'],
  [zh,'expand','招揽客人，赚取资金，用于酒店扩建。'],
  [en,'expand','Generate profits by serving guests, then use that money to expand the hotel.'],
  [zh,'machine','购买加工机器来提高产量。'],
  [en,'machine','Upgrade your furnaces to boost output.'],
  [zh,'rush','备好餐品，并在食客离开前送到。'],
  [en,'rush','Prepare and deliver meals before the guests leave.'],
  [zh,'split','安排员工，分派任务，确保客人得到及时的服务。合理安排送餐。'],
  [en,'split','Divide your tasks among the team to deliver all orders on time.'],
  [zh,'staffed','指派工人负责种植和加工，让工厂自动运转。'],
  [en,'staffed','Assign staff to harvesting and processing to automate the workflow.'],
  [zh,'gather','调配工人前往不同的农场，收集粮食。'],
  [en,'gather','Allocate workers to mines to gather ore.'],
  [zh,'budget','参考买家的预算定价，否则会失去交易。'],
  [en,'budget','Every client has a budget. Pick a price they can afford.'],
  [zh,'processing','把材料制作成产品，再出售赚钱。'],
  [en,'processing','Process ingredients into goods and sell them for a profit.'],
  [zh,'sizes','根据订单制作指定数量的商品，打包发货以完成订单，获得报酬。'],
  [en,'sizes','Accept orders for specific goods and quantities, pack orders and load trucks to complete contracts for pay.'],
  [zh,'harvest','将采摘的水果做成鲜酿然后出售。'],
  [en,'harvest','Transform the harvest into tasty dishes and serve them to guests.'],
  [zh,'order','接单，将餐品备齐放进纸袋，交给顾客后收款。'],
  [en,'order','Receive orders, prepare meals and deliver them to guests.'],
  [zh,'made','将做好的家具送到客户，获得货款。'],
  [en,'made','Deliver your finished items to clients for cash.']
]
const negatives=[
  [zh,'购买住宅，收取租金。这一功能只能由非玩家运行。'],
  [zh,'购买住宅，收取租金。只有电脑可以这么做。'],
  [zh,'购买设备，提升效率。'],
  [en,'Upgrade your buildings to increase energy efficiency.'],
  [en,'Upgrade buildings to increase driving efficiency.'],
  [en,'Upgrade your equipment to improve battle efficiency.'],
  [en,'Buy apartments and rent them out. This is a movie.'],
  [en,'Buy apartments and rent them out. Only NPCs can do that.'],
  [en,'The task is automated. Buy apartments and rent them out.'],
  [zh,'镇上有商店，田野里有不少工人。'],
  [zh,'商店营业三周，限时折扣，过期作废。'],
  [zh,'刚才是来访者的订单，他的工作效率很高。'],
  [zh,'收集资源，碰到顾客时展开对话。'],
  [zh,'你可以卖出不需要的收藏，做更多衣服。'],
  [zh,'你需要分配工作，优先完成主线任务。'],
  [zh,'经营咖啡店，招募厨师，解锁菜谱。'],
  [zh,'有出餐时间表，客人很满意。'],
  [zh,'购买新设备来装修店铺，给租户留下好印象。'],
  [zh,'到市场购买商品，回家后装修房屋。'],
  [zh,'编辑器能把扩建按钮改成租金。'],
  [zh,'开采材料，加工原料，制造零件，完成合同，获得报酬。'],
  [zh,'购买工具，提升效率。'],
  [zh,'用这些钱扩大场地，吸引更多顾客。'],
  [zh,'客人会按要求制作指定数量的商品，打包发货以完成订单，获得报酬。'],
  [zh,'你只能看店长购入公寓，收取房租。'],
  [zh,'你看到牧民调配工人前往不同的农场，收集粮食。'],
  [zh,'店员会接单，将餐品备齐放进纸袋，交给顾客后收款。'],
  [zh,'其他玩家负责以下操作：\n• 购入公寓，收取房租。'],
  [zh,'功能清单暂不支持：\n• 购买加工机器来提高产量。'],
  [zh,'制作组希望在将来加入：购买加工机器来提高产量。'],
  [zh,'在过场里，主角购入公寓，收取房租。'],
  [zh,'《购入公寓，收取房租》是一份营商手册。'],
  [zh,'不能购入公寓，收取房租。'],
  [zh,'不要调配工人前往不同的农场，收集粮食。'],
  [zh,'购入公寓，收取房租。该功能已经移除。'],
  [zh,'指派工人负责种植和加工，让工厂自动运转。玩家只能旁观。'],
  [zh,'接单，将餐品备齐放进纸袋，交给顾客后收款。由系统自动完成。'],
  [zh,'将采摘的水果做成鲜酿然后出售吗？'],
  [zh,'顾客要的餐品已经准备好。第二天把食材收进包里。'],
  [zh,'你可以按订单选择颜色，客人们会当场出价。'],
  [zh,'上菜要在2分钟之内。\n在耐心耗尽之前把餐端出去。'],
  [zh,'玩家禁止备好餐品，并在食客离开前送到。'],
  [en,'A new order in the kingdom awaits you.'],
  [en,'Gather your party and set their orders.'],
  [en,'Deliver the best service in town.'],
  [en,'Grow crops. Visitors love the shop.'],
  [en,'Farm, craft, and sell your creations.'],
  [en,'Take your time with the orders. There are no deadlines.'],
  [en,'Join a team. Craft your own story.'],
  [en,'Your employees can buy apartments and rent them out.'],
  [en,'Other players upgrade your furnaces to boost output.'],
  [en,'Your helper can assign staff to harvesting and processing to automate the workflow.'],
  [en,'NPCs can:\nBuy apartments and rent them out.'],
  [en,'You watch a baker prepare and deliver meals before the guests leave.'],
  [en,'The system will automatically deliver your finished items to clients for cash.'],
  [en,'You cannot buy apartments and rent them out.'],
  [en,'Do not allocate workers to mines to gather ore.'],
  [en,'You see someone process ingredients into goods and sell them for a profit.'],
  [en,'Upgrade your furnaces to boost output. This feature was removed.'],
  [en,'Buy apartments and rent them out. You can only watch.'],
  [en,'In the trailer, you buy apartments and rent them out.'],
  [en,'In a future update, you may buy apartments and rent them out.'],
  [en,'Every client has a budget.\nPick a price they can afford.'],
  [en,'Every client has a budget. Walk to the field. Pick a price they can afford.'],
  [en,'Only NPCs can:\n- Upgrade your furnaces to boost output.'],
  [en,'A guide named "Upgrade your furnaces to boost output".'],
  [en,'Purchase the soundtrack to support production.'],
  [en,'Hatch creatures. Assign them to farming and processing to automate your shop.'],
  [en,'Assign them to buildings and watch them generate resources.']
]
test('跨场景新编正向句 '+positives.length+' 条，逐词回查位置并覆盖所有输出关系',()=>{
  const failures=[]
  for(const [locale,type,text] of positives){
    const full='🏙️。\n'+text
    const h=extract(full,locale).find(x=>x.type===type)
    if(!h){failures.push(text);continue}
    const span=full.slice(h.at,h.at+h.size)
    assert.ok(h.words.length>=3)
    let at=0
    for(const term of h.words){
      const index=span.indexOf(term,at)
      assert.ok(index>=at)
      at=index+term.length
    }
  }
  assert.deepEqual(failures,[])
  assert.deepEqual(new Set(positives.map(x=>x[1])),new Set(Object.keys(relations).filter(t=>t!=='contract')))
})
test('新编负例 '+negatives.length+' 条排除旁观、委托、撤销、虚构、功能清单与半句',()=>{
  assert.deepEqual(negatives.filter(([locale,t])=>extract(t,locale).length),[])
  assert.deepEqual(extract('Buy apartments and rent them out.','unverified'),[])
  assert.deepEqual(extract(null,zh),[])
})
test('双语必须独立成立，不加票，不拼半句，跨语明确否认优先',()=>{
  const docs=[{locale:en,text:'Buy apartments and rent them out.'},{locale:zh,text:'购入公寓，收取房租。'}]
  for(const order of [docs,[...docs].reverse()]){
    assert.equal(decide(order).raw.length,2)
    assert.deepEqual(decide(order).selected.map(h=>h.locale),[zh])
  }
  for(const text of ['你不能购入公寓，收取房租。','没有租金。'])assert.deepEqual(decide([docs[0],{locale:zh,text}]).selected,[])
  assert.deepEqual(decide([{locale:en,text:'Assign workers to mines.'},{locale:zh,text:'收集矿石。'}]).selected,[])
  assert.deepEqual(decide([{locale:en,text:'Prepare and deliver meals before the guests leave.'},{locale:zh,text:'没有任何时间限制。'}]).selected,[])
})
test('同引擎须有可区分输入，旧来源同段不可复用',()=>{
  const sample={type:'made',words:['制作完成','成品','交付'],at:39,size:12,locale:zh,digest:'abc'}
  assert.equal(publish(compare(sample,['workshop.switch'])),false)
  assert.equal(publish(compare({...sample,type:'harvest'},['workshop.switch'])),true)
  assert.equal(publish(compare(sample,['workshop.pulse'])),false)
  const older={engine:'idle',pattern:'sweep',store:{locale:zh,digest:'abc',evidence:[{at:50,size:8}]}}
  assert.equal(publish(compare(sample,[],[older])),false)
  assert.equal(publish(compare({...sample,at:38},[],[older])),true)
})
test('离线证据核对同商品、语种、名称及摘要，拒绝伪造和错误桥接',()=>{
  const r={steamId:31,title:'雨桥集市',en:'Rainbridge Market',aliases:[]}
  function mock(lang,name,id=31){
    const summary='🌿',description='A field.'
    return {lang,name,id,summary,description,digest:sha([name,summary,description].join('\n'))}
  }
  const source=mock(en,r.en),translation=mock(zh,'其他地区名称')
  assert.equal(verify(r,en,source).split,2)
  assert.equal(verify(r,en,{...source,summary:'new text'}),null)
  assert.equal(verify(r,en,{...source,description:'new description'}),null)
  assert.equal(verify(r,en,{...source,digest:'0'.repeat(64)}),null)
  assert.equal(verify(r,en,mock(en,r.en,32)),null)
  assert.equal(verify(r,en,mock(zh,r.title)),null)
  assert.equal(verify(r,en,mock(en,'Different')),null)
  assert.equal(verify(r,zh,translation),null)
  assert.equal(verify(r,zh,translation,mock(en,r.en,32)),null)
  assert.equal(verify(r,zh,translation,source).bridge,source.digest)
})
test('全库接口对照，来源与位置不串档，建议独立可变，不写评分和其他角色',()=>{
  const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
  const coverage=read('coverage.json')
  const prior=new Map(read('baseline.json').items.map(([s,k,b,keys])=>[s,keys]))
  let n=0
  for(const r of records){
    const before=JSON.stringify(r)
    const set=candidates(r)
    assert.equal(before,JSON.stringify(r))
    if(!set.length)continue
    const ids=new Set()
    for(const v of set){
      assert.ok(!ids.has(v.rule))
      ids.add(v.rule)
      const key=v.engine+'.'+v.pattern
      assert.equal(v.extractor,'localized')
      for(const k of ['kind','proof','world','feel','tempo','grade'])assert.ok(!(k in v))
      assert.ok(!prior.get(stamp(r)).includes(key))
      const link=coverage.links.find(x=>x.stamp===stamp(r)&&x.key===key&&publish(x.change))
      assert.equal(link.digest,v.store.digest)
      assert.equal(link.locale,v.store.locale)
      assert.equal(v.store.appid,r.steamId)
      assert.equal(v.source,r.url+'?l='+link.locale)
      assert.equal(v.rule,(link.locale===en?'en':'zh')+'.consequence21.'+link.type)
      assert.deepEqual(v.store.evidence,[{code:v.rule,at:link.at,size:link.size}])
      const original=candidates(r)
      v.witness.words[0]='伪造'
      v.store.evidence[0].at++
      v.cues.push('编辑')
      assert.deepEqual(candidates(r),original)
      n++
    }
    for(const patch of [{steamId:r.steamId+1},{url:'invalid'},{id:r.id+'x'},{title:r.title+'x'},{summary:'改'},{aliases:null}]){
      assert.deepEqual(candidates({...r,...patch}),[])
    }
  }
  assert.ok(n>0&&n===coverage.added.links)
})
