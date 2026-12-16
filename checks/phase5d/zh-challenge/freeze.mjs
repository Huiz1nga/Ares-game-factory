// Reconstruct the alignment lock from the original local review. No label depends on the product title.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { records } from '../../../library/live-catalog.mjs'

const here = name => new URL(name,import.meta.url)
const start = name => here('../../../.local/zh-challenge/start/'+name)
const sha = value => createHash('sha256').update(value).digest('hex')
const hash = name => sha(readFileSync(start(name)))
const frozen = Object.fromEntries(['review.json','rules.mjs','extract.mjs','facts.mjs','index.mjs','build.mjs','coverage.json'].map(n=>[n,hash(n)]))
assert.equal(frozen['review.json'],'6c2d4eafcccaacfa5d82f796cd43daf449e64a04b15a4544d9d24307497683e9')
assert.equal(frozen['extract.mjs'],'8442641328208c06f5a27a0168dd24971c42799d03d01bed1d3f2310be2e7782')
assert.equal(frozen['rules.mjs'],'f3cd3b02a14e00cf0e1ab8c2adeea13564a6a305f2d2a1f3bda630ea32d1659d')
const { sourceMarks } = await import(start('extract.mjs'))
const { moves,rhythm } = await import(start('rules.mjs'))
const review = JSON.parse(readFileSync(start('review.json')))
const h = review.filter(r=>r.kind!=='pass')
const held = new Set(h.map(r=>r.id))
const catalog = new Map(records.map(r=>[r.id,r]))
const decisions=readFileSync(here('decisions.txt'),'utf8').trim().split(/\r?\n/)
assert.equal(h.length,decisions.length)
// Raw row indices select clean, disjoint controls only, never part of extraction logic.
const positives=[2,7,9,15,20,24,25,28,35,36,39,45,48,50,59,99,118,123,149,184,194,196,205,236,237,244,253,307,348,375,624,630,654,665,281]
function slot(r,j,positive=false){
  const {steamId}=catalog.get(r.id)
  const z=JSON.parse(readFileSync(here('../../../.local/semantics/schinese-'+steamId+'.json')))
  const raw=z.summary+'\n'+z.description
  let marks=sourceMarks(raw).filter(m=>m.role===r.i&&(!positive||m.name===r.code))
  assert.equal(marks[0].name,r.code)
  assert.equal((r.i?rhythm:moves)[r.code][0],r.key)
  if(positive){
    assert.ok(!held.has(r.id)&&r.kind==='pass'&&r.status==='pass')
    marks=marks.slice(0,1)
  }else{
    const [idx,names,v]=decisions[j].split(' ')
    assert.equal(+idx,j+1)
    assert.equal(marks.map(m=>m.name).join('/'),names)
    assert.equal(v.length,marks.length)
    assert.match(v,/^[DXRQ]+$/)
  }
  return {ref:sha(r.id),i:r.i,digest:z.digest,kind:r.kind,status:r.status,marks:marks.map(({name,at,size})=>[name,at,size,(r.i?rhythm:moves)[name][0]])}
}
const rows=h.map((r,j)=>slot(r,j)),controls=positives.map(k=>slot(review[k-1],k,true))
const contents=JSON.stringify({frozen,rows,controls})+'\n'
if(process.argv.includes('--create')) writeFileSync(here('lock.json'),contents,{flag:'wx'})
else assert.equal(sha(contents),sha(readFileSync(here('lock.json'))))
console.log({h:rows.length,controls:controls.length,distinctControlTexts:new Set(controls.map(c=>c.digest)).size})

