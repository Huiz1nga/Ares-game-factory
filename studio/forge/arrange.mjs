// Rank exactly six allocations of the SAME three titles. We never draw another
// title or silently confirm a question. Original order is first among true ties.
import {byId,plan,changeRoles,defaults} from './all.mjs'
import {decisionScope} from './intent.mjs'
export const scopeRank=kind=>({custom:0,core:0,part:1,dossier:1,analogy:2,none:3})[kind]??3
export const permutations=Object.freeze([[0,1,2],[0,2,1],[1,0,2],[2,1,0],[1,2,0],[2,0,1]].map(p=>Object.freeze(p)))
export function standing(value){
  if(!value)return 'gap'
  if(value.mode==='custom')return 'mine'
  return value.proof?.decision==='pass'?'grounded':'idea'
}
export function quality(levels,order,match='none'){
  const count=key=>levels.reduce((n,l)=>n+(l===key),0)
  const gaps=count('gap'),ideas=count('idea'),mine=count('mine')
  const changes=order.filter((n,i)=>n!==i).length
  // A renderable combination always beats a blocked one. Never trade an
  // existing preview for an extra clue. Protect deliberate edits separately.
  const key=[Number(gaps>0),gaps+ideas,gaps,scopeRank(match),changes,Number(order[0]!==0),Number(order[1]!==1),...order]
  return {gaps,ideas,mine,changes,levels,key,match,direct:!gaps,grounded:count('grounded')}
}
export function compareQuality(a,b){
  for(let i=0;i<a.key.length;i++)if(a.key[i]!==b.key[i])return a.key[i]-b.key[i]
  return 0
}
export function pinEdits(p){
  if(!p)return [false,false,false]
  return p.selections.map((v,i)=>Boolean(i===0&&p.options.challenge||v&&
    (v.mode==='custom'||v.key!==p.rows[i].available[i][0]?.key)))
}
export function arrangements(ids,{base=null,pinned=[false,false,false],playSource=null}={}){
  const valid=a=>Array.isArray(a)&&a.length===3&&new Set(a).size===3&&a.every(id=>byId.has(id))
  if(!valid(ids)||!Array.isArray(pinned)||pinned.length!==3||![0,1,2].every(i=>typeof pinned[i]==='boolean'))return []
  if(base&&!valid(base.ids))return []
  // A locked draft must still refer to its actual owner. A fresh assignment
  // can explicitly nominate any source after the author releases that lock.
  if(base&&pinned[0]&&playSource===null&&ids[0]!==base.ids[0])return []
  // A creator may care about B or C before the other roles are decided.
  // Bind by identity, not rank or title position. A conflict has no fallback.
  if(playSource!==null&&!ids.includes(playSource))return []
  return permutations.filter(order=>(playSource===null||ids[order[0]]===playSource)&&
    order.every((k,i)=>k===i||!pinned[i])).map(order=>{
    const sequence=order.map(n=>ids[n])
    const opts=base?changeRoles(sequence,base.ids,base.options):{...defaults}
    const lost=[]
    if(base){
      for(const [i,pin] of pinEdits(base).entries())if(pin&&base.ids[i]!==sequence[i])lost.push(i)
      if(sequence[0]!==base.ids[0])delete opts.challenge
    }
    const p=plan(sequence,opts)
    if(base?.options.composition&&p.options.composition!==base.options.composition&&!lost.includes(1))lost.push(1)
    const match=p.selections[0]?decisionScope(p.rows[0],p.selections[0]).kind:'none'
    const state=quality(p.selections.map(standing),order,match)
    if(state.direct!==(p.status==='ready'))throw Error('分工状态与当前试作不一致。')
    return {...state,order,plan:p,lost,
      ...(pinned[0]||playSource!==null?{keepOwner:true}:{}),
      ...(pinned[0]&&base&&playSource===null&&pinEdits(base)[0]?{keepAction:true}:{})}
  }).sort(compareQuality)
}
