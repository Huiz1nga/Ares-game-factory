import {createHash} from 'node:crypto'
import {registry} from './register.mjs'
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const canon=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
  Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
export const engines=Object.keys(registry).sort()
export const poolPath='library/live-catalog.mjs',components='fusion/weave/components.mjs'
export const entries=['studio/forge/all.mjs','studio/forge/arrange.mjs','studio/forge/intent.mjs',
  'studio/forge/runtime.mjs','studio/forge/finish.mjs','production/goals/index.mjs',
  ...engines.map(k=>'production/forge/'+k+'/index.mjs')]
export function publicPath(s){
  return typeof s==='string'&&/^(?:studio\/forge|production|library|fusion)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.mjs$/.test(s)&&
    !/(?:^|\/)(?:checks?|tests?|eval|audit|benchmark|temp|tmp|archive|private|scratch|vault|candidate|holdout|reserved)(?:[./_-]|$)/i.test(s)
}
