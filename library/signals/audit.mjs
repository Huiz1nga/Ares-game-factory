// Standalone catalogue audit. No imports from user sessions, profiles or evaluation sets.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { records } from '../live-catalog.mjs'
import { inspect } from './index.mjs'

const base = ['drive','jump','fly','survive','traverse','circuit','story','workshop','tactics']
const future = ['pulse','duel','collect','deck']
const feels = ['flow','snap','weight']
const patterns = ['sweep','switch','pulse']
const rows = records.map(record => ({record,...inspect(record)}))
const count = (items,predicate) => items.filter(predicate).length
const hasSummary = row => Boolean(row.record.summary?.trim())
const hasPlay = row => row.play.length > 0
const hasTouch = row => row.touch.length > 0
const by = (names,fn) => Object.fromEntries(names.map(name => [name,fn(name)]))
const corePlay = row => row.play.filter(item => base.includes(item.engine))
const futurePlay = row => row.play.filter(item => future.includes(item.engine))

// Each row is counted at most once per selector. Confidence refers to its best match.
function coverage(items,choose) {
  const sets = items.map(choose)
  const any = count(sets,x=>x.length>0)
  const strong = count(sets,x=>x.some(item=>item.confidence==='strong'))
  return { any, strong, partialOnly:any-strong, none:items.length-any,
    multiple:count(sets,x=>x.length>1), percent:Number((100*any/items.length).toFixed(2)) }
}
function roleSummary(items) {
  return {
    records:items.length,
    play:coverage(items,row=>row.play),
    touch:coverage(items,row=>row.touch),
    both:count(items,row=>hasPlay(row) && hasTouch(row)),
    neither:count(items,row=>!hasPlay(row) && !hasTouch(row))
  }
}
function classes(slot,key,names) {
  return by(names,name=>{
    const votes = rows.flatMap(row=>row[slot].filter(item=>item[key]===name))
    const strong = count(votes,v=>v.confidence==='strong')
    const stats = {
      any:votes.length, strong, partial:votes.length-strong,
      first:count(rows,row=>row[slot][0]?.[key]===name)
    }
    if (slot==='play') stats.patterns=by(patterns,p=>count(votes,v=>v.pattern===p))
    return stats
  })
}
const byEngine = classes('play','engine',[...base,...future])
const byFeel = classes('touch','feel',feels)
const report = {
  ...roleSummary(rows),
  baseNine:coverage(rows,corePlay),
  futureFour:coverage(rows,futurePlay),
  futureOnly:count(rows,row=>futurePlay(row).length && !corePlay(row).length),
  baseAndTouch:count(rows,row=>corePlay(row).length && hasTouch(row)),
  strongBoth:count(rows,row=>row.play[0]?.confidence==='strong' && row.touch[0]?.confidence==='strong'),
  byEngine,byFeel,
  noSummary:roleSummary(rows.filter(row=>!hasSummary(row))),
  withSummary:roleSummary(rows.filter(hasSummary)),
  byOrigin:by([...new Set(records.map(r=>r.origin))],origin=>roleSummary(rows.filter(row=>row.record.origin===origin)))
}
assert.equal(report.play.any,report.baseNine.any+report.futureOnly)
assert.equal(report.play.any+report.touch.any-report.both+report.neither,rows.length)
assert.equal(report.play.any,Object.values(byEngine).reduce((n,x)=>n+x.first,0))
assert.equal(report.touch.any,Object.values(byFeel).reduce((n,x)=>n+x.first,0))

// Seeded sampling operates on completed predictions only. No title, ID, index,
// popularity or profile lookup. Small strata may have fewer than two examples.
const seed = 2026121502
let state = seed
function pick(source,limit,append) {
  const pool = source.slice()
  while (pool.length && limit > 0) {
    limit--
    state = state*48271 % 2147483647
    const position = Math.floor((state/2147483647)*pool.length)
    append(pool.splice(position,1)[0])
  }
}
const sample = []
function show(row,slot,stratum,match) {
  const r = row.record
  const perspective = (r.art || []).filter(tag=>/^(?:俯视(?:角|射击|视角)?|等角视角|(?:第[一三]人称)(?:射击|视角)?|侧视|侧面视角|横向滚屏|横版|top[- ]down|third[- ]person|first[- ]person)$/iu.test(tag))
  sample.push({
    number:sample.length+1, slot, stratum, confidence:match?.confidence ?? null, cues:match?.cues ?? [],
    genre:r.genre, tags:r.play, perspective, ...(r.summary?{summary:r.summary}:{})
  })
}
for (const [slot,key,names] of [['play','engine',[...base,...future]],['touch','feel',feels]]) {
  for (const name of names) for (const level of ['strong','partial']) {
    const predictions = rows.flatMap(row=>row[slot].filter(item=>item[key]===name && item.confidence===level).map(item=>({row,item})))
    pick(predictions,2,({row,item})=>show(row,slot,name,item))
  }
  for (const prose of [true,false]) {
    pick(rows.filter(row=>!row[slot].length && hasSummary(row)===prose),3,row=>show(row,slot,'none'))
  }
}
const samples = {seed, sample}
const args = process.argv.slice(2)
assert.ok(args.length<=1 && (!args.length || ['--write','--verify','--sample'].includes(args[0])),
  'Usage: node library/signals/audit.mjs [--write|--verify|--sample]')
for (const [file,material] of [['distribution.json',report],['sample.json',samples]]) {
  const location = new URL(file,import.meta.url)
  if (args[0]==='--write') writeFileSync(location,JSON.stringify(material,null,2)+'\n','utf8')
  if (args[0]==='--verify') assert.deepEqual(JSON.parse(readFileSync(location,'utf8')),material)
}
if (args[0]==='--sample') {
  for (const s of sample) console.log(s.number, s.slot, s.stratum, s.confidence ?? '-', s.cues.join('+'),
    '|',s.genre,s.tags.join(' '),s.perspective.join(' '),s.summary ?? '')
} else if (args[0]) {
  console.log(args[0],{records:rows.length,play:report.play,touch:report.touch,both:report.both,sample:sample.length})
} else console.log(JSON.stringify(report,null,2))
