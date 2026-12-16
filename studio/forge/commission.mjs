// One path for the browser, the local production tool and optional model advice.
import {plan,roles,label,defaults} from './all.mjs'
import {readWish} from './request.mjs'
import {decisionScope} from './intent.mjs'
import {artFor,responseFor} from '../../fusion/weave/evidence.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'

export function referenceRows(p){
  if(!p)return []
  return p.rows.map((r,i)=>{
    const v=p.selections[i]
    const quality=!v?'missing':v.mode==='custom'?'author':i===0?decisionScope(r,v).kind:
      v.proof?.decision==='pass'?'part':'analogy'
    const proof=!v?'待补选':i===0?decisionScope(r,v).title:v.mode==='custom'?'由你指定':quality==='part'?'有局部依据':'请确认'
    const what=!v?'':i===0?describeMechanism(v)?.verb:i===1?artFor(v):p.config?responseFor(p.config):''
    return {id:r.id,title:r.title,role:roles[i],quality,proof,key:v?.key||null,
      effect:!v?'需补充特征':label(v,i)+(what?' · '+what:'')}
  })
}
export function proposeWish(input,{answers={},base=null,settings={},advice=null}={}){
  const x=readWish(input,answers,base,advice)
  const data=x.match
  if(advice!=null&&!x.advisor)x.advisor={used:false,detail:'还需要你确认原话里的要求。模型不能代你决定。'}
  if(!data)return {x,p:null,rows:[],partial:false}
  const current={...defaults,...(base?.options||{}),...settings}
  const p=plan(data.ids,{seed:current.seed,target:current.target,
    ...(x.editing&&base?.options?.composition?{composition:base.options.composition}:{}),
    ...(data.challenge?{challenge:data.challenge}:{}),difficulty:data.difficulty??current.difficulty,
    ...(data.picks?{picks:data.picks}:{})})
  return {x,p,rows:referenceRows(p),partial:!!(x.limits.length||x.parked.length)}
}
