// 在内存中比较打包输入与既有审查结果。仅使用内置 Node，不写运行文件。
import {makeGame} from '../../../lab/export.mjs'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const load=async file=>JSON.parse(await readFile(new URL(file,import.meta.url),'utf8'))
const old=await load('delivery-54ec55a.json')
const migration=await load('phase4-migration.json')
const checked=await load('phase4-verified.json')
const hash=data=>createHash('sha256').update(data).digest('hex')
for (const e of [migration,checked]) {
  assert.equal(e.synthetic,true)
  assert.deepEqual(e.issues,[])
  assert.deepEqual(e.failedRequests,[])
  assert(e.blocked.every(row=>row[2].startsWith('/covers/')))
}
const result={synthetic:true,baseline:old.commit,heads:[migration.head,checked.head],lineEndings:{},outputs:{},checks:[]}
const files=new Map()
for(const file of ['index.mjs','ui.mjs','rules.mjs','renderer.mjs','garden.mjs','route.mjs','grid.mjs','scenery.mjs','preview.css']){
  const url=new URL('../../../production/'+file,import.meta.url)
  const raw=await readFile(url,'utf8')
  const normalized=raw.replace(/\r\n/g,'\n')
  files.set(url.href,{raw,normalized})
  if(raw!==normalized)result.lineEndings[file]={crlf:raw.length-normalized.length,raw:hash(raw),normalized:hash(normalized)}
}
const saved=globalThis.fetch
let style
globalThis.fetch=async url=>{
  assert(files.has(url.href))
  return new Response(files.get(url.href)[style])
}
try{
  for(const id of ['grid','garden','route']){
    const migrated=migration.samples['legacy-'+id],fresh=migration.samples['fresh-'+id]
    assert.equal(migrated.opened,migrated.afterReload)
    assert.equal(migrated.roundTrip,migrated.opened)
    assert.equal(migrated.history.length,2)
    assert(migrated.sourceUnchanged && fresh.sameAsMigrated)
    assert(migrated.v2.html.offline && migrated.v2.html.earned.endsWith('1 / 7') && migrated.v2.html.reset===migrated.opened)
    for(const d of [migrated.v1,migrated.v2,fresh.chosen]){
      const ck=d.check??fresh.check
      assert(ck.sameHash && ck.sameBytes && ck.sameConfig)
      assert.equal(d.cli.humanEvidence,false)
      assert.equal(d.cli.win.score,d.doc.prototype.params.target)
      result.checks.push([id,d.doc.prototype.params.target,d.cli.standalone.sha256])
    }
    for(const key of ['v1','v2']){
      const d=migrated[key]
      const check=result.outputs[id+'-'+key]={}
      for(style of ['raw','normalized'])check[style]=hash(await makeGame(d.cli.config))
      check.rawMatchesCurrent=check.raw===d.html.sha256
      check.normalizedMatchesFrozen=check.normalized===old.samples[id][key].html.sha256
    }
  }
}finally{globalThis.fetch=saved}
const s=checked.samples,route=s.route
assert.equal(route.selectedBrief.doc.choice,'route')
assert.equal(route.selectedBrief.doc.original.text,route.text)
assert(route.check.sameHash&&route.check.sameConfig&&route.check.sameBytes)
assert.deepEqual(route.retries,['可重试 2 次','可重试 1 次','失误即败','本局结束'])
assert([route.noChoice,route.wrongChoice,route.appendedCondition].every(c=>c.exit===1))
for(const k of ['deck','short']){
  assert.equal(s[k].handoff.status,'ready')
  assert.equal(s[k].handoff.original,s[k].text)
}
for(const k of ['unselected','classic-dual','mandatory-deck','mandatory-two','mandatory-original','mandatory-grid','after-choice-edit','spoken-online','negation','both-required']){
  const r=s[k]
  for(const view of [r.before,r.after,r.hashPlay].filter(Boolean)){
    assert.equal(view.game+view.play+view.deck+view.download,0,k)
  }
  assert.equal((r.selectedBrief??r.intent).cli.exit,1)
}
result.choicePassed=true
console.log(JSON.stringify(result,null,2))
