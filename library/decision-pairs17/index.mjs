// Each entry holds one linked action in the source and the narrower playable
// decision. No title IDs, arbitrary synonyms or generated controls enter a span.
import {stamp} from '../actions/binding.mjs'
import {spans} from './spans.mjs'
const definitions={
  price:['workshop.switch','买入商品，再决定卖价','看两档报价能否成交','顾客预算为本局设定，不含实时行情与自由定价。'],
  trade:['workshop.switch','为商品报价并面对市场反馈','做蛋糕后选择报价','客人和预算由本局设定，没有原作的货品、店铺或销售系统。'],
  ally:['quest.switch','搭配阵容，招募能支援队伍的伙伴','按不同特长选出同行搭档','只借选人的取舍。后续是原创摘星挑战，没有原作的自动战斗和成长系统。'],
  party:['quest.switch','用不同特长的队员组队','按不同特长选出同行搭档','只在出发前组队。后续是原创摘星挑战，没有原角色或技能。'],
  furnish:['collect.sweep','挑选家具装饰家园','把摆件放到合适的家具旁','相邻摆放是本局规则。只借布置环节，不含前置解谜与装修工具。'],
  arrange:['collect.sweep','选择并摆放家具','给摆件挑一个合适的位置','相邻摆放是本局规则，没有原作的自由建造或装修系统。'],
  relationship:['story.sweep','决定把时间留给哪位同伴','选择帮谁带路，观察双方的信任','只借关系取舍。两位同伴和路上的事件均为原创。'],
  trust:['story.sweep','让自己的选择影响同伴关系','选一位同伴帮忙，观察双方的信任','只借关系反馈，不含原作人物、对话和结局。'],
  passage:['construct.sweep','创造物体，开辟跨越障碍的通路','用有限的桥材连通两处','只借搭路。没有原角色、物理模拟或中途换人，送礼为本局目标。'],
  bridge:['construct.sweep','建路连接不同地点','选格铺桥，让礼物到达对岸','只借造路和连通，路线、运输工具与经济规则均有简化。'],
  guard:['duel.pulse','主动闪避与格挡','闪开提示，再择机回弹','只借反应时机，跳台和回弹是原创规则，没有原作装备或技能。'],
  timed:['duel.pulse','把握闪避和招架的时机','躲开后看准时间回弹','只借反应时机，跳台和回弹是原创规则，不含自由连招。']
}
export function pairedChoices(record){
  if(!Number.isSafeInteger(record?.steamId))return []
  const pack=spans.get(stamp(record))
  if(!pack||pack[0]!==record.steamId)return []
  return pack[2].map(({type,at,size,words})=>{
    const [key,cue,what,limit]=definitions[type],rule='zh.pair.'+type
    const [engine,pattern]=key.split('.')
    return {engine,pattern,extractor:'localized',confidence:'strong',rank:91,origin:'原作中文介绍',
      source:'https://store.steampowered.com/app/'+record.steamId+'/?l=schinese',
      cues:[cue],rule,reason:cue+'。这局改为'+what+'。',limit,
      witness:{relation:type,words:[...words]},
      store:{appid:record.steamId,locale:'schinese',digest:pack[1],evidence:[{code:rule,at,size}]}}
  })
}
