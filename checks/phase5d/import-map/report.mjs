import {readFileSync} from 'node:fs'
import {prepare,selection,sample,hash} from './fixtures.mjs'
import {createImportMap} from './index.mjs'
import assert from 'node:assert/strict'
const ctx=await prepare()
const {old,active,removed,drift,all,info}=ctx
const total=old.api.profiles.length
const binding=x=>hash(x).slice(0,16)
const workIds=new Set(removed.map(x=>x.id))
const totalAnswers=Object.values(all).reduce((s,x)=>s+x,0)
const report={source:info,files:{},works:total,answers:all,totalAnswers,
  removed:removed.length,drift:drift.length,affectedPlayRows:workIds.size,lossByKey:[],
  authoredOnly:{selectableOtherIds:0,defaultOtherRoles:0},
  affectedTriples:{selectableOtherIds:0,defaultOtherRoles:0}}
for(const file of ['index.mjs','fixtures.mjs','verify.test.mjs','browser.mjs','report.mjs'])
  report.files[file]=hash(readFileSync(new URL(file,import.meta.url)))
assert.ok(removed.every(x=>x.slot===0))
for(const id of workIds){
  const others=old.api.profiles.filter(r=>r.id!==id)
  const count=p=>others.reduce((n,r)=>n+Number(p(r)),0)
  const arts=count(r=>r.available[1].length>0)
  const touches=count(r=>r.available[2].length>0)
  const both=count(r=>r.available[1].length>0&&r.available[2].length>0)
  const pairs={selectableOtherIds:others.length*(others.length-1),defaultOtherRoles:arts*touches-both}
  const losses=removed.filter(t=>t.id===id)
  for(const k of Object.keys(pairs)){
    report.authoredOnly[k]+=pairs[k]*losses.length
    report.affectedTriples[k]+=pairs[k]
  }
  for(const loss of losses){
    const original=await sample(ctx,selection(ctx,loss))
    const result=await createImportMap({old,active,receipts:[original.receipt]})(original.file)
    assert.throws(()=>active.api.readRecipe(original.pack.recipe))
    assert.equal(result.status,'review')
    const converted=JSON.parse(result.output)
    assert.deepEqual(converted.applied,original.pack.recipe.applied)
    assert.equal((await active.assemble(converted)).html,original.pack.html)
    const clone=structuredClone(original.pack.recipe)
    clone.options.picks[0]=result.trace.after
    assert.deepEqual(converted,clone)
    report.lossByKey.push({id:binding(id),before:loss.key,after:result.trace.after,
      html:converted.sha256,bytes:original.file.size,copyBytes:new TextEncoder().encode(result.output).length,
      oldFile:result.trace.originalDigest,newFile:result.trace.nextDigest,arts,touches,both})
  }
}
report.allDistinctTriples=total*(total-1)*(total-2)
report.upperFractionWithEqualRoleOrder=report.affectedTriples.selectableOtherIds/report.allDistinctTriples
if(process.argv.includes('--check')){
  const stored=JSON.parse(readFileSync(new URL('RESULT.json',import.meta.url),'utf8'))
  assert.deepEqual(report,stored)
  const browser=JSON.parse(readFileSync(new URL('BROWSER.json',import.meta.url),'utf8'))
  assert.deepEqual(browser.results.map(s=>[s.key,s.copy,s.hash,s.identical,s.negative]),
    report.lossByKey.map(x=>[x.before,x.after,x.html,true,'unregistered']))
  console.log('Recomputed development history and file digests match. See verify.test.mjs for rejection controls.')
}else console.log(JSON.stringify(report,null,2))
