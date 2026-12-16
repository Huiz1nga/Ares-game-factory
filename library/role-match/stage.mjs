import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {evidence} from './proofs.mjs'
import {extract} from './extract.mjs'
import {dispatchInfo,evaluate,fromSelection} from './scope.mjs'

const byId=new Map(records.map(x=>[x.id,x]))
function raw(row){
 if(!row||typeof row!=='object')return
 if(Array.isArray(row.play)||typeof row.summary==='string')return row
 const r=byId.get(row.id)
 if(r&&r.genre===row.genre&&Array.isArray(row.tags)&&JSON.stringify(row.tags)===JSON.stringify(r.play||[]))return r
 if(!r&&(Array.isArray(row.tags)||typeof row.genre==='string'))return {genre:row.genre,play:row.tags||[]}
}
const facts=r=>evidence.get(stamp(r))||extract(r)
export function dispatchFor(record){
 const r=raw(record)
 if(!r)return []
 const pack=facts(r)
 return pack[2].map(([pattern,field,at,size,actionAt,actionSize,strong,,,,agent])=>{
   const [cue,change,limit]=dispatchInfo[pattern]
   const code='dispatch-'+pattern
   const item={engine:'dispatch',pattern,confidence:strong?'strong':'partial',extractor:'mechanism',
    cues:[cue],origin:field==='summary'?'百科动作':'原作介绍',rule:'dispatch.'+pattern,
    reason:'借用「'+cue+'」，本局改成'+change+'。',label:cue+' → '+change,
    limit:limit+'。只做单人调度，不含完整生产或小队系统。',witness:{agent,actionAt,actionSize}}
   if(field==='summary')item.archive={code,field,at,size}
   else item.store={appid:r.steamId,lang:field,digest:pack[field==='english'?3:4],evidence:[{code,at,size}]}
   return item
 })
}
export function scopeFor(row,choice){
 const r=raw(row)
 return evaluate(r,fromSelection(row,choice),r?facts(r):[])
}
export {raw,facts}
