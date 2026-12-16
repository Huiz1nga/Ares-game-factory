import {rules} from './routes.mjs'
import {stamp} from './binding.mjs'

export function format(record,proofs){
  if(!record||typeof record!=='object'||typeof record.id!=='string')return []
  const row=proofs.get(record.id)
  if(!row||row[0]!==stamp(record))return []
  const [,digest,hits]=row
  return hits.map(([code,field,at,size])=>{
    const {engine,pattern,cue,confidence,change,limit}=rules[code]
    const label=cue+' → '+change
    const info={engine,pattern,confidence,cues:[cue],origin:field==='store'?'原作介绍':'百科动作',
      rule:'actions.'+code,reason:'借用「'+cue+'」，本局改成'+change+'。',limit,label}
    if(field==='store')info.store={appid:record.steamId,digest,evidence:[{code,at,size}]}
    else info.archive={code,field,at,size}
    return info
  })
}
