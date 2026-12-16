// An opportunity to suppress, never to upgrade or dispatch. The baseline has only
// the public A keys and coarse scope. The extractor has no access to these inputs.
import {keyOf} from './relations.mjs'
const touches=(a,b)=>a.at<b.at+b.size&&a.at+a.size>b.at
export function compare(hit,keys=[],older=[]){
  const key=keyOf(hit.type),family=key.split('.')[0]
  if(older.some(c=>c.engine+'.'+c.pattern===key))return '上轮已有同项'
  if(older.some(c=>c.store?.digest===hit.digest&&c.store.locale===hit.locale&&
    c.store.evidence?.some(e=>touches(e,hit))))return '上轮已用相同证据'
  if(keys.includes(key))return '原菜单已有同项'
  if(!keys.some(k=>k.startsWith(family+'.')))return '该作品新引擎'
  // A same-engine pattern has to add an actual control or resource.
  // In particular an existing dodge, stealth or air game already covers
  // the generic part, even when we could name another variant of it.
  // All traverse patterns share dash, fuel and the same two-route decision.
  const distinct=['lanes','forecast']
  return distinct.includes(hit.type)?'同引擎新操作':'同类差异未证实'
}
export const publish=change=>change==='该作品新引擎'||change==='同引擎新操作'
