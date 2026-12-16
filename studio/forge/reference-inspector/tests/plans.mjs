import {profiles,plan,available} from '../../all.mjs'
import {wrapGoal} from '../../../../production/goals/index.mjs'
import {decorate} from '../../finish.mjs'
import {withQuestArt} from '../../visual-choice/live/index.mjs'

export function pick(engine,pattern,{art=v=>v.grade&&v.look==='spectrum',touch=v=>v.tempo==='think',play=null,manual=false,composition}={}){
  const ids=[],picks=[]
  const roles=[play|| (v=>v.engine===engine&&v.pattern===pattern),art,touch]
  for(const [i,test] of roles.entries()){
    let key=typeof test==='string'?test:null
    let r=!key&&profiles.find(r=>!ids.includes(r.id)&&r.available[i].some(test))
    if(r)key=r.available[i].find(test).key
    else{
      if(!key&&i!==0)throw Error('No selection at '+i)
      r=profiles.find(v=>!ids.includes(v.id)&&v.available[i].length)
      key||='~'+engine+'.'+pattern
    }
    if(!i&&manual)key='~'+engine+'.'+pattern
    ids.push(r.id);picks.push(key)
  }
  const p=plan(ids,{picks,seed:6157,target:5,difficulty:'normal',composition})
  if(p.status!=='ready'||p.config.engine!==engine||p.config.pattern!==pattern)throw Error('Unexpected '+engine+'.'+pattern)
  return p
}
export const matrix=()=>[...available,'relay'].flatMap(e=>['sweep','switch','pulse'].map(t=>pick(e,t)))
export function varied(){
  // Include the basic finish and the standard clock. Rotate through published
  // offers by parameter, not by title or the outcome of an earlier probe.
  const values=(slot,key)=>Array.from(new Set(profiles.flatMap(row=>row.available[slot].map(x=>x[key]))))
  const looks=values(1,'look'),tempos=values(2,'tempo')
  return looks.map((look,i)=>pick(available[i%available.length],['switch','pulse','sweep'][i%3],{
    art:v=>v.look===look,touch:v=>v.tempo===tempos[i%tempos.length]
  }))
}
export async function factory(c){
  if(![...available,'relay'].includes(c.engine))throw Error('Unknown engine')
  const {createScene}=await import('../../../../production/forge/'+c.engine+'/index.mjs')
  return decorate(c.engine==='quest'?withQuestArt(wrapGoal(createScene)):wrapGoal(createScene))
}
