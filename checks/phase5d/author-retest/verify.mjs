// Verify collected receipts independently of the browser runner.
// --strict also fails on the observed product risks, for use after a fix.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const read=s=>readFileSync(new URL(s,import.meta.url))
const result=['phone','tiny','share','sample'].map(name=>JSON.parse(read(name+'.json')))
const findings=[]
const sha=x=>createHash('sha256').update(x).digest('hex')
const prior=JSON.parse(read('previous.json'))
for(const [file,h] of Object.entries(prior)){
  assert.match(file,/^[a-zA-Z0-9_-]+\.(?:json|mjs|jpg|md)$/)
  assert.equal(sha(read('../author-desk/'+file)),h,'N evidence changed: '+file)
}
const originalShare=JSON.parse(read('../author-desk/share.json'))
let total=0,steps=0
for(const d of result){
  assert.deepEqual(d.pageErrors,[])
  assert.deepEqual(d.issues,[])
  assert.equal(d.unchanged,true,'page sources changed during '+d.suite)
  assert.deepEqual(d.versions,result[0].versions)
  for(const [name,h] of Object.entries(d.served))assert.equal(h,d.versions[name],d.suite+' served source drift '+name)
  for(const name of ['studio/forge/app.mjs','studio/forge/intent.mjs','studio/highlights/share/index.mjs','studio/forge/index.html'])assert.ok(d.served[name],name)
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
assert.match(p.steps.invalid.notice,/保留当前版本/)
assert.match(p.steps.imported.notice,/按配方还原|有更新/)
for(const step of ['invalid','imported']){
  const item=p.steps[step]
  if(!item.visibleNotice||!item.noticeUncovered)findings.push({risk:'import-notice-offscreen',step,box:item.noticeBox,text:item.noticeText})
}
assert.equal(p.steps.invalid.history,p.steps.all.history)

same(t.receipts.beat,t.receipts.beforeSwap)
same(t.receipts.beat,t.receipts.unchangedClosed)
assert.equal(t.steps.afterBeat.history,t.steps.unchangedClosed.history)
assert.match(t.extra.untouched.text,/换回其他玩法时，沿用先前的时间节奏/)
if(!t.extra.untouched.disabled)findings.push({risk:'unchanged-submit-enabled'})
for(const k of ['newSpeedReload','backToBeat'])same(t.receipts.newSpeed,t.receipts[k])
same(t.receipts.withNewFeel,t.receipts.feelRedo)
assert.deepEqual(t.receipts.withNewFeel.config,t.extra.withNewFeelOffline.cfg)
assert.equal(t.receipts.withNewFeel.sha256,t.extra.withNewFeelOffline.sha256)
assert.equal(t.receipts.quick.config.tempo,'quick')
assert.deepEqual(t.receipts.after.config,{...t.receipts.quick.config,engine:'jump',pattern:'switch'})
assert.deepEqual(t.receipts.withNewFeel.config,{...t.receipts.after.config,feel:'weight'})
assert.deepEqual(t.receipts.withNewFeel.ids,t.receipts.after.ids)
assert.deepEqual(t.receipts.newSpeed.config,{...t.receipts.beat.config,feel:'weight'})
assert.match(t.steps.withNewFeel.roles[2],/惯性.*紧凑[\s\S]*112%/)
assert.match(t.steps.after.roles[2],/平顺.*紧凑[\s\S]*112%/)
for(const [run,panel,key] of [[t,'newSpeed-panel','weight'],[h,'deskLocked-panel','snap']]){
  const options=run.extra[panel].selects
  assert.equal(options[0][0],key)
  assert.equal(options[1][2],true)
  assert.match(options[1][1],/按乐曲拍速/)
  assert.match(run.extra[panel].copy,/保留乐曲拍速/)
}
same(t.receipts.after,t.receipts.exitGuide)
assert.equal(t.receipts.beat.config.tempo,t.receipts.quick.config.tempo)
if(t.receipts.noInput&&t.receipts.noInput.picks[2]!==t.receipts.beat.picks[2]){
  assert.equal(t.receipts.latent.config.engine,t.receipts.after.config.engine)
  findings.push({risk:'unmodified-beat-editor-loses-tempo',before:t.receipts.beat.picks[2],after:t.receipts.noInput.picks[2],control:t.receipts.after.picks[2]})
}
same(h.receipts.old,h.receipts.original)
assert.equal(h.extra.path,originalShare.extra.path)
same(h.receipts.old,originalShare.receipts.old)
same(h.receipts.old,h.receipts.undoSeed)
same(h.receipts.sameEngine,h.receipts.undoBoth)
assert.deepEqual(h.receipts.onlySeed.config,{...h.receipts.old.config,seed:h.receipts.old.config.seed+1})
assert.notEqual(h.receipts.sameEngine.config.pattern,h.receipts.old.config.pattern)
assert.deepEqual(h.receipts.sameEngine.config,{...h.receipts.old.config,pattern:h.receipts.sameEngine.config.pattern})
assert.deepEqual(h.receipts.both.config,{...h.receipts.sameEngine.config,seed:h.receipts.onlySeed.config.seed})
for(const [k,label] of [['onlySeed','已改 路线'],['sameEngine','已改 玩法'],['both','已改 玩法、路线']]){
  if(h.steps[k].change!==label)findings.push({risk:'variant-vs-seed',k,expected:label,actual:h.steps[k].change})
}
assert.match(h.steps.old.change,/原版配方/)
assert.ok(h.receipts.returned.picks[0].startsWith('~'))
assert.equal(h.receipts.returned.coverage,'custom')
assert.equal(h.steps.returned.canSaveRemix,false)
if(!/试玩参数相同.*玩法由你指定.*可存配方/.test(h.steps.returned.change))findings.push({risk:'missing-attribution',change:h.steps.returned.change})
assert.deepEqual(h.receipts.deskLocked.config,{...h.receipts.deskBeat.config,feel:'snap'})
assert.deepEqual(h.receipts.deskReturn.config,{...h.receipts.restored.config,feel:'snap'})
assert.equal(h.receipts.deskLocked.picks[2],'~snap.quick')
assert.equal(h.receipts.deskReturn.picks[2],'~snap.quick')
assert.match(h.steps.deskReturn.roles[2],/灵敏.*紧凑[\s\S]*112%/)
same(h.receipts.afterBeatUndo,h.receipts.restored)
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
console.log(JSON.stringify({priorFilesVerified:Object.keys(prior).length,cases:result.length,steps,receipts:total,findings},null,2))
if(process.argv.includes('--strict')&&(drift.length||findings.length))process.exitCode=1

