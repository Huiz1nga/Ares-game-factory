// 仅使用内部合成输入，测试中重建创作室的设计单，不接触个人存档。
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {unlink,rmdir} from 'node:fs/promises'
import {makePlan,resolve} from '../../../studio/model.mjs'
import {chooseGame} from '../../choice.mjs'
import {createVersion,editVersion,restoreVersion,exportStandalone} from '../../deck/delivery.mjs'
import {loadAtlas} from '../atlas.mjs'
import {verifyEdition} from '../edition.mjs'
import {makeName,runDirectory,verify} from '../archive.mjs'
import {parseJSON} from '../input.mjs'
import {build} from '../pipeline.mjs'

const atlas=await loadAtlas()
const tool=fileURLToPath(new URL('../harness.mjs',import.meta.url))
const gridPath=fileURLToPath(new URL('../examples/edition-grid.json',import.meta.url))
const grid=JSON.parse(readFileSync(gridPath))
const cli=(args,input)=>spawnSync(process.execPath,[tool,...args],{input,encoding:'utf8',windowsHide:true})
const check=doc=>verifyEdition(doc,atlas)
const packet=(text,picks=[])=>({text,picks})
const alternative=packet('我想选航道，控制速度。也想组牌，选路线，送3单。')
const a=packet('想做一条水墨邮路，边走边改一副牌，投递五封信。高风阻，失误即结束。')
const b=packet('我还没想好，选航道控速度穿过三个光环，或者组牌送三件快递。先做其中一个，薄荷绿，允许重选一次。')
function brief(input,edit={}) {
  const {text,picks}=input
  const references=picks.map(p=>{
    const {game:g,moment:m}=resolve(atlas.games,p)
    return {...p,title:g.title,year:g.year,source:g.url,aspect:m.kind,label:m.label,
      mapping:m.tag==='unsupported'?null:m.tag,scope:m.tag==='unsupported'?'design-only':'prototype-option'}
  })
  const {engine,params,applied,conflicts,questions,gaps}=makePlan(input,atlas.games,atlas.compile)
  return {format:'zaochang/reference-brief/1',intent:text,picks,references,
    sourceCount:new Set(picks.map(p=>p.gameId)).size,
    prototype:{engine,params:{...params,...edit},applied,conflicts,questions,gaps}}
}
function deck(original,choice=null) {
  const picked=chooseGame(original,choice)
  assert.equal(picked.plan?.status,'ready')
  return {format:'zaochang/deck-brief/1',original,choice,version:createVersion(picked.input)}
}
async function rejectMutations(doc,mutations) {
  for(const change of mutations){
    const copy=structuredClone(doc)
    change(copy)
    await assert.rejects(check(copy),Error,String(change))
  }
}
function evidence(result,engine,target){
  assert.equal(result.status,'ready')
  assert.equal(result.mode,'selected')
  assert.equal(result.humanEvidence,false)
  assert.equal(result.config.engine,engine)
  assert.equal(result.config.params.target,target)
  assert.equal(result.proof.win.final.score,target)
  assert.equal(result.proof.win.final.status,'won')
  assert.deepEqual(result.proof.losses.map(t=>t.final.status),['lost','lost'])
  assert.match(result.standalone.sha256,/^[a-f0-9]{64}$/)
  assert.ok(result.standalone.bytes>1000)
  assert.doesNotMatch(JSON.stringify(result),/"(?:original|draft|picks|history|intent|applied|html|text)":/)
}

test('三类设计单都核验所选 7 个目标，不采用 run 自动试改，首版与旧证据一致',async()=>{
  for(const [text,engine,initial,automatic] of [
    [grid.intent,'grid',3,5],
    ['按订单采摘水果，手动发货，完成5笔订单。','garden',5,3],
    ['选航线，控制速度，穿过3个光环。','route',3,5]
  ]){
    const input=packet(text)
    const prev=build({...input,synthetic:true},atlas).items[0]
    const first=await check(brief(input))
    const selected=await check(brief(input,{target:7}))
    evidence(first,engine,initial)
    evidence(selected,engine,7)
    assert.equal(first.sha256,prev.base.sha256)
    assert.equal(selected.initialParams.target,initial)
    assert.equal(prev.edit.variant.config.params.target,automatic)
    assert.notEqual(selected.sha256,prev.edit.variant.sha256)
    assert.notEqual(selected.standalone.sha256,first.standalone.sha256)
    assert.equal(selected.version,null)
    assert.equal(JSON.stringify(selected).includes(text),false)
  }
})

test('原话锁定、参考排除、连胜与容错、伪引擎和假说明均不能被改版绕过',async()=>{
  await rejectMutations(grid,[
    d=>d.prototype.engine='route',d=>d.prototype.params.target=99,d=>d.prototype.params.target='7',
    d=>d.prototype.params.chain=true,d=>delete d.prototype.params.palette,d=>d.prototype.chain=true,
    d=>d.prototype.applied=[],d=>d.prototype.conflicts.push('伪造'),
    d=>d.sourceCount=3,d=>d.intent='组牌，送3单。',d=>d.intent+='必须多人联机。',d=>d.choice='route',
    d=>d.original=packet(d.intent),d=>d.format='other',d=>d.humanEvidence=true
  ])
  await assert.rejects(check(brief(packet('走格子，必须目标3个'),{target:7})),/限制/)
  const picked=packet('配货',[
    {gameId:'E2',momentId:'E2-mint',priority:'must'},
    {gameId:'BAL',momentId:'BAL-guard',priority:'must'},
    {gameId:'F1',momentId:'F1-neon',priority:'exclude'}
  ])
  const selected=brief(picked,{target:7})
  const result=await check(selected)
  assert.equal(result.config.chain,true)
  assert.equal(result.proof.shield.final.shield,0)
  await rejectMutations(selected,[
    d=>d.references[0].label='假标签',d=>d.references[0].source='虚构来源',
    d=>d.references[0].scope='design-only',d=>d.references[2].mapping='mint',
    d=>d.picks[1].priority='prefer',d=>d.prototype.params.palette='dusk',
    d=>d.prototype.params.forgiving=false
  ])
  await assert.rejects(check(brief(packet('配货',[picked.picks[2]]),{palette:'neon'})),/限制/)
})

test('航线二选一复算原话和参考，未选、错选、拼接和部分交付均退回',async()=>{
  const route=chooseGame(alternative,'route')
  const doc={...brief(route.input,{target:7}),original:alternative,choice:'route'}
  const result=await check(doc)
  evidence(result,'route',7)
  assert.equal(result.choice,'route')
  await rejectMutations(doc,[
    d=>d.original.text+='必须联机。',d=>d.choice='deck',d=>d.choice=null,
    d=>delete d.choice,d=>delete d.original,d=>d.intent='选航线',
    d=>d.original.picks=[{gameId:'F1',momentId:'F1-neon',priority:'prefer'}],
    d=>d.original=packet(d.intent)
  ])
  await assert.rejects(check(brief(alternative)))
  await assert.rejects(check(brief(packet('组牌，送3单。'))))
})

test('明确组牌与确认组牌的首版、改版、恢复版均与交付器逐字节摘要一致',async()=>{
  for(const [original,choice,patch,target] of [[a,null,{pace:'calm'},5],[b,'deck',{forgiving:false},3]]){
    const doc=deck(original,choice)
    const edit=editVersion(doc.version,patch)
    const restored=restoreVersion(edit,'v1')
    const versions=[]
    for(const version of [doc.version,edit,restored]){
      const raw=JSON.stringify({...doc,version})
      assert.throws(()=>parseJSON(Buffer.from(raw)),/层级/)
      const result=await check(parseJSON(Buffer.from(raw),12))
      evidence(result,'deck',target)
      assert.equal(result.version,version.id)
      assert.equal(result.choice,choice)
      assert.equal(result.source,'unverified')
      assert.equal(result.versionDigest,version.digest)
      assert.equal(result.standalone.sha256,exportStandalone(version).sha256)
      assert.equal(JSON.stringify(result).includes(original.text),false)
      assert.equal(JSON.stringify(result).includes(version.draft.text),false)
      versions.push(result.standalone.sha256)
    }
    assert.notEqual(versions[0],versions[1])
    assert.equal(versions[0],versions[2])
  }
})

test('组牌错选、伪原稿、失效历史、改动证明、偷换草稿与联机要求均拒绝',async()=>{
  const doc=deck(b,'deck')
  doc.version=editVersion(doc.version,{forgiving:false})
  await rejectMutations(doc,[
    d=>delete d.choice,d=>d.choice='route',d=>d.choice=null,d=>d.original.text+='必须联机。',
    d=>d.original=alternative,d=>d.original.picks=[{gameId:'G3',momentId:'G3-mint',priority:'prefer'}],
    d=>d.version.draft.text+='霓虹',d=>d.version.history[0].params.target=7,
    d=>d.version.history[1].patch.forgiving=true,d=>d.version.params.target=7,
    d=>d.version.digest='0'.repeat(64),d=>d.version.proof.win.state.coins++,
    d=>d.version.proof.losses[1].actions.pop(),d=>d.version.id='v9',d=>d.version=deck(a).version,
    d=>d.version.history.push({op:'restore',source:'v999'}),d=>d.extra=true
  ])
  const direct=deck(a)
  await rejectMutations(direct,[d=>d.choice='deck',d=>d.original.text+='必须让两台手机实时联机，共用一副牌，同步结算，单人版不要。'])
})

test('CLI 支持设计单路径、管道和两种格式，错误不回显原稿，不创建新封存',()=>{
  const fromPath=cli(['edition',gridPath,'--atlas'])
  assert.equal(fromPath.status,0,fromPath.stderr)
  const selected=JSON.parse(fromPath.stdout)
  evidence(selected,'grid',7)
  assert.equal(selected.source,'unverified')
  const doc=deck(b,'deck')
  const args=['edition','-','--atlas']
  const record=cli(args,JSON.stringify(doc))
  assert.equal(record.status,0,record.stderr)
  evidence(JSON.parse(record.stdout),'deck',3)
  assert.ok(!record.stdout.includes(b.text))
  const bad=structuredClone(doc)
  bad.version.params.palette='neon'
  for(const [flags,raw] of [
    [args,JSON.stringify(bad)],[args,JSON.stringify({...grid,prototype:{...grid.prototype,engine:'garden'}})],
    [args,JSON.stringify(doc).replace('"target":3','"target":7,"target":3')],
    [args,'['.repeat(13)+']'.repeat(13)],[args,' '.repeat(262145)],
    [['edition','-'],JSON.stringify(grid)],[[...args,'--name','xyz'],JSON.stringify(grid)]
  ]){
    const result=cli(flags,raw)
    assert.notEqual(result.status,0)
    assert.equal(result.stdout,'')
    assert.ok(!result.stderr.includes(b.text)&&!result.stderr.includes(grid.intent))
    assert.ok(JSON.parse(result.stderr).error)
  }
})

test('历史 run 仍只按意图封存，明确区分未知来源与真人，保留 verify 复核',async t=>{
  const name=makeName()
  const child=cli(['run',gridPath,'--atlas','--name',name])
  assert.equal(child.status,0,child.stderr)
  t.after(async()=>{
    for(const file of ['input.json','report.json','manifest.json'])await unlink(join(runDirectory(name),file))
    await rmdir(runDirectory(name))
  })
  const summary=JSON.parse(child.stdout)
  assert.equal(summary.mode,'intent-recompile')
  assert.equal(summary.humanEvidence,false)
  assert.match(summary.notice,/自动试改/)
  assert.equal(summary.items[0].source,'unverified')
  assert.equal(summary.items[0].config.params.target,3)
  const {report}=await verify(name,summary.seal,atlas)
  assert.equal(report.items[0].edit.variant.config.params.target,5)
})
