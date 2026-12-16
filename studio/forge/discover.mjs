import {profiles} from './recipe.mjs'
// Equal exposure for behavior groups, then for references within that group.
// A group is fixed before a title is picked. No generation result is discarded or redrawn.
const group=(rows,key)=>{
  const groups=new Map()
  for(const row of rows){
    const k=key(row)
    if(!groups.has(k))groups.set(k,[])
    groups.get(k).push(row)
  }
  return [...groups.values()]
}
export function makeDraw(profiles){
const playable=group(profiles.filter(p=>p.engine),p=>p.engine+'/'+p.pattern)
const settings=group(profiles.filter(p=>p.world),p=>p.world)
const responses=group(profiles.filter(p=>p.feel),p=>p.feel)
return function draw(rng=Math.random){
  const choose=items=>items[Math.floor(rng()*items.length)]
  const a=choose(choose(playable))
  const b=choose(choose(settings.filter(g=>g.some(r=>r.id!==a.id))).filter(row=>row.id!==a.id))
  const c=choose(choose(responses.filter(g=>g.some(r=>r.id!==a.id&&r.id!==b.id))).filter(row=>row.id!==a.id&&row.id!==b.id))
  return [a.id,b.id,c.id]
}
}
// Preserve the original comparison pool for historical reports.
export const discover=makeDraw(profiles)
