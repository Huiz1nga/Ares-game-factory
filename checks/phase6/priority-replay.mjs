// Keep the original 100 unswapped, unchanged and separate from this opt-in replay.
// Read-only historical exercise. There is no draw, consent, human or private input.
import {mkdir,writeFile,appendFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {blind,opts,digest} from '../phase5/common.mjs'
import {witness,tally} from '../phase5c/first100.mjs'
import {offlinePlayer} from '../phase5c/offline.mjs'
import {plan,compact} from '../../studio/forge/all.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {arrangements} from '../../studio/forge/arrange.mjs'
import {actionMenu} from '../../studio/forge/action-menu.mjs'
import {inspectIdea} from '../../production/authoring/plan.mjs'
const source=blind()
assert.equal(source.drawHash,'991b0037c5d199cc2e02bcd70b08f8f7eac6eac9ab69b294aa712f36b81228f0')
assert.equal(source.rows.length,100)
const dest=resolve('.local/weave/priority/'+new Date().toISOString().replace(/\D/g,''))
await mkdir(dest,{recursive:true})
const driver=await offlinePlayer(dest+'/games'),rows=[]
const nBy=x=>rows.filter(x).length
const intent=p=>p.selections[0]?decisionScope(p.rows[0],p.selections[0]).kind:'none'
try{
  for(const {n,ids} of source.rows){
    const row={n,ids}
    try{
      const original=plan(ids,opts),six=arrangements(ids)
      assert.equal(six.length,6)
      assert.deepEqual(compact(six.find(r=>!r.changes).plan),compact(original))
      const [a,b,c]=ids.map(playSource=>{
        const list=arrangements(ids,{playSource})
        assert.equal(list.length,2)
        assert.deepEqual(list.map(r=>r.order),six.filter(r=>r.plan.ids[0]===playSource).map(r=>r.order))
        for(const v of list){
          assert.equal(v.plan.ids[0],playSource)
          assert.deepEqual([...v.plan.ids].sort(),[...ids].sort())
        }
        const {report}=inspectIdea({version:1,references:ids,allocation:'suggest',playSource,settings:opts})
        assert.ok(report.rows[0].id===playSource&&report.playSource.id===playSource)
        assert.equal(report.alternate?.order?.[0],playSource)
        assert.ok(report.menu.every(g=>g.id===playSource))
        assert.ok(actionMenu(list).every(g=>g.row.id===playSource))
        if(list[0].direct)assert.deepEqual(report.config,list[0].plan.config)
        else assert.equal(report.review,null)
        return list[0]
      })
      assert.ok(original.status!=='ready'||a.direct)
      assert.equal(original.selections[0]?.key,a.plan.selections[0]?.key)
      assert.deepEqual(a.plan.options,opts)
      const risk=({plan:p})=>p.ids[0]!==ids[0]
      Object.assign(row,{order:a.order,scope:intent(a.plan),original:intent(original),automatic:intent(six[0].plan),
        originalPrimary:original.status==='ready'&&original.selections.every(s=>s?.proof?.decision==='pass'),
        automaticSourceChanged:risk(six[0]),changed:a.changes>0,was:original.status,
        checked:[a,b,c].map(o=>({source:o.order[0],ready:o.direct,scope:o.match}))},
        await witness(a.plan,'retain-'+n,driver))
    }catch(e){row.error=String(e.message).slice(0,220);console.log('error',n,row.error)}
    rows.push(row)
    await appendFile(dest+'/runs.jsonl',JSON.stringify(row)+'\n')
    if(n%10===0)console.log(n,'of 100 errors',nBy(r=>r.error))
  }
}finally{await driver.close()}
const summary=tally(rows)
const report={policy:'Known 100; explicit source A. Simulated consent only for the other two roles. No extra choices. B and C checked structurally but not counted as more trials.',
  drawHash:source.drawHash,humanEvidence:false,allocationsChecked:rows.reduce((n,r)=>n+(r.checked?.length||0)*2,0),
  rolesChanged:nBy(r=>r.changed),unlockedWouldChangePlay:nBy(r=>r.automaticSourceChanged),
  wrongGameplaySource:nBy(r=>r.order?.[0]!==0),gained:nBy(r=>r.was==='blocked'&&r.status==='ready'),lost:nBy(r=>r.was==='ready'&&r.status!=='ready'),
  gameplayScope:Object.fromEntries(['dossier','core','part','analogy','none'].map(kind=>[kind,nBy(r=>r.scope===kind)])),
  allThreeWithCore:nBy(r=>r.primary&&r.scope==='core'&&r.played),
  allThreeWithCoreOrPart:nBy(r=>r.primary&&['core','part'].includes(r.scope)&&r.played),
  verifiedRolesWithPlay:nBy(r=>r.played&&r.primary&&r.scope==='core'&&r.feel?.observed&&r.visual?.ok),
  summary,recordDigest:digest(rows)}
await writeFile(dest+'/summary.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.log(dest)
console.log(JSON.stringify({...report,summary:{ready:summary.ready,primary:summary.primary,played:summary.offlineWithResetAndNegativeInputs,top:summary.topShareOfReadyPercent}}))
if(summary.errors||summary.requests||report.lost||report.wrongGameplaySource)process.exitCode=1
