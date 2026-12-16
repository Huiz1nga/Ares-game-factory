import {readFileSync} from 'node:fs'
import {compile} from '../../../production/deck/compiler.mjs'
const saved=path=>JSON.parse(readFileSync(new URL('../../../docs/pm/'+path+'.json',import.meta.url),'utf8')).prototype
export const flight=[1,2].map(n=>saved('evidence/phase4c/flight-v'+n))
export const neon=[1,2].map(n=>saved('tools/random-06-v'+n))
export const deck=compile({text:'我想组牌跑商，送五单，紧凑，霓虹，允许重选。',picks:[]})
export const garden={engine:'garden',params:{palette:'mint',target:5,pace:'brisk',forgiving:false}}
export const grid={engine:'grid',params:{palette:'dusk',target:7,pace:'calm',forgiving:true}}
export const scenes=[flight[0],flight[1],neon[1],garden,grid,deck]
