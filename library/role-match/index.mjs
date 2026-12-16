import {raw,facts,scopeFor as base,dispatchFor} from './stage.mjs'
import {flags} from './flags.mjs'
import {roles,specFor} from './roles.mjs'
import {check} from './strict.mjs'
import {fromSelection} from './scope.mjs'
import {stamp} from '../actions/binding.mjs'

export {dispatchFor}
export function scopeFor(row,choice){
 const selected=fromSelection(row,choice)
 const initial=base(row,selected)
 if(!['core','part'].includes(initial.kind)||selected.engine==='dispatch')return initial
 const r=raw(row),rule=specFor(selected.engine,selected.pattern),i=roles.indexOf(rule)
 const h=facts(r)[1].find(x=>x[0]===i)
 if(!h)return initial
 const [,field,at,size,a]=h
 const code=field==='summary'?check(rule,r.summary.slice(at,at+size),a-at,field,r):
   flags.get(stamp(r))?.find(t=>t[0]===i)?.[1]
 if(!code)return initial
 if(code==='reverse'||code==='metaphor')return {kind:'analogy',
   why:code==='reverse'?'动作的执行者或方向不同，需确认':'同一词语指向不同操作，需确认',loss:initial.loss}
 if(initial.kind==='core')return {kind:'part',
   why:code==='other'?'只借其中一步，还有不同的主要决策':'仅有相关操作，决策后果尚未核清',loss:initial.loss}
 return initial
}
