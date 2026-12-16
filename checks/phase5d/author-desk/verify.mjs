// Verify collected receipts independently of the browser runner.
// --strict also fails on the observed product risks, for use after a fix.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=s=>readFileSync(new URL(s,import.meta.url))
const result=['phone','tiny','share','sample'].map(name=>JSON.parse(read(name+'.json')))
const findings=[]
let total=0,steps=0
for(const d of result){
  assert.deepEqual(d.pageErrors,[])
  assert.deepEqual(d.issues,[])
  assert.equal(d.unchanged,true,'page sources changed during '+d.suite)
  assert.deepEqual(d.versions,result[0].versions)
  total+=Object.keys(d.receipts).length
  for(const [name,x] of Object.entries(d.steps)){
    steps++
    assert.equal(x.viewport[0],d.viewport.width)
    assert.ok(x.viewport[2]<=x.viewport[0],d.suite+' overflow '+name)
    assert.deepEqual(x.clip,[],d.suite+' clipped control '+name)
  }
  for(const r of Object.values(d.receipts)){
    assert.equal(new Set(r.ids).size,3)
    for(const [i,v] of (r.picks||[]).entries()){
      if(!v?.startsWith('~'))continue
      assert.equal(r.rules[i],'author-design')
      assert.equal(r.coverage,'custom')
      assert.equal(r.keys[i],v)
      const c=r.config
      assert.equal(v,['~'+c.engine+'.'+c.pattern,'~'+c.world+'.'+(c.look||'base'),'~'+c.feel+'.'+(c.tempo||'standard')][i])
    }
  }
}
const drift=Object.entries(result[0].versions).filter(([s,h])=>createHash('sha256').update(read('../../../'+s)).digest('hex')!==h).map(([s])=>s)
if(drift.length)console.warn('Recorded evidence applies to earlier files. Rerun for current build.',drift)
const [p,t,h,s]=result
const same=(a,b)=>{for(const k of ['ids','picks','config','rules','coverage','keys'])assert.deepEqual(a[k],b[k],k)}
for(const r of Object.values(p.receipts))assert.deepEqual(r.ids,p.receipts.before.ids)
for(const key of ['redo','cancelled','afterCompare','invalid','imported'])same(p.receipts.all,p.receipts[key])
same(p.receipts.art,p.receipts.undo)
assert.deepEqual(p.receipts.all.picks,['~deduce.switch','~ink.paper','~weight.relaxed'])
assert.deepEqual(p.receipts.all.config,p.extra.offline.cfg)
assert.equal(p.receipts.all.sha256,p.extra.offline.sha256)
assert.ok(p.steps.all.roles.every(v=>v.includes('自定')))
assert.ok(p.steps.reloadUndo.redo)
assert.match(p.steps.invalid.notice,/失败|无效/)
if(!p.steps.invalid.visibleNotice) findings.push({risk:'import-notice-offscreen',rects:p.steps.invalid.rects})
same(t.receipts.beat,t.receipts.beforeSwap)
same(t.receipts.after,t.receipts.exitGuide)
assert.equal(t.receipts.beat.config.tempo,t.receipts.quick.config.tempo)
if(t.receipts.noInput&&t.receipts.noInput.picks[2]!==t.receipts.beat.picks[2]){
  assert.equal(t.receipts.latent.config.engine,t.receipts.after.config.engine)
  findings.push({risk:'unmodified-beat-editor-loses-tempo',before:t.receipts.beat.picks[2],after:t.receipts.noInput.picks[2],control:t.receipts.after.picks[2]})
}
same(h.receipts.old,h.receipts.original)
for(const key of ['undo','restored','badLink'])same(h.receipts.custom,h.receipts[key])
assert.deepEqual(h.receipts.custom.config,h.extra.portable.cfg)
assert.equal(h.extra.sheet.split('由你指定，未从原作推断').length-1,3)
assert.deepEqual(h.receipts.old.config,h.receipts.returned.config)
if(h.steps.returned.change.includes('原版配方')&&h.receipts.returned.coverage!==h.receipts.old.coverage)
  findings.push({risk:'same-config-different-origin',message:h.steps.returned.change,canSave:h.steps.returned.canSaveRemix})
same(s.receipts.main,s.receipts.mainAgain)
same(s.receipts.toRedo,s.receipts.redone)
same(s.receipts.edited,s.receipts.reload)
same(s.receipts.edited,s.receipts.back)
assert.equal(s.receipts.free.picks[0],'~settle.switch')
for(const key of ['unsupported','absent','stillMissing','noPlay','dismissed'])assert.equal(s.steps[key].canExport,false)
assert.ok(s.steps.mainAgain.redo)
assert.match(s.extra.emptyResults,/没有匹配/)
console.log(JSON.stringify({cases:result.length,steps,receipts:total,findings},null,2))
if(process.argv.includes('--strict')&&(drift.length||findings.length))process.exitCode=1
