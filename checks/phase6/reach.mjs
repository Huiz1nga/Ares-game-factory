// Count reach, not adoption. A collection of legally selectable versions is not
// equivalent to permission to replace an author's chosen gameplay automatically.
import {profiles,offer} from '../../studio/forge/all.mjs'
import {quality,standing,permutations,compareQuality} from '../../studio/forge/arrange.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const groups=new Map()
const better=[],roles=[0,1,2]
const acceptable=k=>k==='core'||k==='part'
const totals=roles.map(()=>({pass:0,tentative:0,missing:0}))
const counters={all:profiles.length,alternateScopeOnly:0,core:0,part:0,menuCoreOrPart:0,scope:0,anySource:0}
for(const r of profiles){
  const head=r.available[0][0],state=r.available.map(xs=>standing(xs[0]))
  const match=head?decisionScope(r,head).kind:'none'
  roles.forEach(i=>{
    const k=state[i]
    const bucket=k==='gap'?'missing':k==='idea'?'tentative':'pass';totals[i][bucket]++
    if(r.available[i].some(v=>v.proof.decision==='pass'))assert.equal(k,'grounded')
  })
  const candidates=r.available[0].filter(x=>x.proof.decision==='pass'&&acceptable(decisionScope(r,x).kind))
  const strong=state[0]==='grounded'&&acceptable(match)
  const betterOption=!!candidates.length&&!strong
  if(match==='core')counters.core++
  if(match==='part')counters.part++
  if(strong)counters.scope++
  if(candidates.length)counters.menuCoreOrPart++
  if(head)counters.anySource++
  if(betterOption){
    counters.alternateScopeOnly++
    const alternative=candidates[0]
    assert.equal(offer(r,0,alternative.key),alternative)
    better.push({id:r.id,before:head.key,other:alternative.key})
  }
  const key=state.join('.')+'-'+match+'-'+Number(!!candidates.length)
  if(!groups.has(key))groups.set(key,{state,match,more:!!candidates.length,count:0})
  groups.get(key).count++
}
const rows=Array.from(groups.values()),total=profiles.length*(profiles.length-1)*(profiles.length-2)
const zero=()=>({all:0,direct:0,program:0,scope:0,couldChooseAnotherAction:0,couldChooseAnotherAssignment:0,menuUpperBound:0,oneOrFewerMissing:0,twoOrMoreMissing:0,zeroSuggestions:0})
const score={ordered:zero(),fixed:zero(),permitted:zero()}
for(const a of rows)for(const b of rows)for(const c of rows){
  const n=a.count*(b.count-Number(a===b))*(c.count-Number(a===c)-Number(b===c))
  if(!n)continue
  const tri=[a,b,c]
  const ranks=permutations.map(order=>{
    const play=tri[order[0]]
    return {order,...quality(order.map((k,i)=>tri[k].state[i]),order,play.match),more:play.more}
  }).sort(compareQuality)
  for(const [k,row] of Object.entries(score)){
    const choices=k==='ordered'?ranks.filter(x=>!x.changes):k==='fixed'?ranks.filter(x=>x.order[0]===0):ranks
    const top=choices[0],now=top.grounded===3&&acceptable(top.match)
    const same=top.grounded===3&&top.more
    const possible=choices.some(x=>x.grounded===3&&x.more)
    assert.ok(!now||same)
    row.all+=n
    if(top.direct)row.direct+=n
    if(top.grounded===3)row.program+=n
    if(now)row.scope+=n
    if(!now&&same)row.couldChooseAnotherAction+=n
    if(!same&&possible)row.couldChooseAnotherAssignment+=n
    if(possible)row.menuUpperBound+=n
    if(top.gaps<=1)row.oneOrFewerMissing+=n
    else row.twoOrMoreMissing+=n
    if(top.gaps===3)row.zeroSuggestions+=n
  }
}
for(const r of Object.values(score)){
  assert.equal(r.all,total)
  assert.equal(r.oneOrFewerMissing+r.twoOrMoreMissing,total)
  assert.equal(r.scope+r.couldChooseAnotherAction+r.couldChooseAnotherAssignment,r.menuUpperBound)
  r.percent=Object.fromEntries(Object.entries(r).map(([k,n])=>[k,Math.round(n*1e7/total)/1e5]))
}
const data={schema:'role-menu-reach/1',meaning:'Exhaustive distinct ordered triples by equivalent public menu states. Direct includes tentatives. Program requires three pass dispositions. Scope also requires a core or partial decision proxy. Menu upper bound assumes authors select a qualifying pre-existing option, without creating a new feature, changing any evidence or drawing another title. No human/commercial acceptance or inferred consent.',total,profiles:counters,roles:totals,policy:score}
for(const [k,r] of Object.entries(score))console.log(k,JSON.stringify(r.percent))
console.log(counters,totals)
if(process.argv.includes('--save')){
  const out=resolve('docs/pm/evidence/phase6')
  await mkdir(out,{recursive:true})
  await writeFile(out+'/roles.json',JSON.stringify(data,null,2)+'\n')
}
