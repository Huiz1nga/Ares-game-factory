// Version-1 public studio recipes in and out. Call after an explicit answer.
// For display, use facts.json directly. No need to load the catalogue there.
import {readRecipe,compact} from '../../../studio/forge/all.mjs'
import {chooseFeel} from '../../../studio/forge/feel-meter.mjs'

export function chooseStop(request,answer){
  if(!['keep','snap','weight'].includes(answer))return null
  const before=readRecipe(request)
  if(!['traverse','fly'].includes(before.config.engine))return null
  const change=answer==='keep'?null:chooseFeel(before.config,answer)
  if(!change)return {recipe:compact(before),config:before.config,key:before.selections[2].key,changed:false}
  const data=compact(before),picks=[...(data.options.picks||[null,null,null])]
  picks[2]=change.key
  const after=readRecipe({...data,options:{...data.options,picks}})
  if(after.selections[2].mode!=='custom'||after.selections[2].key!==change.key||
    after.selections.slice(0,2).some((v,i)=>v.key!==before.selections[i].key)||
    Object.keys({...before.config,...after.config}).some(k=>JSON.stringify(after.config[k])!==JSON.stringify(change.preview[k])))
    throw Error('切换未能保留其他设置')
  return {recipe:compact(after),config:after.config,key:change.key,changed:true}
}
