import {games} from '../../../fusion/weave/components.mjs'
export {games}
export const engines='drive jump fly traverse survive circuit story workshop tactics deck collect duel pulse stealth quest idle sport merge settle logic dispatch construct expedition deduce aim'.split(' ')
export const tiers=['snap','flow','weight'],routes=['sweep','switch','pulse']
export const modes=['easy','normal','hard'],worlds=['alpine','dusk','neon','ink']
export const corePath=e=>new URL('../../../production/forge/'+e+'/index.mjs',import.meta.url)
const factories=new Map()
for(const engine of engines)factories.set(engine,(await import(corePath(engine))).createScene)
export const create=c=>factories.get(c.engine)(c)
export const cfg=(engine,feel='flow',extra={})=>({engine,feel,world:'alpine',pattern:'sweep',difficulty:'normal',seed:4673,target:5,...extra})

