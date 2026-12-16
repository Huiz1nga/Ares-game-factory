// These operations are only available after an explicit author input. Never call
// this code to fill a random draw, repair a missing role, or increase a hit rate.
import {games,tempos,worldName} from './components.mjs'
import {finishes} from './appearance.mjs'
import {personalPaint} from './custom-colors.mjs'
import {manualGame,manualEngines,designChoice} from './designed.mjs'
export const primary=[[...Object.keys(games),...manualEngines],Object.keys(worldName),['snap','flow','weight']]
export const artOptions=['base',...Object.keys(finishes).filter(k=>k!=='spectrum')]
export const paceOptions=['standard',...Object.keys(tempos)]
export function detailKeys(i,family){
  if(i===0&&manualGame(family))return Object.keys(manualGame(family).variants)
  if(!primary[i]?.includes(family))return []
  return i===0?Object.keys(games[family].variants):i===1?artOptions:paceOptions
}
export function authorChoice(i,key){
  if(i===1&&typeof key==='string'&&key.split('.').length===3)return personalPaint(key)
  if(![0,1,2].includes(i)||typeof key!=='string'||!/^~[a-z]+\.[a-z]+$/.test(key))return null
  const [family,option]=key.slice(1).split('.')
  if(manualGame(family))return designChoice(i,key)
  if(!detailKeys(i,family).includes(option))return null
  const name=['玩法','画面','手感'][i]
  const result={mode:'custom',confidence:'manual',origin:'自己设计',cues:[],rule:'author-design',key,
    limit:'这项'+name+'由你另行指定，原选作品仅保留为灵感。'}
  if(i===0)return {...result,engine:family,pattern:option,reason:games[family].variants[option]}
  if(i===1){
    if(option==='base')return {...result,world:family,reason:'以'+worldName[family]+'为场景，保留基础画面。'}
    return {...result,world:family,look:option,reason:worldName[family]+' · '+finishes[option][0],description:finishes[option][1]}
  }
  return {...result,feel:family,...(option==='standard'?{}:{tempo:option}),reason:option==='standard'?'使用常速，不改变局内时间。':tempos[option][1]}
}
