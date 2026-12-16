// Editorial shortcuts. Derive each edit from the current, resolved clip rather
// than matching an engine to a different set of catalogue references.
import {plan,compact,readRecipe,labels,offer} from '../forge/all.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'
import {goalsFor} from '../../production/goals/index.mjs'
import {changed} from './share/index.mjs'
import {choices} from './season10-guide/catalog.mjs'
const originals=new Map(choices.map(c=>[c.id,c]))
const rotate=(values,current)=>{
  const i=values.indexOf(current)
  return [...values.slice(i+1),...values.slice(0,Math.max(0,i))]
}
export function editsFor(item){
  const {id,recipe}=item
  const pinned=originals.get(id)
  if(pinned)return pinned.variants
  const base=readRecipe(recipe),c=base.config,result=[]
  const add=(role,design,label,kind)=>{
    const pick='~'+design
    const option=offer(base.rows[role],role,pick)
    if(!option||option.mode!=='custom')return false
    if(role===0&&c.challenge&&!goalsFor({...option,target:c.target}))return false
    const picks=[...(base.options.picks||[null,null,null])]
    picks[role]=pick
    const next=plan(base.ids,{...base.options,picks})
    if(!next.config)return false
    const data=compact(next),delta=changed(recipe,data)
    if(delta.length!==1||delta[0]!==label)return false
    const cfg=next.config
    const diff=Object.keys({...c,...cfg}).filter(k=>JSON.stringify(c[k])!==JSON.stringify(cfg[k]))
    if(diff.length!==1||diff[0]!==kind)return false
    const rule=describeMechanism(cfg)
    if(!rule)return false
    const action=role===0?rule.verb:role===1?'换到'+labels[cfg.world]+'再试一次':'把操控从'+labels[c.feel]+'改为'+labels[cfg.feel]
    const tip=role===0?rule.choice:'只改'+label+'。保留「'+rule.verb+'」和原目标。'
    result.push({key:id+'-'+(result.length?'b':'a'),action,label:'改'+label,tip,kind,recipe:data})
    return true
  }
  const action=()=>rotate(['sweep','switch','pulse'],c.pattern)
    .some(k=>add(0,c.engine+'.'+k,'玩法','pattern'))
  const world=()=>rotate(['neon','ink','alpine','dusk'],c.world)
    .some(k=>add(1,k+'.base','画面','world'))
  const feel=()=>rotate(['weight','flow','snap'],c.feel)
    .some(k=>add(2,k+'.'+(c.tempo||'standard'),'手感','feel'))
  const alt=Number(id.split('-')[1])%2?[world,feel]:[feel,world]
  for(const select of [action,...alt]){
    if(result.length===2)break
    select()
  }
  if(result.length<2){
    const difficulty=c.difficulty==='easy'?'normal':'easy'
    const data=compact(plan(base.ids,{...base.options,difficulty}))
    const delta=changed(recipe,data)
    if(delta.length===1&&delta[0]==='难度')result.push({key:id+'-'+(result.length?'b':'a'),
      action:difficulty==='easy'?'先在轻松难度练一局':'试试标准难度',label:'改难度',kind:'difficulty',
      tip:'只改难度，保留这局的三款参考与目标。',recipe:data})
  }
  return result
}
