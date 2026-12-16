import {plan,compact,byId,presets,readRecipe} from './all.mjs'
import {paintKey} from '../../fusion/weave/custom-colors.mjs'
import {returnConfig} from '../highlights/portable/return.mjs'

// The host offers visible local inspirations to start a new copy. All settings
// remain explicit personal choices until the author replaces a role.
export function suggestions(config){
  const {engine,pattern}=returnConfig(config)
  // Suggestions are labels for replacing a role, never a claim of origin.
  const fallback=engine==='roster'?'sport':engine==='relay'?(pattern==='pulse'?'pulse':'quest'):'story'
  return [...(presets[engine]||presets[fallback])]
}
export function proposeCopy(config,current){
  const c=returnConfig(config)
  const reuse=Array.isArray(current)&&current.length===3&&current.every(id=>byId.has(id))&&new Set(current).size===3
  const ids=[...(reuse?current:suggestions(c))]
  const {seed,target,difficulty,challenge,composition}=c
  const options={seed,target,difficulty,picks:['~'+c.engine+'.'+c.pattern,paintKey(c),'~'+c.feel+'.'+(c.tempo||'standard')],
    ...(challenge?{challenge}:{}),...(composition?{composition}:{})}
  const p=plan(ids,options)
  if(p.status!=='ready'||!p.selections.every(s=>s.mode==='custom'))throw Error('不能把这个版本当作参考命中')
  const result=compact(p),next=readRecipe(result)
  if(JSON.stringify(returnConfig(next.config))!==JSON.stringify(c))throw Error('这版的设置没有完整保留')
  return {recipe:result,reuse,titles:ids.map(id=>byId.get(id).title)}
}
