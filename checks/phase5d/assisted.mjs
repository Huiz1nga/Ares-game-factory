// Deliberately separate from the registered first answer and from all new blind
// questions. Two simulated editing paths on the historical sample. No fallback
// in the workbench calls this runner. It cannot be used to score direct coverage.
import {mkdir,writeFile,appendFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {blind,opts,digest} from '../phase5/common.mjs'
import {witness,tally} from '../phase5c/first100.mjs'
import {offlinePlayer} from '../phase5c/offline.mjs'
import {plan,compact,readRecipe} from '../../studio/forge/all.mjs'
import {decisions,applyDecisions} from '../../studio/forge/brief.mjs'
import {changed} from '../../studio/highlights/share/index.mjs'
const pool=blind(),root=resolve('.local/weave/assisted/'+new Date().toISOString().replace(/\D/g,''))
assert.equal(pool.rows.length,100)
await mkdir(root,{recursive:true})
const runner=await offlinePlayer(root+'/games')
const samples=[],log=[]
const policy={
  A:'For confirm choose the explicit direction that keeps all settings. For gaps use the first displayed alternative.',
  B:'Always take the last displayed alternative, including when there is a possible confirmation.',
  identity:'Retain all three ordered IDs and all resolved settings. No automatic acceptance, every needed role answered in one undo transaction.',
  humanEvidence:false,referenceFidelity:false,originalFirstAnswer:false,simulation:true
}
try{
  for(const {n,ids} of pool.rows){
    const base=plan(ids,opts),qs=decisions(base),count=qs.length
    const item={n,count,original:base.status==='blocked'?'gap':base.tentative.length?'pending':'direct'}
    assert.equal(count,base.missing.length+base.tentative.length)
    samples.push(item)
    if(!count)continue
    const initial=JSON.stringify(base.options)
    let current
    for(const path of ['A','B']){
      const replies=[null,null,null],record={n,path,original:item.original}
      try{
        for(const {i,choices} of qs)replies[i]=(path==='A'?choices[0]:choices.at(-1)).key
        const p=applyDecisions(base,replies)
        assert.equal(p.coverage,'custom');assert.deepEqual(p.ids,ids)
        assert.equal(JSON.stringify(base.options),initial)
        assert.deepEqual(readRecipe(compact(p)).config,p.config)
        assert.deepEqual(p.tentative,[])
        for(const i of [0,1,2])if(replies[i]===null)assert.deepEqual(base.selections[i],p.selections[i])
        if(path==='A'){
          current=p
          if(base.config){assert.deepEqual(base.config,p.config);item.preserved=true}
        }else if(current){
          item.differences=changed(compact(current),compact(p))
          item.hasDifferentConfig=JSON.stringify(current.config)!==JSON.stringify(p.config)
        }
        Object.assign(record,await witness(p,n+'-'+path,runner))
      }catch(e){record.error=String(e.message).slice(0,190)}
      log.push(record)
      await appendFile(root+'/paths.jsonl',JSON.stringify(record)+'\n')
      if(log.length%10===0)console.log('offline paths',log.length,'errors',log.filter(r=>r.error).length)
    }
  }
}finally{await runner.close()}
const summary={policy,drawHash:pool.drawHash,denominator:samples.length,questions:[0,1,2,3].map(k=>samples.filter(x=>x.count===k).length),
  originalGroups:Object.fromEntries(['direct','pending','gap'].map(type=>[type,samples.filter(r=>r.original===type).length])),
  allBindingsPreserved:log.filter(x=>x.status==='ready').length===samples.filter(s=>s.count).length*2,
  originalSettingsPreservedOnAcceptance:samples.filter(x=>x.preserved).length,
  distinctAfterChangingDecision:samples.filter(x=>x.hasDifferentConfig).length,
  paths:Object.fromEntries(['A','B'].map(k=>[k,tally(log.filter(r=>r.path===k))])),
  subgroups:Object.fromEntries(['pending','gap'].map(k=>[k,tally(log.filter(r=>r.original===k))])),
  logHash:digest(log),countsHash:digest(samples)}
await writeFile(root+'/summary.json',JSON.stringify(summary,null,2)+'\n')
console.log(root,summary.questions,summary.originalGroups)
for(const [k,s] of Object.entries(summary.paths))console.log(k,'of',s.total,'written',s.offline,'win',s.won,'joint',s.bothChangedPlusPlay,'errors',s.errors)
if(!summary.allBindingsPreserved||!Object.values(summary.paths).every(s=>s.total===s.offlineWithResetAndNegativeInputs&&!s.errors&&!s.requests))process.exitCode=1
