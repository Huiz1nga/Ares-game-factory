// Offline build. Only the browser facts and compact provenance are written.
// No raw images, screenshots, store text or local file paths are embedded.
import assert from 'node:assert/strict'
import {existsSync, readFileSync, writeFileSync, renameSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {records} from '../live-catalog.mjs'
import {acceptsName, digest, directory, endpoint, frameName, nameKey, products} from './source.mjs'
import {measure} from './measure.mjs'

const file = name => new URL(name, import.meta.url)
const load = name => {
  const path = new URL(name, directory)
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null
}
const count = (map, key) => { map[key] = (map[key] || 0) + 1 }
const hash = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value)
const time = value => typeof value === 'string' && Number.isFinite(Date.parse(value))
const metadataStates = ['ready','identity','no-public-screen','unavailable','unverified-path']
const rejected = /^(?:unavailable-\d{3}|duplicate-frame|unexpected-size-or-mode|not-small-jpeg|decode-failure|blank|size-limit)$/
const prefix = 'https://shared.akamai.steamstatic.com/store_item_assets/'

export function checkMeta(record, meta, context) {
  assert.equal(meta.id, record.steamId)
  assert.equal(meta.country, context.country)
  assert.ok(hash(meta.responseDigest) && time(meta.at))
  assert.ok(metadataStates.includes(meta.state))
  if (meta.state !== 'ready') return
  assert.ok(hash(meta.key) && acceptsName(record, meta.key), 'Store title must match the catalog')
  assert.ok(Number.isSafeInteger(meta.count) && meta.count > 0)
  assert.equal(meta.frames.length, Math.min(3,meta.count))
  const used = new Set()
  let ordinal = -1
  for (const frame of meta.frames) {
    assert.ok(frameName(meta.id, frame.file) && /\.jpg(?:\?|$)/.test(frame.file), 'Invalid thumbnail')
    const key = frame.file.split('?')[0]
    assert.ok(!used.has(key) && Number.isSafeInteger(frame.ordinal) && frame.ordinal > ordinal)
    ordinal = frame.ordinal
    used.add(key)
  }
}

export function checkSample(meta, row, index = 0) {
  const frame = meta.frames[index]
  assert.equal(meta.state,'ready')
  assert.equal(row.id,meta.id)
  assert.equal(row.version,1)
  assert.ok(time(row.at))
  assert.equal(row.key,meta.key)
  assert.equal(row.ordinal,frame.ordinal)
  const url = prefix + frame.file.replace('.jpg','.116x65.jpg')
  assert.equal(row.sourceHash,digest(url))
  if (row.state !== 'measured') {
    assert.match(row.state,rejected)
    return null
  }
  assert.ok(hash(row.sha) && Number.isSafeInteger(row.bytes) && row.bytes >= 400 && row.bytes <= 131072)
  return measure(row.stats)
}

function distribution(values) {
  const order = values.toSorted((a,b)=>a-b)
  return Object.fromEntries([0,10,25,50,75,90,100].map(p => ['p'+p,order[Math.round((order.length-1)*p/100)]]))
}

export function collect() {
  const context = load('context.json')
  assert.ok(context, 'No local statistics. The browser facts and node --test work without this private cache.')
  assert.equal(context.host,'shared.akamai.steamstatic.com')
  assert.equal(context.size,'116x65')
  assert.equal(context.language,'english')
  assert.match(context.country,/^[A-Z]{2}$/)
  assert.equal(new Set(records.map(r=>r.id)).size,records.length)
  assert.equal(new Set(products.map(r=>r.steamId)).size,products.length)
  const rows = [], evidence = [], skipped = [], batches = [], batchIndex = new Map(), seen = new Set()
  const metadata = {}, samples = {}, dimensions = {}, nameMatches = {}
  let bytes = 0, keptPixels = 0, trimmed = 0, first, last
  for (const record of products) {
    const id = record.steamId
    const meta = load('metadata/'+id+'.json')
    count(metadata,meta?.state ?? 'absent')
    if (!meta) { skipped.push([id,'missing-metadata']); continue }
    checkMeta(record,meta,context)
    if (!batchIndex.has(meta.responseDigest)) {
      batchIndex.set(meta.responseDigest,batches.length)
      batches.push([meta.at,meta.responseDigest])
    }
    if (meta.state !== 'ready') { skipped.push([id,meta.state]); continue }
    const row = load('measurements/'+id+'.json')
    count(samples,row?.state ?? 'absent')
    if (!row) { skipped.push([id,'missing-statistics']); continue }
    const output = checkSample(meta,row)
    if (!output) { skipped.push([id,row.state]); continue }
    assert.ok(!seen.has(row.sha),'Duplicate image digest')
    seen.add(row.sha)
    const field = [record.title,record.en].findIndex(title => digest(nameKey(title)) === meta.key)
    count(nameMatches, ['title','en'][field] || 'alias')
    if (!first || row.at < first) first = row.at
    if (!last || row.at > last) last = row.at
    const {colors, light, chroma, contrast, temperature} = output
    const {width,height,n,edge} = row.stats
    bytes += row.bytes
    keptPixels += n
    if (edge[0] || edge[1]) trimmed++
    count(dimensions,width+'x'+height)
    rows.push([record.id,id,colors,light,chroma,contrast,temperature,row.sha])
    evidence.push([id,meta.key,batchIndex.get(meta.responseDigest),row.ordinal,row.sourceHash,width,height,row.bytes,...edge,meta.count])
  }
  assert.ok(rows.length)
  assert.equal(rows.length+skipped.length,products.length)
  const stats = {
    catalog:records.length, steam:products.length, noSteamID:records.length-products.length, metadata, samples,
    screens:rows.length, covers:0, nameMatches, uniqueDigests:seen.size, uniqueTriples:new Set(rows.map(r=>r[2].join(''))).size,
    repeatedSwatch:rows.filter(r=>new Set(r[2]).size<3).length, first, last, bytes, keptPixels, trimmed, dimensions,
    range:Object.fromEntries(['light','chroma','contrast','temperature'].map((k,i)=>[k,distribution(rows.map(r=>r[i+3]))]))
  }
  const facts = '// Generated by build.mjs from one verified all-ages Steam screenshot per app.\n' +
    '// [catalogId, appid, colors, light, chroma, contrast, temperature, sha256(JPEG)]\n' +
    'export const rows = [\n' + rows.map(v=>JSON.stringify(v)).join(',\n') + '\n]\n'
  const proof = {
    endpoint, context, selection:'screenshots.all_ages_screenshots / first valid ordinal / 116x65 thumbnail',
    batches, columns:['appid','normalizedNameSHA256','batchIndex','ordinal','URLSHA256','width','height','bytes','excludedLeftRight','excludedTopBottom','offeredFrames'],
    evidence, skipped
  }
  // Provenance is useful for auditing but is never imported into the browser.
  const manifest = JSON.stringify(proof)+'\n'
  const summary = JSON.stringify({...stats,factsSHA256:digest(facts),manifestSHA256:digest(manifest)},null,2)+'\n'
  return {stats, files:{'facts.mjs':facts,'manifest.json':manifest,'summary.json':summary}}
}
function main() {
  const {stats, files} = collect()
  if (process.argv.includes('--save') && process.argv.includes('--verify')) throw Error('Choose one build mode')
  for (const [name,content] of Object.entries(files)) {
    if (process.argv.includes('--save')) {
      writeFileSync(file(name+'.tmp'),content,'utf8')
      renameSync(file(name+'.tmp'),file(name))
    }
    if (process.argv.includes('--verify')) assert.ok(
      readFileSync(file(name),'utf8').replaceAll('\r\n','\n') === content, 'Rebuilt '+name+' differs')
  }
  console.log(JSON.stringify(stats,null,2))
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main()
