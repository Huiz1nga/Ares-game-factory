import {hash,place} from './session.mjs'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const tag=process.argv[2]||''
const out=place('evidence'+tag)
const versions={},runs={},assets={},copies=[]
const keep=new Set(['walk-targetCompare','walk-lookCompare','walk-handoff','tomorrow-importOrigin','tomorrow-shelfAfter','gap-blocked','solo-again-received','flight-flight'])
const add=(name,bytes,stamp)=>{
  copies.push([name,bytes])
  assets[name]={sha256:hash(bytes),time:stamp}
}
const all={}
for(const name of ['walk','tomorrow','gap','control','solo-plain','solo-recipient','solo-again','flight']){
  const label=name.startsWith('solo-')?'solo'+tag+name.slice(4):name+tag
  const folder=place(label)
  const bytes=await readFile(new URL('report.json',folder))
  const d=all[name]=JSON.parse(bytes)
  assert.ok(d.completed&&!d.failure,label)
  assert.deepEqual(d.errors,[],label)
  assert.deepEqual(d.console,[],label)
  for(const [k,v] of Object.entries(d.sources)){
    versions[k]??=v
    assert.equal(v,versions[k],'loaded versions differ: '+k)
  }
  for(const [key,file] of Object.entries(d.files)){
    assert.ok(file.name===key+'.json'||file.name===key+'.html')
    const fileBytes=await readFile(new URL(file.name,folder))
    assert.equal(hash(fileBytes),file.sha256)
    if(key==='guide'){
      const recipe=JSON.parse(fileBytes)
      assert.ok(!recipe.clip)
      assert.equal(recipe.sha256,d.files.play.sha256)
      add(file.name,fileBytes,d.ended)
    }
  }
  for(const [key,v] of Object.entries(d.images)){
    assert.match(key,/^[a-z0-9-]+$/i)
    const png=await readFile(new URL(key+'.png',folder))
    assert.equal(hash(png),v.sha256)
    const title=name+'-'+key
    if(keep.has(title))add(title+'.png',png,v.time)
  }
  runs[name]={label,prior:d.prior,started:d.started,ended:d.ended,day:d.day,tomorrow:d.tomorrow,offline:d.offline,
    browser:d.version,reportHash:hash(bytes),files:d.files,received:d.received,attempts:d.events.length,errors:d.errors,console:d.console}
}
const {walk:w,tomorrow:t,control:c,gap:g,flight:f}=all
const [plain,rec,again]=['solo-plain','solo-recipient','solo-again'].map(key=>all[key])
for(const d of [plain,f,rec,again])assert.ok(d.offline)
assert.equal(plain.received,w.files.play.sha256)
assert.equal(f.received,w.files.play.sha256)
assert.equal(rec.received,w.files.editable.sha256)
assert.equal(again.received,rec.files.reedit.sha256)
assert.deepEqual(again.steps.opened.controls,rec.steps.changed.controls)
assert.deepEqual(w.steps.undoDraw.roles,w.steps.picked.roles)
assert.equal(w.steps.shorter.score,w.steps.undoDraw.score)
assert.deepEqual(t.steps.nextDay.roles,w.steps.kept.roles)
assert.deepEqual(g.steps.realWork.roles,w.steps.kept.roles)
const subset=(d,keys)=>Object.fromEntries(keys.split(' ').filter(k=>d.steps[k]).map(k=>[k,d.steps[k]]))
const checks={
  inheritedClipInRemix:c.inherited,
  inheritedClipOnReturn:!!t.steps.imported.origin&&t.steps.imported.origin===t.steps.nextDay.origin,
  wrongSourceSurvivedReopening:!!t.steps.reloadedImport?.origin&&t.steps.reloadedImport.origin===t.steps.nextDay.origin,
  shorterCompareOffersPrevious:w.steps.targetCompare.a.options.some(s=>s.includes('上次的版本')),
  artCompareOffersPrevious:w.steps.lookCompare.a.options.some(s=>s.includes('上次的版本')),
  sameSuggestedFilename:again.sameFilename,
  hasPriorScore:Number(w.steps.handoff.score?.split('/')[0])>0,
  won:f.steps.result.game==='won',
  missingHeld:!!g.steps.blocked.blocked&&g.steps.blocked.download===false,
  keptSelection:g.steps.adapting?.roles.every((v,i)=>v===g.steps.blocked.roles[i]),
  savedRemixRestored:g.steps.fromShelf.keeper===w.steps.kept.keeper
}
const trace={synthetic:true,size:[390,844],checks,assets,versions,runs,
  walk:subset(w,'picked trial shorter targetCompare backToFive exported blind blindPlay undoDraw handoff continued clipRecipe newLook lookCompare kept'),
  return:{shelf:t.shelf,after:t.afterImport,...subset(t,'nextDay previous1 previous2 backToRemix imported savedImport reloadedImport')},
  control:subset(c,'plain source inRemix restore undoRestore'),
  offline:{plain:plain.steps.opened,editable:rec.steps.opened,changed:rec.steps.changed,reopen:again.steps.opened,flight:f.feedback,result:f.steps.result},
  gap:{intention:g.intent,offers:g.picked,tray:g.tray,shelf:g.shelf,...subset(g,'blocked reload adapting adaptedPlay undoChoice realWork recoveredQuestion recoveredEdit fromShelf')}}
await mkdir(out)
for(const [name,bytes] of copies)await writeFile(new URL(name,out),bytes,{flag:'wx'})
await writeFile(new URL('trace.json',out),JSON.stringify(trace,null,2)+'\n',{flag:'wx'})
console.log(checks,out.href)
