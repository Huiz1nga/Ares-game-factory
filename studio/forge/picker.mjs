// A catalogue result is a role + implementation, not just a title. The chosen
// implementation must survive the next step, changing another slot and export.
import {profiles,search,label,labels,describe} from './all.mjs'
import {responseFor} from '../../fusion/weave/evidence.mjs'
import {decisionScope} from './intent.mjs'
const fields=['engine','world','feel']
const normalize=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[\s《》：·:,，。.!！\-]/g,'')
import {titleTerms,titleKey} from '../../library/title-aliases/index.mjs'
const named=new WeakMap(profiles.map(p=>[p,titleTerms(p)]))
function relevance(row,text){
  if(!text)return 0
  const terms=named.get(row)||titleTerms(row)
  if(terms.includes(text))return 0
  if(terms.some(x=>x.startsWith(text)))return 1
  if(terms.some(x=>x.includes(text)))return 2
  return 3
}
// An author can pick a better-supported second action without changing the
// automatic first choice, its proof, or another slot. Each card carries the
// actual key used to render it, including after a search or a step backwards.
export function playScope(row,v){
  if(!v||v.mode==='custom'||v.proof?.decision!=='pass')return ''
  const {kind}=decisionScope(row,v)
  return kind==='core'||kind==='part'?kind:''
}
export function fitsChoice(row,v,i,f){
  if(!v)return false
  if(!f||f==='featured')return true
  if(f==='mainPlay'||f==='partPlay'){
    if(i!==0)return false
    const kind=playScope(row,v)
    return kind==='core'||f==='partPlay'&&kind==='part'
  }
  return f==='grounded'?v.proof?.decision==='pass':v[fields[i]]===f
}
export function pickFeature(row,slot,filter=''){
  return row.available[slot].find(v=>fitsChoice(row,v,slot,filter))||null
}
export function selectionName(value,slot,context){
  const name=label(value,slot)
  if(slot===2&&value&&context?.engine==='pulse')return labels[value.feel]+' · 固定拍速'
  if(slot!==1||!value?.world||!value.look)return name
  return labels[value.world]+' · '+name
}

// Index only visible dimensions, technique/tempo names and the concrete action.
// A text hit in a cue or a genre is still a text hit, never new evidence.
const vocabulary=fields.map(()=>new Set())
const namesOf=new WeakMap()
function terms(v,i){
  if(namesOf.has(v))return namesOf.get(v)
  const name=label(v,i),base=labels[v[fields[i]]]
  const words=[base,name,selectionName(v,i),...name.split('·')]
  if(i===0)words.push(describe(v,i))
  if(i===1&&v.look)words.push(label({world:v.world,look:v.look},i))
  const result=[...new Set(words.filter(Boolean).map(normalize).filter(Boolean))]
  namesOf.set(v,result)
  return result
}
for(const r of profiles)r.available.forEach((xs,i)=>{
  for(const v of xs)for(const word of terms(v,i))vocabulary[i].add(word)
})
export function filterChoices(slot,filter,query,{exclude=[],pool=profiles}={}){
  const text=normalize(query),name=titleKey(query),matches=[]
  const exact=vocabulary[slot].has(text)
  const fragment=!exact&&slot===1&&text.length>=2&&[...vocabulary[slot]].some(k=>k.includes(text))
  const cross=exact||fragment?-1:vocabulary.findIndex((words,i)=>i!==slot&&words.has(text))
  let other=0,taken=0,hiddenName=0
  for(const row of pool){
    const rank=relevance(row,name||text)
    const offers=row.available[slot]
    let value,matched=false
    if(text&&rank!==0){
      const hit=v=>terms(v,slot).some(k=>exact?k===text:text.length>=2&&k.includes(text))
      const local=cross<0?offers.filter(hit):[]
      if(!local.length&&!exact&&!fragment&&cross<0){
        for(const v of offers)if(v.cues?.some(c=>normalize(c)===text))local.push(v)
      }
      if(local.length){
        value=local.find(v=>fitsChoice(row,v,slot,filter))
        matched=true
      }else if(exact)continue
      else if(cross>=0){
        if(!row.available[cross].some(v=>terms(v,cross).includes(text))&&rank===3)continue
      }else if(rank===3&&(fragment||!search(query,row)))continue
    }
    if(exclude.includes(row.id)){taken++;continue}
    if(!matched)value=pickFeature(row,slot,filter)
    if(!value&&filter){other++;if(name&&rank===0)hiddenName++;continue}
    matches.push({row,value,matched,rank,level:!value?2:value.proof?.decision==='pass'?0:1})
  }
  // A title match can still have no offer. Keep it visible in 全部, without inventing one.
  if(filter!=='featured')matches.sort((a,b)=>a.rank-b.rank||Number(b.matched)-Number(a.matched)||a.level-b.level)
  // In these opt-in lists, show one title per interaction family before
  // repeating a family. Keep title/feature search, defaults and draws intact.
  if(!text&&slot===0&&(filter==='mainPlay'||filter==='partPlay')){
    const buckets=new Map()
    for(const match of matches){
      const group=match.value.engine
      if(!buckets.has(group))buckets.set(group,[])
      buckets.get(group).push(match)
    }
    matches.length=0
    for(let i=0;buckets.size;i++)for(const [k,b] of buckets){
      matches.push(b[i])
      if(i===b.length-1)buckets.delete(k)
    }
  }
  const hasTitle=!!text&&matches.some(x=>x.rank===0)
  return {matches,other,taken,hiddenName,cross:hasTitle?-1:cross,exact}
}
export function pickerCopy(value,slot,context){
  if(!value)return {tag:'需补选',description:describe(null,slot)}
  const weak=value.proof?.decision==='confirm'
  const tag=selectionName(value,slot,context)+(value.mode==='custom'?' · 自定':weak?' · 联想':'')
  let description=describe(value,slot)||value.reason||value.cues?.join('、')||''
  if(slot===2&&context?.engine==='pulse'){
    description=responseFor({...context,feel:value.feel,tempo:value.tempo})+(value.tempo?'，节奏档不生效':'')
  }
  if(slot===0&&value.engine==='drive'&&value.mode==='rule'&&
      !value.cues?.some(c=>/驾驶|车辆|赛车|车道|过弯|漂移/.test(c)))
    description='仅借'+(value.cues?.[0]||'方向变化')+'，改编为'+description
  return {tag,description}
}

// Unassigned search does not require an implementation for a particular role.
// Name hits always outrank matches in the catalogue description.
export function unassigned(query,{exclude=[]}={}){
  const text=titleKey(query)||normalize(query),rows=[]
  for(const p of profiles){
    if(exclude.includes(p.id))continue
    const rank=relevance(p,text)
    if(rank<3||search(query,p))rows.push({p,rank})
  }
  rows.sort((a,b)=>a.rank-b.rank)
  return rows.map(item=>item.p)
}
