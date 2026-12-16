// Advisor output contains reference ids only. Never treat generated claims, prose,
// field names or a different role assignment as instructions to the workbench.
import {plan,byId} from './all.mjs'
import {decisionScope} from './intent.mjs'
import {scopeRank} from './arrange.mjs'

export function checkAdvice(current,advice,{explicit,editing,blocked,forbids,offTheme,spec}){
  const fallback=why=>({draft:current,notice:{used:false,detail:why+' 已保留本地建议，请按原话核对。'}})
  if(editing)return fallback('修改旧版时沿用原有的参考分工。')
  const ids=advice?.ids
  if(!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3||!ids.every(id=>typeof id==='string'&&byId.has(id)))
    return fallback('模型没有给出三款有效的参考。')
  if(current.status!=='ready')return fallback('还有特征需要你亲自选择。')
  const picks=current.options.picks||[]
  for(let i=0;i<3;i++){
    const before=current.ids[i],after=ids[i]
    if(before===after)continue
    if(explicit.has(before)||picks[i]||current.selections[i]?.mode==='custom')
      return fallback('模型建议会改动你已经点名的作品或动作。')
    if(blocked(after,i)||offTheme(byId.get(after)))
      return fallback('模型建议涉及排除项。')
  }
  const next=plan(ids,current.options)
  if(next.status!=='ready')return fallback('模型建议缺少能试玩的特征。')
  if(next.selections.some(forbids))return fallback('模型建议涉及排除项。')
  // A new source may strengthen a claim. Changing the game requires an
  // explicit author action, never a successful call to the model.
  const a=current.config,b=next.config
  if(a.engine!==b.engine||a.pattern!==b.pattern)
    return fallback('模型建议改变了需要亲手做的动作。')
  if((spec?.world&&a.world!==b.world)||(spec?.feel&&a.feel!==b.feel))
    return fallback('模型建议改变了场景或操作手感。')
  if(current.selections.some((before,i)=>before.proof?.decision==='pass'&&next.selections[i].proof?.decision!=='pass')||
     scopeRank(decisionScope(current.rows[0],current.selections[0]).kind)<scopeRank(decisionScope(next.rows[0],next.selections[0]).kind))
    return fallback('模型建议缺少相同程度的参考依据。')
  const same=ids.every((id,i)=>id===current.ids[i])
  return {draft:next,notice:{used:true,detail:same?'模型与本地给出了相同的三款参考。请确认实际动作是否合意。':'模型建议保留了同一动作和你明确指定的条件。请核对新参考的具体表现。'}}
}
