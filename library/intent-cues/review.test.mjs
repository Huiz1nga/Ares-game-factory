import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {sources} from './sources.mjs'
import {intentCues} from './index.mjs'
import {extract,normalize,describe} from './rules.mjs'
import {inspectParagraph,verifyParagraph} from './review.mjs'

const controls={
  "mix-skills": "Mix talents from multiple roles to create a new loadout.",
  "voice-input": "Use spoken words to trigger powers and pronunciation matters.",
  "vary-parameter": "Adjust the angle to shift the climate.",
  "open-route": "Players can clear barriers with machines and reveal a passage.",
  "outfit": "Train your expertise and prepare fishing gear and catch a rare fish.",
  "gather-expand": "Salvage scrap to extend a shelter.",
  "fast-answer": "A player sketches and teammates guess the phrase. The sooner the phrase is identified correctly, the more stars they get!",
  "home-furnish": "Find decorations to personalize your home.",
  "development": "Training sessions improve the squad. You must balance long term development against immediate results.",
  "scale-session": "A host creates a match, they pick a 3 player or 5 player map. The map adapts to your selection.",
  "replenish": "Forage for herbs to restore your stamina.",
  "cross-gap": "Build a bridge to span the river."
}
const weak=[
  "A physics game about seasons and climate.",
  "Co-op adventure, racing, construction and puzzle games.",
  "Collect badges to view the trailer.",
  "Combine abilities and design your future.",
  "Explore the woods. Creatures collect food to restore energy.",
  "A player draws while the others guess the word.",
  "The more points you earn, the faster the word is drawn.",
  "Collect items. A nearby settlement expands.",
  "Collect furniture to decorate our upcoming trailer.",
  "Select jobs and shape your path.",
  "Improve your team and win games.",
  "Use a microphone to chat with friends.",
  "A trailer shows a bridge. Build a bridge to span the river.",
  "If you preorder, gather timber to advance the colony.",
  "Build a bridge to span the river is only a suggestion.",
  "玩家可以搜集材料，但不能改建据点。",
  "仅预约，Collect furniture to decorate your room.",
  "Find food for thought to restore a political debate.",
  "Use experience to cross the knowledge gap.",
  "Player claims: collect food to restore stamina.",
  "No plans. Clear barriers with vehicles to reveal a path.",
  "The protagonist in the novel must collect scraps to expand a house.",
  "Our automatic system can build bridges to cross gaps.",
  "Choose a world. Team size does not change the map.",
  "I can't use my voice to cast powers and enunciation matters.",
  "Collect decorations to personalize your home, but this was removed.",
  "Break barriers to build your brand with the best equipment.",
  "Use your tools next week. Remove barriers to open routes.",
  "The host changes the map. You choose a session.",
  "Watch the crew. Find food to restore health."
]
const mutations=['No. ','Coming soon. ','A dream. ','For other games. ','The AI acts. ','If approved. ']

test('12 组独立变式，动作、条件、反馈可逐段截取，来源不随结果返回原文',async ()=>{
  for (const [code,t] of Object.entries(controls)) {
    const a=await inspectParagraph(t)
    assert.equal(a.sha256,createHash('sha256').update(normalize(t),'utf8').digest('hex'))
    assert.deepEqual(a.hits.map(x=>x.code),[code])
    assert.equal(describe(code).decision,'confirm')
    assert.ok(!JSON.stringify(a).includes(t))
    assert.ok(await verifyParagraph('  '+t.toUpperCase(),a))
    assert.equal(await verifyParagraph(t+'!',a),false)
    for (const leaf of ['action','constraint','feedback']) {
      const [i,j]=a.hits[0].spans[leaf]
      assert.ok(i>=0 && i<j && j<=a.units)
      const missing=t.slice(0,i)+' ... '+t.slice(j)
      assert.deepEqual(extract(missing),[],code+' lacks '+leaf)
    }
    a.hits[0].spans.action[0]++
    assert.equal(await verifyParagraph(t,a),false)
  }
})
test('30 条混淆反例和 72 次跨句否定、设想、非玩家、条件与宣传扰动',()=>{
  for(const s of weak) assert.deepEqual(extract(s),[],s)
  for(const t of Object.values(controls))for(const m of mutations)assert.deepEqual(extract(m+t),[],m+t)
  for(const bad of [null,{},undefined,Symbol(),true,'x'.repeat(20000)])assert.deepEqual(extract(bad),[])
})
test('11 段原始锚点的结构和 12 个规则标识，离线不伪称重验网页',()=>{
  const ids=new Set(), codes=new Set()
  for (const row of sources) {
    assert.equal(new URL(row.source.url).protocol,'https:')
    assert.match(row.sha256,/^[0-9a-f]{64}$/)
    assert.ok(!ids.has(row.id))
    ids.add(row.id)
    for (const {code,spans} of row.hits) {
      assert.ok(describe(code)?.question)
      codes.add(code)
      const intervals=Object.values(spans).sort((a,b)=>a[0]-b[0])
      assert.deepEqual(Object.keys(spans).sort(),['action','constraint','feedback'])
      let pos=0
      for (const [a,b] of intervals) {
        assert.ok(Number.isInteger(a) && Number.isInteger(b) && a>=pos && b>a && b<=row.units)
        pos=b
      }
    }
  }
  assert.equal(ids.size,11)
  assert.deepEqual(codes,new Set(Object.keys(controls)))
})
test('身份混用、缺少来源字段和返回值污染均不能改变下一次输出',()=>{
  for (const row of sources) {
    const a=intentCues(row)
    assert.equal(a.auto,false)
    assert.equal(a.decision,'confirm')
    assert.ok(a.items.every(i=>i.auto===false && i.decision==='confirm'))
    assert.ok(a.items.every(i=>!i.bridge || i.comparison==='unknown'))
    for(const k of ['id','title','steamId','en']) {
      const b={...row,[k]:String(row[k])+'X'}
      assert.equal(intentCues(b).decision,'needs_input')
    }
    a.items[0].evidence.source.url='about:blank'
    a.items[0].evidence.spans.action[0]=-1
    const e=intentCues(row).items[0].evidence
    assert.equal(e.source.url,row.source.url)
    assert.ok(e.spans.action[0]>=0)
  }
})
test('批量复查走真实 stdin，拦截身份与权限不足、坏输入及重复内容，不联网或改库',()=>{
  const {id,steamId,en}=sources[0]
  const sample={id,steamId,en,accessed:'2026-12-15',url:'https://example.invalid/game',kind:'official',
    checked:{publicText:true,rightsChecked:true,sameEdition:true,bodyOnly:true,officialOrigin:true},text:controls['cross-gap']}
  const run=(lines,args=[])=>{
    const r=spawnSync(process.execPath,[fileURLToPath(new URL('review-lines.mjs',import.meta.url)),...args],
      {input:lines.map(x=>typeof x==='string'?x:JSON.stringify(x)).join('\n'),encoding:'utf8'})
    assert.equal(r.status,0,r.stderr)
    assert.ok(!r.stdout.includes(sample.text))
    return r.stdout.trim().split('\n').map(x=>JSON.parse(x).status)
  }
  assert.deepEqual(run([sample,sample,{...sample,text:weak[0]},{...sample,en:''},{...sample,checked:{}},
    {...sample,url:'file:///foo'},'{']),['editorial_review','duplicate','needs_input','identity','needs_clearance','source_metadata','bad_input'])
  assert.deepEqual(run([sample,{...sample,url:sources[0].source.url}],['--verify']),['unknown_url','changed_or_incomplete'])
})

