// Quantify the ceiling of a better ordering separately from the ceiling of
// obtaining new evidence. This file never enters the selection code.
import {profiles,byId,plan} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {blind,opts} from '../../phase5/common.mjs'
import {readFileSync as read,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder=new URL('../../../docs/pm/evidence/round22/',import.meta.url)
const data=JSON.parse(read(new URL('matrices.json',folder)))
const ok=x=>x?.proof?.decision==='pass'&&x.mode!=='custom'
const group=items=>Object.fromEntries(Object.entries(Object.groupBy(items,x=>x)).map(([k,a])=>[k,a.length]).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])))
const problems=x=>ok(x)?'pass':x?.proof?.issue||'missing'
const source=profiles.map(row=>({row,lists:row.available}))
const population=source.length
const slots=[0,1,2].map(i=>{
  const list=source.map(x=>x.lists[i]),canRank=list.filter(r=>!ok(r[0])&&r.some(ok)).length
  const tally=group(list.map(r=>problems(r[0])))
  assert.equal(tally.pass,data.capacity.grounded.roles[i])
  return {role:'ABC'[i],population,tally,canRank}
})
function cohort(rows){
  const problems=group(rows.map(r=>r.select.map((x,i)=>x?.[1]==='pass'&&x[2]!=='custom'?'':'ABC'[i]).join('')||'ok'))
  const ceiling={}
  for(const unlocked of ['A','B','C','AB','AC','BC','ABC']){
    ceiling[unlocked]=Object.entries(problems).reduce((n,[key,v])=>n+((key==='ok'||[...key].every(k=>unlocked.includes(k)))?v:0),0)
  }
  return {size:rows.length,problems,ceiling}
}
const observations={}
for(const [set,frozen] of Object.entries(data.matrices)){
  const m=cohort(frozen.rows)
  assert.equal(m.problems.ok,frozen.stats.supported)
  const options={couldShowPart:0,couldShowCore:0,sameFamilyPart:0,sameFamilyCore:0}
  const lists=frozen.rows.filter(r=>r.supported)
  for(const {ids,part,core} of lists){
    const current=plan(ids,opts)
    const alternatives=byId.get(ids[0]).available[0].filter(ok)
    for(const [name,reached,test] of [['Part',part,s=>['part','core'].includes(s)],['Core',core,s=>s==='core']]){
      if(reached)continue
      const feasible=alternatives.filter(x=>test(decisionScope(current.rows[0],x).kind))
        .map(x=>plan(ids,{...opts,picks:[x.key,null,null]}))
        .filter(p=>p.status==='ready'&&p.selections.every(ok)&&test(decisionScope(p.rows[0],p.selections[0]).kind))
      if(feasible.length)options['couldShow'+name]++
      if(feasible.some(p=>p.config.engine===current.config.engine))options['sameFamily'+name]++
    }
  }
  observations[set]={...m,optionalMenuOnly:options}
}
const reasonByRole=[0,1,2].map(i=>group(blind().rows.map(v=>problems(plan(v.ids,opts).selections[i]))))
const rates=Object.fromEntries(Object.entries(data.capacity).map(([name,r])=>{
  assert.equal(r.n,population)
  return [name,{roles:r.roles,fixed:Number(r.fixedPercent.toFixed(3)),flexible:Number(r.flexiblePercent.toFixed(3))}]
}))
const pairs=roles=>{
  const [a,b]=roles.map(i=>profiles.filter(r=>ok(r.available[i][0])))
  const ids=new Set(a.map(r=>r.id))
  const distinct=a.length*b.length-b.filter(r=>ids.has(r.id)).length
  return Number((100*distinct/(population*(population-1))).toFixed(3))
}
const libraryCeiling={A:pairs([1,2]),B:pairs([0,2]),C:pairs([0,1])}
const report={synthetic:true,humanEvidence:false,countsOnly:true,
  limitations:'A=gameplay, B=scene, C=handling. Ceiling assumes all gaps in the named slots solved instantly, with no losses. It is an arithmetic bound, not a forecast, consent or a run.',
  slots,observations,reasonByRole,rates,libraryCeiling}
const text=JSON.stringify(report,null,2)+'\n',file=new URL('triage.json',folder)
if(process.argv.includes('--record'))writeFileSync(file,text,{flag:'wx'})
else if(process.argv.includes('--verify'))assert.equal(read(file,'utf8').replaceAll('\r\n','\n')===text,true)
console.log(JSON.stringify({reorder:slots.map(s=>s.canRank),fixed:observations.fixed,libraryCeiling}))
