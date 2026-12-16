import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as settle} from '../../../production/forge/settle/index.mjs'
import {createScene as dispatch} from '../../../production/forge/dispatch/index.mjs'
import {createScene as story} from '../../../production/forge/story/index.mjs'
import {createScene as quest} from '../../../production/forge/quest/index.mjs'
import {wrapBudget} from '../../../production/variants/budget/index.mjs'
import {withConsequence} from '../../../production/variants/consequence/index.mjs'
import {challengeFor} from './driver.mjs'

export const scenes={workshop,settle,dispatch,story,quest}
export const entries=Object.freeze(['workshop.pulse','settle.sweep','dispatch.switch','story.sweep','quest.sweep'])
export function configFor(pair,params={}){
  const [engine,pattern]=pair.split('.')
  const c={engine,pattern,world:'ink',difficulty:'normal',target:5,feel:'flow',seed:1,...params}
  const challenge=challengeFor(c)
  if(!challenge)throw RangeError('不支持此分支')
  return {...c,challenge}
}
// 本地对照桥。只给连选券工厂传开关，不能直接把它挂在所有场景上。
export function createScene(c){
  const {challenge,...base}=c,raw=scenes[c.engine],kind=challengeFor(c)
  if(!kind||challenge&&challenge!==kind)throw RangeError('挑战与分支不匹配')
  return kind==='budget'?wrapBudget(raw)(c):withConsequence(raw,challenge===kind)(base)
}
