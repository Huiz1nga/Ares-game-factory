// Each draft edit belongs to one reference *and* one role. Moving the title to
// art cannot turn a request about its controls into an inferred visual trait.
import {offer,plan} from './all.mjs'
import {standing,quality,pinEdits} from './arrange.mjs'
import {decisionScope} from './intent.mjs'
import {goalsFor} from '../../production/goals/index.mjs'
import {decisions} from './brief.mjs'

export const entryKey=(p,i)=>i+'\u0000'+p.ids[i]
export function choicesFor(p,i){
  const row=p?.rows?.[i],current=p?.selections?.[i]
  if(!row||![0,1,2].includes(i))return []
  const result=[],seen=new Set()
  function add(item,caption){
    if(!item||seen.has(item.key))return
    seen.add(item.key)
    result.push({item,caption})
  }
  add(current)
  for(const v of row.available[i])add(v)
  // Don't turn a manually chosen branch into a claim about the reference.
  const prompt=decisions(p).find(q=>q.i===i)
  for(const c of prompt?.choices||[])if(!c.pinned)add(c.value,c.text)
  if(!current||prompt)return result
  const variants=i===0?['sweep','switch','pulse'].map(w=>current.engine+'.'+w):
    i===1?['ink','alpine','dusk','neon'].map(w=>w+'.base'):
    ['flow','snap','weight'].map(f=>f+'.'+(p.selections[0]?.engine==='pulse'?'standard':current.tempo||'standard'))
  for(const key of variants){
    const match=(a,b)=>i===0?a.engine===b.engine&&a.pattern===b.pattern:
      i===1?a.world===b.world&&a.look===b.look&&String(a.grade)===String(b.grade):
      a.feel===b.feel&&(a.tempo||'standard')===(b.tempo||'standard')
    const v=offer(row,i,'~'+key)
    if(v&&!result.some(r=>match(r.item,v)))add(v)
  }
  return result
}
export function revise(source,edits){
  const p=source.plan
  const keys=p.rows.map((row,i)=>edits.get(entryKey(p,i)))
  const pending=[]
  for(const key of edits.keys()){
    const i=Number(key[0])
    if([0,1,2].includes(i)&&key!==entryKey(p,i)&&!pending.includes(i))pending.push(i)
  }
  if(pending.length)source={...source,pending,lost:[...new Set([...source.lost,...pending])]}
  if(!keys.some(Boolean))return source
  const opts={...p.options,picks:[...(p.options.picks||[null,null,null])]}
  const custom=[],lost=new Set(source.lost)
  for(let i=0;i<3;i++){
    const key=keys[i]
    if(!key||key===p.selections[i]?.key)continue
    const v=offer(p.rows[i],i,key)
    if(!v)throw Error('这项选择已不可用，请重新选择。')
    opts.picks[i]=p.rows[i].available[i][0]?.key===key?null:key
    custom.push(i)
    if(i===0&&opts.challenge&&!goalsFor({...v,target:opts.target})){
      delete opts.challenge
      lost.add(i)
    }
  }
  if(!custom.length)return source
  if(!opts.picks.some(Boolean))delete opts.picks
  const next=plan(p.ids,opts)
  if(p.options.composition&&next.options.composition!==p.options.composition)lost.add(1)
  const match=next.selections[0]?decisionScope(next.rows[0],next.selections[0]).kind:'none'
  return {...source,...quality(next.selections.map(standing),source.order,match),
    plan:next,edited:custom,lost:[...lost]}
}

// Surface one alternative in the same set. Preserve the first suggestion,
// answers, locks and source proof. A new action always requires a second click.
export function sideRoute(versions,index,edits=new Map()){
  const selected=versions[index]
  const eligible=s=>s==='core'||s==='part'
  if(!selected||edits.size||selected.plan.options.challenge||
     pinEdits(selected.plan).some(Boolean)||
     selected.grounded===3&&eligible(selected.match))return null
  for(const i of [index,...versions.map((_,j)=>j).filter(j=>j!==index)]){
    const option=versions[i]
    if(option.grounded!==3||option.lost.length||option.plan.options.challenge||
      pinEdits(option.plan).some(Boolean))continue
    const p=option.plan,row=p.rows[0]
    const before=selected.plan.config
    const action=row.available[0].find(v=>standing(v)==='grounded'&&eligible(decisionScope(row,v).kind)&&
      (!before||before.engine!==v.engine||before.pattern!==v.pattern))
    if(!action)continue
    const changed=action.key!==p.selections[0].key
    // Switching a label for an identical operation is not an improvement.
    if(i===index&&!changed)continue
    return {index:i,key:action.key,action,order:option.order,changed}
  }
  return null
}
