import {stamp} from '../actions/binding.mjs'
import {spans} from './spans.mjs'
import {transfer} from './transfer.mjs'

// 与 linkedActions 一样，只向上游提供动作关系。无选择、资格或评分写入。
// 版本后缀来自已有正文校验值，用于区分同类来源，绝不参加语义判断。
export function candidates(record){
  const id=record?.steamId
  if(!Number.isSafeInteger(id)||id<=0||record.url!=='https://store.steampowered.com/app/'+id+'/'||
    typeof record.title!=='string'||typeof record.id!=='string'||!Array.isArray(record.play)||
    !Array.isArray(record.aliases))return []
  const row=spans.get(stamp(record))
  if(!row||row[0]!==id||!/^[a-f0-9]{64}$/.test(row[1]))return []
  const result=[]
  for(const {type,at,size,words} of row[2]){
    const relation=transfer(type)
    if(!relation||!Number.isSafeInteger(at)||at<0||!Number.isSafeInteger(size)||size<1||
       !Array.isArray(words)||words.length<3)continue
    const {engine,pattern,cue,operation,limit}=relation
    const rule='zh.compare.'+type+'.'+row[1].slice(0,12)
    result.push({engine,pattern,extractor:'localized',confidence:'strong',rank:89,
      origin:'原作中文介绍',source:record.url+'?l=schinese',cues:[cue],rule,limit,
      reason:cue+'。这局改为'+operation+'。',witness:{relation:type,words:[...words]},
      store:{appid:id,locale:'schinese',digest:row[1],evidence:[{code:rule,at,size}]}})
  }
  return result
}
