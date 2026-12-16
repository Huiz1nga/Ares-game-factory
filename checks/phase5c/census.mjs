// Exhaustive arithmetic based on eligibility masks, not a simulation or a win-rate.
import {profiles,available} from '../../studio/forge/all.mjs'
import {measure,digest} from '../phase5/common.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const ids=profiles.map(p=>p.id)
export function coverage(test){
  const sets=[0,1,2].map(i=>new Set(profiles.filter(p=>test(p.available[i],i,p)).map(p=>p.id)))
  const {n,roles,total,fixed,fixedPercent,flexible,flexiblePercent,counts,unorderedTotal,unorderedFlexible}=measure(ids,sets)
  return {n,roles,total,fixed,fixedPercent,flexible,flexiblePercent,counts,unorderedTotal,unorderedFlexible}
}
export function inventory(){
  const old=coverage(list=>list[0]?.mode==='dossier')
  const all=coverage(list=>!!list[0])
  const checked=coverage(list=>list[0]?.proof.decision==='pass')
  const oneOf=coverage(list=>list.some(v=>v.proof.decision==='pass'))
  const multiple=coverage(list=>list.length>1)
  const histogram=input=>Object.fromEntries([...input.reduce((s,k)=>s.set(k,(s.get(k)||0)+1),new Map())].sort((a,b)=>b[1]-a[1]))
  const roles=[0,1,2].map(i=>{
    const firsts=profiles.map(p=>p.available[i][0])
    return {slot:i,origins:histogram(firsts.map(v=>v?.origin||'gap')),issues:histogram(firsts.map(v=>v?.proof.issue||v?.proof.decision||'gap')),
      first:histogram(firsts.map(v=>v?.key||'gap')),alternatives:histogram(profiles.flatMap(p=>p.available[i].map(v=>v.key)))}
  })
  const scenes=profiles.filter(p=>p.available[1].some(v=>v.measurement))
  return {humanEvidence:false,scope:'表内证据与建议的组合上限，不是实玩、交付或满意度。',
    engines:available.length,optionsHash:digest(profiles.map(p=>[p.id,p.available.map(l=>l.map(v=>[v.key,v.proof.decision,v.rule,v.grade]))])),
    old,all,checked,oneOf,multiple,scenes:{total:scenes.length,default:scenes.filter(p=>p.available[1][0].measurement).length},roles}
}
if(import.meta.url===pathToFileURL(resolve(process.argv[1]||'.')).href){
  const report=inventory(),dest=resolve('.local/weave')
  await mkdir(dest,{recursive:true})
  await writeFile(dest+'/census.json',JSON.stringify(report,null,2)+'\n')
  console.log('engines',report.engines,'screens',report.scenes)
  for(const name of ['old','all','checked','oneOf']){const r=report[name];console.log(name,r.roles,r.fixedPercent.toFixed(3),r.flexiblePercent.toFixed(3))}
  console.log('top interaction keys',Object.entries(report.roles[0].first).slice(0,8))
}
