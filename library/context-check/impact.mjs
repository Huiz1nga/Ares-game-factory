// Dry run only. No mutation, replacement, re-ranking, or changes to upstream proof.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {calibrate} from './index.mjs'

const modes=['upstream','removeOnly','logicOnly','full']
const get=f=>new URL(f,import.meta.url)
const observed=JSON.parse(readFileSync(get('distribution.json'),'utf8'))
const count=()=>({available:0,priorPassStillUsable:0,atLeastOnePass:0,firstPass:0})
const runs=Object.fromEntries(modes.map(name=>[name,[count(),count(),count()]]))
const changes={}
for (const r of records) {
  for (const [i,group] of byId.get(r.id).available.entries()) {
    if(!group.length)continue
    const results=group.map(v=>calibrate(r,i,v,group))
    for(const [j,x] of results.entries()) {
      if(x.decision!=='ask'||group[j].proof.decision!=='pass')continue
      const item=changes[x.code]??={total:0,first:0,combined:0,otherPassAvailable:0}
      item.total++
      if(group[j].measurement)item.combined++
      if(j===0){
        item.first++
        if(results.some(y=>y.decision==='keep'))item.otherPassAvailable++
      }
    }
    for(const mode of modes){
      const b=runs[mode][i]
      const present=k=>mode==='upstream'||results[k].decision!=='reject'
      const retained=k=>present(k)&&group[k].proof.decision==='pass'&&
        (mode==='upstream'||mode==='removeOnly'||mode==='logicOnly'&&i===1||results[k].decision==='keep')
      if(results.some((_,k)=>present(k)))b.available++
      if(results.some((_,k)=>retained(k)))b.atLeastOnePass++
      if(retained(0))b.firstPass++
      if(results.some((_,k)=>present(k)&&group[k].proof.decision==='pass'))b.priorPassStillUsable++
    }
  }
}
for(const [i,{first}] of observed.slots.entries()) {
  assert.equal(runs.upstream[i].available,first.n)
  assert.equal(runs.full[i].firstPass,first.keep)
}
const result={frame:observed.frame,runs,changes}
if(process.argv.includes('--save'))writeFileSync(get('impact.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(result,JSON.parse(readFileSync(get('impact.json'),'utf8')))
console.log(JSON.stringify(result,null,1))
