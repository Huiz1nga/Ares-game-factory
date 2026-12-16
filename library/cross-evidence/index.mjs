// Browser entry. Runtime uses only preverified proof locations and a catalog binding.
import {stamp} from '../actions/binding.mjs'
import {evidence} from './proofs.mjs'

const cues={
  liar:'综合多条线索辨认说谎者',
  conflict:'找出多份材料之间的矛盾',
  compare:'对照多份材料推断结果',
  exclude:'交叉核对线索排除不符项',
  verify:'比对多条线索核实说法',
  time:'对照两个时间条件核查行程',
  chain:'沿交接关系逐步追查去向'
}
const conversion={
  sweep:['核对发车等待和到站时限，逐项排除','只核对邮车时刻，不模拟完整时间线'],
  switch:['先看口供中的扣形，再看照片里的纹数，划掉不符的站','只用两条条件选站，不含搜证、审讯或剧情分支'],
  pulse:['按山海线逐站追查交接顺序','只沿三段线路推算，不模拟开放调查']
}
function candidate(appid,h){
  const {pattern,focus,agent,confidence,lang,digest,at,size,action,inputs,result}=h
  const cue=cues[focus]
  const [change,bound]=conversion[pattern]
  return {
    engine:'deduce',pattern,confidence,extractor:'mechanism',origin:'原作介绍',
    cues:[cue],rule:'deduce.'+pattern,label:cue+' → '+change,
    reason:'借用「'+cue+'」，本局改成'+change+'。',
    limit:(confidence==='partial'?'介绍未明确逐项排除。':'')+bound+'。',
    witness:{agent,actionAt:action.at,actionSize:action.size,relation:focus,
      inputs:inputs.map(x=>({...x})),grouped:inputs.length===1,result:{...result}},
    store:{appid,lang,digest,evidence:[{code:'deduce-'+pattern,at,size}]}
  }
}

export function deduceFor(record){
  if(!Number.isSafeInteger(record?.steamId)||record.steamId<=0||typeof record.id!=='string')return []
  const pack=evidence.get(stamp(record))
  if(!pack||pack.appid!==record.steamId)return []
  return pack.hits.map(hit=>candidate(pack.appid,hit))
}
