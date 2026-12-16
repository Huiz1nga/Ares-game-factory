// An answer always belongs to one displayed role. Never mutates a row, the list of
// references or an existing version. A multi-answer form commits one undo step.
import {roles,question,offer,plan,label,describe} from './all.mjs'
import {goalsFor} from '../../production/goals/index.mjs'
import {artFor,responseFor} from '../../fusion/weave/evidence.mjs'
import {explainQuestion} from '../../fusion/clarity/index.mjs'
import {invitations} from './decision-lab/routes.mjs'
const keys=[['engine','pattern'],['world','look','grade'],['feel','tempo']]
const equivalent=(a,b,i)=>keys[i].every(k=>JSON.stringify(a[k])===JSON.stringify(b[k]))
function authored(row,v,i){
  if(!v||v.proof?.decision!=='confirm')return null
  const key='~'+[v.engine+'.'+v.pattern,v.world+'.'+(v.look||'base'),v.feel+'.'+(v.tempo||'standard')][i]
  const pick=offer(row,i,key)
  if(!pick||!equivalent(pick,v,i))return null
  return {key,text:label(v,i),detail:i===1?artFor(v):describe(v,i),pinned:true,value:pick}
}
export function decisions(p){
  if(!p?.selections||!p.rows?.every(Boolean)||new Set(p.ids).size!==3)return []
  return p.selections.flatMap((v,i)=>{
    if(v&&v.proof?.decision!=='confirm')return []
    const row=p.rows[i],prompt=question(row,i,v)
    if(!prompt)return []
    const applied=authored(row,v,i)
    const choices=prompt.choices.map(({value,text,detail})=>{
      const key=(prompt.design?'~':'?')+value
      return {key,text,detail,value:offer(row,i,key)}
    }).filter(x=>x.value&&(!applied||!equivalent(applied.value,x.value,i)))
    // Offer a grounded question, never an automatic answer. Existing answers stay valid.
    // A user-selected action outranks all suggestions from the title's other tags.
    const extra=i===0&&!p.options.picks?.[0]&&!p.options.challenge&&!p.options.composition?invitations(row):[]
    for(const {code,text,detail} of [...extra].reverse()){
      const key='~'+code,value=offer(row,0,key)
      if(!value||applied&&equivalent(applied.value,value,0))continue
      const prior=choices.findIndex(x=>equivalent(x.value,value,0))
      // Keep a valid historical answer token when highlighting that same action.
      const pick=prior>=0?choices.splice(prior,1)[0]:{key,value}
      choices.unshift({...pick,text,detail,suggested:true})
    }
    if(applied)choices.unshift(applied)
    if(!choices.length)return []
    const scope=explainQuestion(row,i,prompt,v)
    return [{i,role:roles[i],title:row.title,missing:!v,question:extra[0]?.question||prompt.question,scope,choices}]
  })
}
export function applyDecisions(p,answers){
  if(!Array.isArray(answers)||answers.length!==3)throw Error('选项应与三个角色一一对应。')
  const pending=decisions(p),picks=[...(p.options.picks||[null,null,null])]
  if(!pending.length)throw Error('这一版没有待选项。')
  for(let i=0;i<3;i++){
    const q=pending.find(x=>x.i===i)
    if(!q){
      if(answers[i]!==null)throw Error('保留之前已选好的参考。')
      continue
    }
    const value=q.choices.find(x=>x.key===answers[i])
    if(!value)throw Error('请选好'+roles[i]+'。')
    picks[i]=value.key
  }
  const options={...p.options,picks}
  if(options.challenge&&!goalsFor({...offer(p.rows[0],0,picks[0]),target:options.target}))delete options.challenge
  const next=plan(p.ids,options)
  if(next.status!=='ready'||pending.some(({i})=>next.selections[i]?.mode!=='custom')||next.tentative.length)
    throw Error('参考有变化，请重新选择。')
  return next
}
export function lineFor(control,play,slot){
  if(slot!==2||!play)return control.detail
  return responseFor({engine:play.engine,pattern:play.pattern,feel:control.value.feel,tempo:control.value.tempo})
}
