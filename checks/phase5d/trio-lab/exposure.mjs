// Public slots with an explicit "keep" alternative. Only count slots for which
// the generated choice, real composer and loss statement can all be checked.
import {writeFileSync,readFileSync} from 'node:fs'
import {isDeepStrictEqual as same} from 'node:util'
import {profiles,plan} from '../../../studio/forge/all.mjs'
import {decisions,applyDecisions} from '../../../studio/forge/brief.mjs'
import {sha,tier,population} from './roles.mjs'
const files=['studio/forge/brief.mjs','studio/forge/brief-ui.mjs','studio/forge/app.mjs','fusion/clarity/index.mjs']
const evidence={time:new Date().toISOString(),catalog:population().checksum,
  versions:Object.fromEntries(files.map(n=>[n,sha(readFileSync(new URL('../../../'+n,import.meta.url)))]))}
for(const slot of [1,2]){
  // Choose independent available partners in public list order; no title matching.
  const counts={review:0,canKeep:0,lossText:0,lossTextButKept:0,ordinaryAlternativeDrops:0}
  const fields=slot===1?['look','grade']:['tempo']
  for(const candidate of profiles){
    if(tier(candidate,slot)!=='confirm')continue
    counts.review++
    const rows=[null,null,null]
    rows[slot]=candidate
    for(const i of [0,1,2])if(!rows[i])rows[i]=profiles.find(r=>!rows.includes(r)&&tier(r,i)==='pass'&&(i!==0||r.available[0][0].engine!=='pulse'))
    const p=plan(rows.map(r=>r.id)),q=decisions(p).find(v=>v.i===slot)
    const keep=q?.choices.find(v=>v.pinned)
    if(!keep)continue
    counts.canKeep++
    if(!/不再指定/.test(q.scope.cost)||!fields.some(k=>p.config[k]))continue
    counts.lossText++
    const apply=choice=>applyDecisions(p,rows.map((_,i)=>i===slot?choice.key:null)).config
    const changed=apply(keep)
    if(fields.every(k=>same(changed[k],p.config[k])))counts.lossTextButKept++
    const alternative=q.choices.find(v=>!v.pinned)
    if(alternative&&fields.every(k=>!apply(alternative)[k]))counts.ordinaryAlternativeDrops++
  }
  evidence[slot===1?'art':'feel']=counts
}
writeFileSync(new URL('./exposure.json',import.meta.url),JSON.stringify(evidence,null,2)+'\n')
console.log(evidence)
