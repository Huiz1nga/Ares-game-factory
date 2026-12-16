// Preview copy only. Inputs are the current allocation and the result of revise().
// No slot is reassigned here. Do not use route.changed to infer a new action.
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'

export function previewDelta(current, next) {
  if (!current || !next) return null
  const {plan:a,order:left}=current, {plan:b,order:right}=next
  if (!a.config || !b.config || a.ids.some(id=>!b.ids.includes(id))) return null
  const label=i=>'ABC'[i], roles=['玩法','画面','手感']
  const x=a.config,y=b.config
  if (['seed','target','difficulty','challenge'].some(k=>x[k]!==y[k])) return null
  const action=x.engine!==y.engine || x.pattern!==y.pattern
  const paint=x.world!==y.world || (x.look||'base')!==(y.look||'base') ||
    JSON.stringify(x.grade||[])!==JSON.stringify(y.grade||[])
  const pace=c=>c.engine==='pulse'||!c.tempo||c.tempo==='steady'?'standard':c.tempo
  const touch=x.feel!==y.feel || pace(x)!==pace(y)
  const owners=roles.flatMap((name,i)=>left[i]===right[i]?[]:[name+' '+label(left[i])+'→'+label(right[i])])
  const old=describeMechanism(x), proposed=describeMechanism(y)
  const subject=i=>label(i)+'《'+b.rows[0].title+'》'
  const differences=[paint&&'画面',touch&&'手感'].filter(Boolean)
  const keep=left[0]===right[0]
  const kind=action?(keep?'alternate':'swap'):differences.length?'otherRoles':'references'
  const title=action?(keep?'同一款，换动作':'改借'+subject(right[0])+'的动作'):
    differences.length?'动作不变，换'+differences.join('和'):'只换参考分工'
  const line=action?old.verb+' → '+proposed.verb:old.verb+'（不变）'
  const tempoNote=y.engine==='pulse'&&pace(x)!=='standard'?'。乐曲固定拍速，暂停原节奏设置':
    x.engine==='pulse'&&pace(y)!=='standard'?'。离开乐曲后应用节奏设置':''
  const trade=action?(differences.length?'同时改变'+differences.join('和'):'保留画面与响应设置')+tempoNote:''
  return {kind,title,line,roles:owners.join('，')||'三款分工不变',trade,
    decision:action?proposed.choice+' '+proposed.cost+'。':'',limit:action?proposed.limit:'',
    // Equal operation belongs with the assignment controls, never in "another action".
    actionShortcut:action}
}

