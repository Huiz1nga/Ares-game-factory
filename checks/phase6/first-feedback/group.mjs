import {games} from '../../../fusion/weave/components.mjs'
export const settings={world:'dusk',feel:'flow',difficulty:'normal',seed:1329,target:5}
export const frames=720
export const entries=Object.entries(games).flatMap(([engine,o])=>['sweep','switch','pulse'].map(pattern=>({
  id:engine+'.'+pattern,label:o.label,action:o.variants[pattern],c:{engine,pattern,...settings}
})))
if(entries.length!==75)throw Error('公开玩法数发生变化，本批统计保留原范围')
export const path=engine=>new URL('../../../production/forge/'+engine+'/index.mjs',import.meta.url)
export const engines=new Map()
for(const {c} of entries)if(!engines.has(c.engine))engines.set(c.engine,(await import(path(c.engine))).createScene)
export function make(c){return engines.get(c.engine)(c)}
export function bits(mask=''){
  return {left:mask.includes('l'),right:mask.includes('r'),up:mask.includes('u'),down:mask.includes('d'),action:mask.includes('a')}
}
