import {stamp} from '../actions/binding.mjs'
import {rules} from './rules.mjs'

export function format(record,digest,hit){
  const {code,field,at,size,agent,actionAt,actionSize}=hit
  const {engine,pattern,cue,change,scope,confidence,limit}=rules[code]
  const item={engine,pattern,confidence,cues:[cue],origin:field==='store'?'原作介绍':'百科动作',
    rule:'mechanism.'+code,reason:'借用「'+cue+'」，本局改成'+change+'。',label:cue+' → '+change,limit:scope+limit,
    witness:{agent,actionAt,actionSize}}
  if(field==='store')item.store={appid:record.steamId,digest,evidence:[{code,at,size}]}
  else item.archive={code,field,at,size}
  return item
}
export function resolve(record,proofs){
  if(!record||typeof record!=='object'||typeof record.id!=='string'||!proofs.has(record.id))return []
  const [key,digest,hits]=proofs.get(record.id)
  if(key!==stamp(record))return []
  return hits.map(([code,field,at,size,agent,actionAt,actionSize])=>
    format(record,digest,{code,field,at,size,agent,actionAt,actionSize}))
}
