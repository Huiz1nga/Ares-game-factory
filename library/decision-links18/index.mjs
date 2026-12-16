import {stamp} from '../actions/binding.mjs'
import {spans} from './spans.mjs'
// Only the decision after a verified player verb is borrowed. Every added
// consequence must be distinguished from the original in the playable brief.
const map={
  testimony:['story.switch','向人问话，寻找破案的线索','从对话里认出线索，挑选去处','只借对话找线索。路标、改口和走错路的代价均为原创，没有原作案情与审讯。'],
  corroborate:['deduce.switch','搜集证据，研究不同的材料','对照图案和条纹，排除不合的物件','只借读材料找依据这一步。物件、两条排除规则与结论均为原创。'],
  companion:['quest.switch','用同行伙伴的能力探索','出发前挑伙伴，利用特长过关','只借同伴协助探索。选人时点与挑战为原创，没有培育和原作角色。'],
  village:['settle.switch','建造聚落，经营产业或管理资源','把供能点、矿场和工坊接起来','只借建造与生产关系。电网为本局设定，没有开放经营或阵营系统。'],
  screen:['tactics.switch','在棋盘上安排队员站位，阻挡对方前进','预判来路，走格拦截或等一轮','只借站位阻拦。只操控一个位置，没有球队、球赛、训练或联赛。'],
  harvest:['workshop.pulse','种植采收、加工后交单','摘果榨汁，决定何时交货','只保留收成、加工、交单。没有耕种、季节或自由定价。'],
  supply:['survive.sweep','躲开追击，沿途收集物品','绕行追兵，在两类增益中择一','保留回避与拾取。增益和路径均为原创，没有原作装备。'],
  cost:['story.pulse','决定花费哪种有限资源并承担后果','决定用油还是用绳，影响之后的余量','只借有限资源的取舍。油绳与故事均为原创。']
}
export function linkedActions(record){
  if(!Number.isSafeInteger(record?.steamId))return []
  const pack=spans.get(stamp(record))
  if(!pack||pack[0]!==record.steamId)return []
  return pack[2].map(({type,at,size,words})=>{
    const [key,cue,effect,limit]=map[type]
    const [engine,pattern]=key.split('.'),rule='zh.link.'+type
    return {engine,pattern,extractor:'localized',confidence:'strong',rank:89,origin:'原作中文介绍',
      source:'https://store.steampowered.com/app/'+record.steamId+'/?l=schinese',cues:[cue],rule,limit,
      reason:cue+'。这局改为'+effect+'。',witness:{relation:type,words:[...words]},
      store:{appid:record.steamId,locale:'schinese',digest:pack[1],evidence:[{code:rule,at,size}]}}
  })
}
