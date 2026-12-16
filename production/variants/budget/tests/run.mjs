import {budgetFor,wrapBudget} from '../index.mjs'
import {makeDriver} from './replay.mjs'
export const kinds=['workshop','settle','dispatch'],modes=['pulse','sweep','switch']
export const at=(engine,settings={})=>({engine,pattern:modes[kinds.indexOf(engine)],target:5,world:'ink',difficulty:'normal',feel:'flow',seed:42,...settings})
export const raw={},ordinary={}
for(const engine of kinds){
  raw[engine]=(await import('../../../forge/'+engine+'/index.mjs')).createScene
  ordinary[engine]=(await import('../../../forge/'+engine+'/tests/replay.mjs')).makeDriver
}
export const btns=Array.from({length:32},(_,mask)=>Object.freeze(Object.fromEntries(['left','right','up','down','action'].map((key,i)=>[key,!!(mask&1<<i)]))))
export const mask=k=>+!!k.left+2*!!k.right+4*!!k.up+8*!!k.down+16*!!k.action
export const dt=1/60
export const create=c=>wrapBudget(raw[c.engine])({...c,challenge:'budget'})
export function run(c,style='save',observe){
  const g=create(c),d=style==='original'?ordinary[c.engine](c):makeDriver(c,style)
  const tape=[]
  let s=g.snapshot()
  for(let t=0;t<8400&&s.status==='playing';t++){
    const m=mask(d(s,t))
    g.step(dt,btns[m])
    const b=g.snapshot()
    if(m===tape.at(-1)?.[0])tape.at(-1)[1]++
    else tape.push([m,1])
    if(observe)observe(s,b,m,t)
    s=b
  }
  return {s,tape}
}
