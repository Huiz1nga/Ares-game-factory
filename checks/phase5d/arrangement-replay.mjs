// Independent use case: simulate an explicit opt-in to the top displayed
// allocation. Never overwrite the original-role result. This is not blind.
import {mkdir,writeFile,appendFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {blind,opts,digest} from '../phase5/common.mjs'
import {witness,tally} from '../phase5c/first100.mjs'
import {offlinePlayer} from '../phase5c/offline.mjs'
import {plan,compact} from '../../studio/forge/all.mjs'
import {arrangements} from '../../studio/forge/arrange.mjs'
const source=blind(),dest=resolve('.local/weave/roles/'+new Date().toISOString().replace(/\D/g,''))
assert.equal(source.rows.length,100)
await mkdir(dest,{recursive:true})
const driver=await offlinePlayer(dest+'/games'),rows=[]
try{
  for(const {n,ids} of source.rows){
    const row={n,ids}
    try{
      const original=plan(ids,opts)
      const choices=arrangements(ids)
      assert.equal(choices.length,6)
      const keep=choices.find(r=>!r.changes)
      assert.deepEqual(compact(keep.plan),compact(original))
      const top=choices[0]
      assert.deepEqual([...top.plan.ids].sort(),[...ids].sort())
      assert.ok(original.status!=='ready'||top.direct)
      assert.deepEqual(top.plan.options,opts)
      Object.assign(row,{order:top.order,scope:top.match,changed:top.changes>0,was:original.status},
        await witness(top.plan,'choice-'+n,driver))
    }catch(e){row.error=String(e.message).slice(0,220)}
    rows.push(row)
    await appendFile(dest+'/runs.jsonl',JSON.stringify(row)+'\n')
    if(n%10===0)console.log(n,'of 100','errors',rows.filter(r=>r.error).length)
  }
}finally{await driver.close()}
const summary=tally(rows)
const results={policy:'Simulated opt-in to the first displayed arrangement. Exactly six permutations, original titles and settings retained. No question answered, no second attempt. Historical sample only.',drawHash:source.drawHash,
  humanEvidence:false,firstAnswer:false,referenceFidelity:false,
  changed:rows.filter(r=>r.changed).length,
  gained:rows.filter(r=>r.status==='ready'&&r.was==='blocked').length,
  lost:rows.filter(r=>r.was==='ready'&&r.status!=='ready').length,
  gameplayScope:Object.fromEntries(['dossier','core','part','analogy','none'].map(k=>[k,rows.filter(r=>r.scope===k).length])),
  summary,recordDigest:digest(rows)}
await writeFile(dest+'/summary.json',JSON.stringify(results,null,2)+'\n')
console.log(dest)
console.log('ready',summary.ready,'direct evidence',summary.primary,'played',summary.offlineWithResetAndNegativeInputs,'combined',summary.bothChangedPlusPlay,'errors',summary.errors,'changed',results.changed,'gained',results.gained)
if(summary.errors||summary.requests||results.lost)process.exitCode=1
