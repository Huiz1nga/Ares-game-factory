import {references} from './sources.mjs'
import {binding} from './binding.mjs'
import {signals} from './signals.mjs'

// This is the only source join. No identity fields enter the policy. If the
// public snapshot, catalog content or current span changed, ignore the join.
export function context(record,candidate){
  const fields=[record.genre,...(Array.isArray(record.play)?record.play:[]),record.summary]
  const marks=signals(fields.filter(s=>typeof s==='string').join('\n'))
  const row=references.get(record.steamId)
  if(!row||binding(record)!==row[0])return marks
  const [,digest,end,refs]=row,store=candidate.store
  if(store&&(store.digest!==digest||store.appid!==record.steamId))return marks
  for(const [code,at,size] of refs){
    if(at<end || ['narrative','manual','training','pilot','walk','jumping','choices','urban','optional'].includes(code)){
      marks[code]=true
    }else if(store?.evidence?.some(x=>Number.isInteger(x.at)&&Number.isInteger(x.size)&&x.size>0&&
      x.at<at+size&&x.at+x.size>at)){
      marks.profile=true
    }
  }
  return marks
}
