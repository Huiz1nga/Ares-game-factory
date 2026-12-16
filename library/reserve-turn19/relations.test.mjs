import {test} from 'node:test'
import assert from 'node:assert/strict'
import {extract} from './extract.mjs'
import {mappings} from './mapping.mjs'

// New synthetic controls. None is used for production binding.
const cases={
  stock:'生产的产品可以用于扩建，也能出售',
  capital:'将收入用于升级车间增加产能，或者保留金币开设新的门店',
  throughput:'调节进料和出料，控制生产速度，避免积压',
  capacity:'投入资金升级熔炉后加快生产速度',
  reinvest:'利用销售收入添置烤箱',
  price:'设定商品售价，在顾客满意度与收益之间达到平衡',
  workingFunds:'控制存货和采购，防止现金不足',
  supplies:'先买粮食还是储存木材',
  route:'走捷径会消耗更多体力',
  returnNow:'继续冒险搜寻更多资源，还是先返航',
  returnWhen:'搜集补给，然后选择何时返航',
  safeReturn:'收集足够资源并安全返航，否则就失去一切',
  timedReturn:'采集材料，在规定时间内回到营地',
  pack:'携带重量有限，你得考虑哪些物品带回，哪些要放弃',
  sequence:'安排每回合的手牌打出次序',
  recycle:'丢弃一张手牌换取2点能量'
}
test('every relation has an independent positive control and literal ordered tokens',()=>{
  assert.deepEqual(Object.keys(cases).sort(),Object.keys(mappings).sort())
  for(const [type,example] of Object.entries(cases)){
    const text='🐟。'+example+'。'
    const hits=extract(text)
    assert.deepEqual(hits.map(x=>x.type),[type],example)
    const [{at,size,words}]=hits
    assert.equal(at,3,example)
    assert.equal(text.slice(at,at+size),example)
    let index=at
    for(const word of words){
      const start=text.indexOf(word,index)
      assert.ok(start>=index&&start<at+size)
      index=start+word.length
    }
  }
})

const weak=[
 '你是否希望规划出牌顺序？','系统处理定价和出货，利用销售收入添置烤箱。','只说明怎样利用利润扩大餐厅。',
 '用利润购买商店皮肤。','用利润购买厨房装饰品。','用利润扩建餐厅模型。','不使用利润扩建商店。',
 '采集木料和水，在严寒中生存，找到出路。','经营商铺，招募员工，发行卡牌。',
 '雇员为你带来收益，所有生产都很重要。','食物、饮水和资源都很有限。',
 '升级建筑。提升收集效率。','管理库存与采购，资金是个谜。','规划路线，管理食物和补给。',
 '收集宝藏，前往撤离点。','拿着背包离开就能通关。','利用利润购买皮肤和家具。',
 '消耗体力，在地图上寻找队友。','购买土地扩张领土，采集矿石。','把握卡牌间的协同效应，打出连击。',
 '安排卡牌展示顺序，分享卡组。','使用能量打出手牌，丢弃后不返还能量。',
 '收集手牌。弃掉手牌。获得能量。','走近路能看到更多物资。','收集物资，在限定时间内找到撤离点。',
 '管理库存和进货\n避免资金短缺','选择出牌的角色，顺序随机。','收集资源，何时获得补给？',
 '平衡成本，调整价格不会增加盈利。','生产的原料可以用于扩建，也可禁止出售。',
 '荒岛求生需要资源，收集、建设、贸易、撤离。','玩家想知道对手如何规划出牌顺序。',
 '游戏背景是店铺升级，场景里有赚到的钱。','玩家可选择牌组，但出牌顺序由电脑决定。',
 '回收手牌获得能量仅限于预告片。','《利用利润扩建餐厅》是一篇故事。',
 '客服答复：暂未计划使用利润购买设备。','前往另一条路线。消耗更多耐力。',
 '选择路线，节省时间，管理资源。','矿井存在，提升产量会增加成本。',
 '改良熔炉后可加快生产速度。','升级生产线可以增加生产效率。','将生产设施升级会增加产量。',
 '从开局到撤离途中收集物资，保留体力。','利润投入广告但不会提升收益，还是保留金币开设门店。',
 '敌人：\n规划出牌顺序。','商人拿着钱，替你用利润扩建餐厅。',
 '游戏录像里玩家在规划出牌顺序。','在宣传中用经营所得购买炉灶。','敌方店员会用营业收入升级商店。'
]
test(weak.length+' near misses: theme, item, non-player, denial and disconnected clauses',()=>{
  assert.deepEqual(weak.filter(text=>extract(text).length),[])
})
const pre=['你不能','尚未实装','你只是观看别人','允许对手','不允许你','不会由你','系统将自动','计划加入','雇员会','敌方负责','你不需要','NPC会','如果未来能够','试玩预告片里可以','自动','敌人：','已取消','不支持以下操作：\n','《']
const post=['，现已删除','，但玩家只能观看','只能由系统负责','这些功能尚未实装','仅在演示片中出现','，只是一种设想','，但实际无法操作','，由电脑执行','的玩法已移除','，系统代劳']
test((pre.length+post.length)*Object.keys(cases).length+' scope mutations cannot appoint a player',()=>{
  const bad=[]
  for(const [type,example] of Object.entries(cases)){
    for(const word of pre)if(extract(word+example+(word==='《'?'》':'')).length)bad.push([type,word])
    for(const word of post)if(extract(example+word).length)bad.push([type,word])
  }
  assert.deepEqual(bad,[])
})
test('independent predicates and one entry per playable variant',()=>{
  const text='你不能控制天气。然而你可以'+cases.price+'。'+cases.reinvest+'。'+cases.recycle+'。'+cases.sequence
  assert.deepEqual(extract(text).map(x=>x.type),['reinvest','recycle','sequence'])
  assert.deepEqual(extract('敌人自动选择路线。不过你可以'+cases.sequence).map(x=>x.type),['sequence'])
  for(const input of [null,'',1,[],{}])assert.deepEqual(extract(input),[])
})
