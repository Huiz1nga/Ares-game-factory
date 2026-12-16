import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {study,topics,designBrief} from '../../production/forge/study.mjs'
test('研究配方都有方向、版本、可查验条件。建议与实装互不混写',()=>{
  const all=topics.flatMap(study)
  const file=new URL('../../research/opensource/recipes.json',import.meta.url)
  const cards=JSON.parse(readFileSync(file,'utf8'))
  assert.deepEqual(new Set(all.map(r=>r.id)),new Set(cards.map(r=>r.id)))
  for(const row of all){
    assert.match(row.source,/blob\/[0-9a-f]{40}\//)
    assert.ok(row.suggested&&row.observed&&row.check&&row.license)
    assert.equal(row.assetScope,'no-import')
    if(row.state==='proposal')assert.ok(!row.local&&!row.path)
    else assert.ok(row.local&&existsSync(new URL('../../'+row.path,import.meta.url)))
  }
  assert.equal(study('fly').find(x=>x.id==='air-control').state,'proposal')
  assert.equal(study('harvest').find(x=>x.id==='process').state,'logic-only')
  assert.throws(()=>study('__proto__'))
  const notes=topics.flatMap(track=>designBrief(track).candidates)
  assert.equal(new Set(notes.map(x=>x.id)).size,6)
  assert.deepEqual(new Set(notes.map(x=>x.engine)),new Set(['Unity','UE5']))
  assert.ok(notes.every(r=>r.origin.includes(r.version)&&r.acceptance&&r.appliesWhen&&r.units&&r.webProposal&&r.state==='proposal'))
})
