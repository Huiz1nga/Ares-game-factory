import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstatSync, readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {join, posix} from 'node:path'
import {pathToFileURL} from 'node:url'

const index = new URL('../references/asset-index.json', import.meta.url)
const policy = {rights: 'unverified', automaticCrossProjectReuse: false, export: false}
const kinds = {
  model: ['glb','gltf'], environment: ['hdr','exr'], buffer: ['bin'],
  image: ['jpg','jpeg','webp','png','avif','svg','ktx2'],
  audio: ['mp3','wav','ogg','m4a','flac'], font: ['woff','woff2','ttf','otf']
}
const kind = path => Object.keys(kinds).find(k => kinds[k].includes(posix.extname(path).slice(1).toLowerCase()))
const safePath = path => typeof path === 'string' && path.split('/').every(p => /^[a-z0-9_][a-z0-9_.-]*$/i.test(p))
const isNotice = path => /(?:^|\/)(?:licenses\/[^/]+|[^/]*(?:credits|licen[cs]e|ofl|notice|attribution)[^/]*)\.(?:md|txt)$/i.test(path)
const isNote = path => isNotice(path) || path === 'card-dushen/assets/manifest.json'

function modelInfo(bytes, path) {
  let json = bytes
  if (path.endsWith('.glb')) {
    assert(bytes.length >= 20 && bytes.readUInt32LE() === 0x46546c67 && bytes.readUInt32LE(4) === 2 &&
      bytes.readUInt32LE(8) === bytes.length && bytes.readUInt32LE(16) === 0x4e4f534a, 'Invalid GLB header')
    const end = 20 + bytes.readUInt32LE(12)
    assert(end <= bytes.length, 'Invalid GLB JSON length')
    json = bytes.subarray(20, end)
  }
  const doc = JSON.parse(json.toString('utf8'))
  assert(doc.asset?.version === '2.0', 'Expected glTF 2.0')
  const counts = Object.fromEntries(['nodes','meshes','materials','skins','images'].map(k => [k, doc[k]?.length ?? 0]))
  const clips = (doc.animations ?? []).map((a,i) => /^[\w.-]{1,60}$/.test(a.name ?? '') ? a.name : 'clip-' + i)
  const required = (doc.extensionsRequired ?? []).filter(x => /^[A-Za-z0-9_]{1,80}$/.test(x))
  const dependencies = [...(doc.buffers ?? []), ...(doc.images ?? [])].map(x => x.uri)
    .filter(s => s && !s.startsWith('data:'))
  assert(dependencies.every(safePath), 'Review model dependencies outside simple relative paths')
  return {...counts, clips, required, dependencies}
}

function* walk(root, prefix = '') {
  for (const name of readdirSync(join(root,prefix)).sort()) {
    const path = prefix ? prefix + '/' + name : name
    const stat = lstatSync(join(root,path))
    assert(!stat.isSymbolicLink(), 'Symlinks are unsupported in the public build')
    if (stat.isDirectory()) yield* walk(root,path)
    else if (stat.isFile()) yield path
  }
}

function totals(assets) {
  const byKind = {}
  for (const {kind, paths} of assets) {
    const row = byKind[kind] ??= {files: 0, unique: 0}
    row.files += paths.length
    row.unique++
  }
  return {files: assets.reduce((n,a) => n + a.paths.length,0), unique: assets.length, byKind}
}

export function scan(root) {
  const catalog = JSON.parse(readFileSync(new URL('../references/catalog.json', import.meta.url),'utf8'))
  const expected = catalog.games.map(g => g.slug).sort()
  assert(expected.length > 0 && expected.every(s => /^[a-z0-9-]+$/.test(s)), 'Invalid catalog')
  const dirs = readdirSync(root,{withFileTypes:true}).filter(d => d.isDirectory()).map(d => d.name).sort()
  assert(JSON.stringify(dirs) === JSON.stringify(expected), 'Public games and catalog must match')
  const games = [], byHash = new Map()
  for (const slug of expected) {
    const notes = []
    for (const file of walk(join(root,slug))) {
      const path = slug + '/' + file
      if (isNote(path)) notes.push(path)
      const type = kind(path)
      if (!type) continue
      assert(safePath(path), 'Review unsupported asset filename')
      const bytes = readFileSync(join(root,path))
      const sha256 = createHash('sha256').update(bytes).digest('hex')
      if (!byHash.has(sha256)) {
        const row = {sha256,bytes: bytes.length,kind:type,paths:[]}
        if (type === 'model') row.model = modelInfo(bytes,path.toLowerCase())
        byHash.set(sha256,row)
      }
      byHash.get(sha256).paths.push(path)
    }
    games.push({slug,notes})
  }
  const assets = [...byHash.values()]
  return validate({schema:1,policy,games,stats:totals(assets),assets})
}

export function validate(db) {
  assert.equal(db.schema, 1)
  assert.deepEqual(db.policy, policy)
  const games = new Set(), hashes = new Set(), paths = new Set()
  for (const {slug,notes} of db.games) {
    assert(/^[a-z0-9-]+$/.test(slug) && !games.has(slug), 'Invalid game ID')
    games.add(slug)
    assert(notes.every(p => safePath(p) && p.startsWith(slug + '/') && isNote(p)), 'Invalid notice')
  }
  assert(games.size && db.assets.length, 'Empty inventory')
  for (const row of db.assets) {
    assert(/^[a-f0-9]{64}$/.test(row.sha256) && !hashes.has(row.sha256), 'Invalid or duplicate digest')
    hashes.add(row.sha256)
    assert(Number.isSafeInteger(row.bytes) && row.bytes > 0 && row.paths.length, 'Invalid asset')
    for (const p of row.paths) {
      assert(safePath(p) && games.has(p.split('/')[0]) && kind(p) === row.kind && !paths.has(p), 'Invalid asset path')
      paths.add(p)
    }
    if (row.kind === 'model') {
      const m = row.model
      for (const k of ['nodes','meshes','materials','skins','images']) assert(Number.isSafeInteger(m[k]) && m[k] >= 0)
      assert(m.clips.every(x => /^[\w.-]{1,60}$/.test(x)) && m.required.every(x => /^\w{1,80}$/.test(x)))
    }
  }
  for (const row of db.assets.filter(a => a.kind === 'model')) {
    for (const p of row.paths) for (const dep of row.model.dependencies) {
      assert(safePath(dep) && paths.has(posix.join(posix.dirname(p), dep)), 'Missing or unsafe glTF sidecar')
    }
  }
  assert.deepEqual(db.stats, totals(db.assets))
  return db
}

// Tags describe the matched file, not every asset in the same game.
const tags = [
  [/\/cars\//, '汽车 赛车 跑车 车辆 玩具车 car'],
  [/\/parts\//, '汽车配件 赛车零件'], [/\/wheel_/, '车轮 轮毂'], [/\/v8_/, '发动机 引擎'],
  [/\/alpine-crags/, '滑雪 雪山 雪道 山景 单板 ski'],
  [/\/hero_heavy_mech\./, '机甲 机器人 mech'], [/\/enemy_crawler\./, '爬虫 怪物'],
  [/\/dutch_ship_large_01\.gltf$/, '船 帆船 航海 海船 boat sail'],
  [/\/(?:hivemind|skyline)_ship\./, '飞船 太空船'], [/drone\./, '无人机'],
  [/boulder_01\.gltf$/, '岩石 石头'], [/\/casino_/, '赌场 扑克 牌桌'],
  [/\/.*idle\.glb$/, '角色 待机'], [/\/.*\.hdr$/, '环境光 天空 环境贴图'],
  [/\.(mp3|wav|ogg)$/, '音效 音频'], [/\.(jpg|png|webp)$/, '图片 贴图'],
  [/\.(glb|gltf)$/, '模型'], [/\.woff2?$/, '字体']
]

export function find(db, text) {
  const terms = text.toLowerCase().trim().split(/\s+/)
  assert(terms[0], 'Expected non-empty search terms')
  const result = []
  for (const row of db.assets) {
    const names = row.paths.join(' ').toLowerCase()
    const words = tags.filter(([pattern]) => pattern.test(names)).map(([,v]) => v).join(' ')
    const extra = row.model?.clips.length ? '动画 ' + row.model.clips.join(' ').toLowerCase() : ''
    const haystack = [names,words,extra,row.sha256,row.kind].join(' ')
    if (!terms.every(t => haystack.includes(t))) continue
    const rank = terms.reduce((n,t) => n + (words.split(' ').includes(t) ? 3 : 0),0) + (row.model ? 1 : 0)
    result.push({rank,row})
  }
  result.sort((a,b) => b.rank - a.rank)
  return result.map(x => x.row)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [cmd,...args] = process.argv.slice(2)
  try {
    assert((cmd === 'find' && args.length) || (cmd === 'check' && args.length <= 1) || (cmd === 'refresh' && args.length === 1),
      'Usage: find QUERY | check [GAMES_DIR] | refresh GAMES_DIR')
    const db = cmd === 'refresh' ? scan(args[0]) : validate(JSON.parse(readFileSync(index,'utf8')))
    if (cmd === 'refresh') writeFileSync(index,JSON.stringify(db,null,2) + '\n')
    if (cmd === 'check' && args.length) {
      assert(JSON.stringify(db) === JSON.stringify(scan(args[0])), 'Asset inventory drift. Review changes before refreshing.')
    }
    if (cmd === 'find') {
      const hits = find(db,args.join(' '))
      const games = new Set(hits.flatMap(a => a.paths.map(p => p.split('/')[0])))
      console.log(JSON.stringify({policy:db.policy,count:hits.length,games:db.games.filter(g => games.has(g.slug)),hits},null,2))
    } else {
      console.log(JSON.stringify({action:cmd,sourceChecked: Boolean(args.length),games:db.games.length,...db.stats}))
    }
  } catch (err) {
    console.error(err.code === 'ERR_ASSERTION' ? err.message : 'Asset inventory error: ' + (err.code ?? err.name))
    process.exitCode = 1
  }
}
