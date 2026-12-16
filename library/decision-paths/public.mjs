// Optional adapter for the public catalogue. Keep this consumer out of the
// catalogue construction path. index.mjs has no studio or catalogue import.
import {records} from '../live-catalog.mjs'
import {scopeFor} from '../role-match/index.mjs'
import {byId,describe} from '../../studio/forge/all.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {decisionPath} from './index.mjs'
const sources=new Map(records.map(r=>[r.id,r]))
export function publicPath(row,context={}){
 const record=row&&byId.get(row.id)===row?sources.get(row.id):null
 const result=decisionPath(row,{...context,record,decisionScope,scopeFor})
 const keys=result.question?.keys||(result.suggestion?[result.before,result.after]:[])
 const choices=keys.map(key=>{
   const value=row.available[0].find(v=>v.key===key)
   return {key,action:describe(value,0),kind:'analogy',proof:value.proof.decision,limit:value.limit}
 })
 const clarify=result.clarify
   ? {...result.clarify,action:describe(row.available[0].find(v=>v.key===result.before),0)}
   : null
 return {...result,choices,clarify}
}
export const recommend=(row,context)=>publicPath(row,context).suggestion

