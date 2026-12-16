// Open, stratified engineering exercises only. Deterministic hash rank, no test questions or outcomes.
import {sha} from './plan.mjs'
export const engines=['drive','jump','fly','traverse','survive','story','circuit','tactics','workshop','duel','deck','aim','collect','pulse','sport','quest','stealth','idle']
export const tempos=['think','relaxed','quick','steady','watch','strike']
export function publicExercises(a){
  if(!Array.isArray(a.profiles)||!a.offer)return []
  const rows=a.profiles.map(r=>({r,hash:sha('open-bridge-controls-11c/'+r.id)}))
    .sort((a,b)=>a.hash<b.hash?-1:1).map(x=>x.r)
  const cases=[]
  for(const [i,engine] of [...engines,null].entries()){
    const one=rows.find(r=>engine?a.offer(r,0)?.engine===engine:!a.offer(r,0))
    if(!one)continue
    const two=rows.find(r=>r.id!==one.id&&a.offer(r,1)?.look)
    const three=rows.find(r=>r.id!==one.id&&r.id!==two?.id&&a.offer(r,2)?.tempo===tempos[i%tempos.length])
    cases.push({engine,tempo:tempos[i%tempos.length],ids:[one.id,two?.id,three?.id]})
  }
  const base=rows.filter(r=>r.available.every(list=>list[0]?.mode==='dossier')).slice(0,3)
  if(base.length===3)cases.push({engine:a.offer(base[0],0).engine,tempo:null,ids:base.map(r=>r.id)})
  return cases
}
