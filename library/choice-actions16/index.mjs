// Browser runtime contains only a location, the source digest and a product explanation.
// One complete relation can be more specific than a "choices matter" genre tag.
import {stamp} from '../actions/binding.mjs'
import {spans} from './spans.mjs'
const choices={
  screen:['按明示标准筛选资料','在录用和淘汰之间作判断'],
  verify:['对照多份资料','核实一项说法是否成立'],
  refuse:['按文件要求查找差异','判断能否放行'],
  position:['在回合中选择站位','为下一步移动预作安排']
}
export function groundedChoices(record){
  if(!record?.steamId)return []
  const pack=spans.get(stamp(record))
  if(!pack||pack[0]!==record.steamId)return []
  return pack[2].map(({type,at,size,words})=>{
    const board=type==='position',engine=board?'tactics':'deduce',rule='zh.focus.'+type
    const [cue,purpose]=choices[type]
    const limit=board?'只借回合选位，拦截目标和方格是原创设计，不含队伍与地形。':'只借核对和排除，不含人物裁量、职业流程或剧情结果。'
    const effect=board?'预读来路，选择走一格还是等待':'对照两条线索，划去不符的站点'
    return {engine,pattern:'switch',extractor:'localized',confidence:'strong',rank:94,
      origin:'原作中文介绍',source:'https://store.steampowered.com/app/'+record.steamId+'/?l=schinese',
      cues:[cue,purpose],rule,reason:cue+'。这局改成'+effect+'。',limit,
      witness:{relation:type,words:[...words]},
      store:{appid:record.steamId,locale:'schinese',digest:pack[1],evidence:[{code:rule,at,size}]}}
  })
}
// Preserve existing direct choices. A broad narrative tag alone does not say that an
// author wants relationship meters. Keep that option selectable and old recipes pinned.
export function preferConcrete(before,after){
  if(before[0]?.mode!=='rule'||before[0].key!=='story.sweep'||
    !/^(?:(?:action|genre)\.story\.sweep|actions\.choices)$/.test(before[0].rule)||
    !before[0].cues.every(s=>/^(?:选择取向|多结局|互动小说|视觉小说|剧情分支|互动叙事|文字冒险|互动电影|分支剧情|选择影响故事发展)$/.test(s)))return after
  const direct=after.find(x=>(x.rule?.startsWith('zh.focus.')||['zh.link.testimony','zh.link.corroborate','zh.link.cost'].includes(x.rule))&&x.proof.decision==='pass')
  return direct&&direct!==after[0]?[direct,...after.filter(x=>x!==direct)]:after
}
