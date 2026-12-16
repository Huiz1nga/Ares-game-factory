// Local-only audit. Never import the fetcher or evaluate store prose.
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { records } from '../live-catalog.mjs'
import { facts } from '../semantics/facts.mjs'
import { lexicon, extract } from '../semantics/extract.mjs'

const dir = new URL('../../.local/semantics/',import.meta.url)
const validation = JSON.parse(readFileSync(new URL('../semantics/validation.json',import.meta.url),'utf8'))
const hex = raw => createHash('sha256').update(raw).digest('hex')
const key = value => String(value || '').normalize('NFKD').toLowerCase().replace(/[\p{P}\p{S}\s\u0300-\u036f]/gu,'')
const toKey = s => key(String(s || '').replace(/[®™©]/g,''))
const products = records.filter(r => Number.isSafeInteger(r.steamId) && r.steamId>0)
const files = readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile() && /^english-[1-9]\d*\.json$/.test(f.name))
const codeNames = Object.keys(lexicon).sort()
const zero = () => Object.fromEntries(codeNames.map(code=>[code,0]))
const bad = {}
function check(ok,category) {
  if (!ok) bad[category]=(bad[category]||0)+1
  return Boolean(ok)
}
const stats = { total:products.length, identity:0, matched:0, absent:0, rejected:0, noEvidence:0 }
const freq = zero()
const hits=[]
const lineRe = /[.?!;|:\r\n]/
const byId = new Map(products.map(record=>[record.steamId,record]))
check(byId.size===products.length,'duplicateProduct')
check(facts.size===validation.matched,'indexSize')
const fileIds = new Set(files.map(f=>Number(f.name.slice(8,-5))))
check(fileIds.size===files.length, 'duplicateFile')
const detail={files:files.length,sha256:0,knownTitles:0,indexDigests:0,checkedSpans:0,summarySpans:0,descriptionSpans:0}
for (const entry of files.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)) {
  const id=Number(entry.name.slice(8,-5))
  const record=byId.get(id)
  if (!check(record,'unexpectedFile')) continue
  const item=JSON.parse(readFileSync(new URL(entry.name,dir),'utf8'))
  if (!check(item.id===id && item.lang==='english','metadata') ||
      !check(['name','summary','description','digest'].every(k=>typeof item[k]==='string'),'fieldType')) continue
  const digest=hex([item.name,item.summary,item.description].join('\n'))
  if (!check(digest===item.digest,'sourceHash')) continue
  detail.sha256++
  const fact=facts.get(id)
  const name=toKey(item.name)
  const sameProduct=Boolean(name) && [record.en,record.title,...(record.aliases||[])].some(value=>toKey(value)===name)
  if (!sameProduct) {
    stats.rejected++
    check(!fact,'unverifiedIdentityIndexed')
    continue
  }
  detail.knownTitles++
  stats.identity++
  const current=extract(item)
  if (!Object.keys(current).length) {
    stats.noEvidence++
    check(!fact,'emptyIndexed')
    continue
  }
  if (!check(fact,'missingFact')) continue
  stats.matched++
  if (!check(fact.hash===digest,'indexHash')) continue
  detail.indexDigests++
  check(isDeepStrictEqual(fact.hits,current),'extractMismatch')
  const text=item.summary+'\n'+item.description
  for (const [code,span] of Object.entries(fact.hits)) {
    if (!check(Object.hasOwn(lexicon,code),'code') ||
        !check(Array.isArray(span)&&span.length===2&&span.every(Number.isSafeInteger),'shape')) continue
    const [at,len]=span
    if (!check(at>=0 && len>0 && at+len<=text.length &&
        (at>item.summary.length || at+len<=item.summary.length),'outOfRange')) continue
    let left=at,right=at+len
    while(left>0 && !lineRe.test(text[left-1])) left--
    while(right<text.length && !lineRe.test(text[right])) right++
    const clause=text.slice(left,right)
    // Check the complete original clause, including both word boundaries.
    const match=lexicon[code].exec(clause)
    if (!check(clause.length<=800 && match && match.index+left===at &&
        match[0].length===len && match[0]===text.slice(at,at+len),'spanOrBoundary')) continue
    detail.checkedSpans++
    if (at<item.summary.length) detail.summarySpans++
    else detail.descriptionSpans++
    freq[code]++
    hits.push({code,item,span})
  }
}
for (const id of byId.keys()) if (!fileIds.has(id)) stats.absent++
for (const id of facts.keys()) check(fileIds.has(id)&&byId.has(id),'orphanFact')
for (const [field,n] of Object.entries(stats)) check(validation[field]===n,'counts.'+field)
check(isDeepStrictEqual(validation.freq,freq),'frequency')
const checked={...stats,...detail,classes:codeNames.length,bad,
  indexSha256:hex(readFileSync(new URL('../semantics/facts.mjs',import.meta.url))),
  rulesSha256:hex(readFileSync(new URL('../semantics/extract.mjs',import.meta.url)))}
if (Object.keys(bad).length) throw new Error('Source verification failed '+JSON.stringify(checked))
export { checked,hits,freq,codeNames,zero }
