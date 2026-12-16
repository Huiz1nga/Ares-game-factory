// Offline review frame. No fixed prompts, prior labels or access to the runtime.
import {corpus,digest} from './corpus.mjs'
export const seed='visual-parts/G/frozen-v1'
export function sample() {
  const pool=[...corpus({initial:true})].map(x=>({...x,key:digest(seed+'|'+x.r.steamId)}))
    .sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0)
  const spec=[
    ['E',x=>x.choice?.field==='store',Infinity],
    ['Z',x=>x.choice?.field==='summary',Infinity],
    ['A',x=>x.choice?.field==='art',Infinity],
    ['C',x=>x.status==='conflict',12],
    ['M',x=>x.status==='mixed',12],
    ['I',x=>x.status==='absent'&&x.ignored.length,16],
    ['N',x=>x.status==='absent'&&!x.ignored.length,12],
    ['U',x=>x.status==='source',1]
  ]
  return spec.flatMap(([prefix,predicate,n])=>pool.filter(predicate).slice(0,n)
    .map((x,i)=>({...x,ticket:prefix+String(i+1).padStart(2,'0')})))
}
