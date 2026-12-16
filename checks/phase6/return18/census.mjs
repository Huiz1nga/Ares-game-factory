// Identical R17 cohort and ordering for a paired exploratory recheck, never an alternative to the frozen 100.
// Each residual title appears at most once, in one role. No title, config,
// hash outcome, popularity or ability to launch can influence the ordering.
import assert from 'node:assert/strict'
import {writeFile,mkdir,readFile} from 'node:fs/promises'
import {blind,digest,measure,opts,distribution} from '../../phase5/common.mjs'
import {trace,apply,factory} from '../../phase5c/playback.mjs'
import {profiles,plan,readRecipe,compact} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {rehearsal} from '../../../studio/forge/decision-lab/session.mjs'
const source=blind(),ids=profiles.map(r=>r.id).sort()
assert.deepEqual(ids,source.catalog)
const previous=new Set(source.rows.flatMap(x=>x.ids))
const salt='zaochang/phase6/17/rotating-residual/v1'
const other=ids.filter(id=>!previous.has(id)).map(id=>({id,h:digest([salt,id])}))
  .sort((a,b)=>a.h<b.h?-1:a.h>b.h?1:0).map(x=>x.id)
const ordered=Array.from({length:Math.floor(other.length/3)},(_,i)=>other.slice(i*3,i*3+3))
assert.equal(new Set(ordered.flat()).size,ordered.length*3)
const predicates={
  any:(r,v)=>!!v,
  grounded:(r,v)=>v?.proof?.decision==='pass'&&v.mode!=='custom',
  scoped:(r,v,i)=>predicates.grounded(r,v)&&(i!==0||['part','core'].includes(decisionScope(r,v).kind)),
  core:(r,v,i)=>predicates.grounded(r,v)&&(i!==0||decisionScope(r,v).kind==='core')
}
const sets=Object.fromEntries(Object.entries(predicates).map(([label,accept])=>[label,[0,1,2].map(i=>new Set(profiles.filter(r=>accept(r,r.available[i][0],i)).map(r=>r.id)))]))
const counts=Object.fromEntries(Object.entries(sets).map(([key,roles])=>[key,measure(ids,roles)]))
const rows=[],faults=[]
for(const triple of ordered){
  const p=plan(triple,opts),scope=p.selections[0]?decisionScope(p.rows[0],p.selections[0]).kind:'none'
  const r={ids:triple,ready:p.status==='ready',scope,proof:p.selections.map(x=>x?.proof?.decision||null)}
  for(const [key,test] of Object.entries(predicates)){
    const actual=p.selections.every((v,i)=>test(p.rows[i],v,i))
    r[key]=actual
    if(actual!==triple.every((id,i)=>sets[key][i].has(id)))faults.push({triple,key,reason:'role interaction'})
  }
  r.editor=false
  try{
    const s=rehearsal(p)
    if(s){
      const v=s.snapshot()
      r.editor=v.preview.status==='ready'&&v.preview.ids.every((x,i)=>x===triple[i])
    }
  }catch{faults.push({triple,reason:'preview'})}
  if(r.ready){
    const c=p.config
    r.rule=c.engine+'.'+c.pattern
    assert.deepEqual(readRecipe(compact(p)).config,c)
    r.config=digest(c)
    const play=await trace(c),make=await factory(c)
    const end=apply(make(c),play.runs),idle=apply(make(c),play.runs,()=>0)
    delete end.ticksExecuted
    r.won=play.reset&&play.status==='won'&&idle.status!=='won'&&digest(end)===play.end
    if(!r.won)faults.push({triple,reason:'input or replay',status:play.status})
    r.ticks=play.frame
  }
  rows.push(r)
}
const stats=Object.fromEntries(['ready','won','grounded','scoped','core','editor'].map(k=>[k,rows.filter(x=>x[k]).length]))
const peak=distribution(rows.filter(r=>r.won).map(r=>r.rule))
const result={internal:true,synthetic:true,humanEvidence:false,independentHumanJudgment:false,
  method:'Pure first-offer capacity across ordered triples of distinct titles. Flexible count permits any permutation. Only the separate disjoint sample ran the game logic, one triple per three residual titles. Does not measure recipient, visuals, human intent or enjoyment.',
  fixedDrawHash:source.drawHash,salt,previousTitles:previous.size,remaining:other.length,unusedTail:other.slice(ordered.length*3),
  orderDigest:digest(ordered),size:ordered.length,counts,stats,peak,faults,rows}
const dest=new URL('../../../.local/p18/census.json',import.meta.url)
if(process.argv.includes('--write')){
  await mkdir(new URL('./',dest),{recursive:true})
  await writeFile(dest,JSON.stringify(result,null,2)+'\n',{flag:'wx'})
}else assert.deepEqual(result,JSON.parse(await readFile(dest)))
console.log('Distinct non-overlapping titles',other.length,'triples',rows.length,'faults',faults.length)
console.log('Role capacity only',Object.fromEntries(Object.entries(counts).map(([k,c])=>[k,[c.roles,+c.fixedPercent.toFixed(2),+c.flexiblePercent.toFixed(2)]])))
console.log(stats,peak.top.slice(0,2))
if(faults.length)console.log(faults.slice(0,5))
