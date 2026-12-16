#!/usr/bin/env node
// Rebuilds the six-event editor without a source archive or bundler.
// The player is a reviewed play.json.gz. Everything else is local, immutable
// editor markup plus the binary assets named in assets.json.
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs'
import {resolve, dirname, relative} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'

const here = dirname(fileURLToPath(import.meta.url))
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const usage = 'usage: node build.mjs [inputPlayer] [output.html]'
const die = message => { throw new Error(`alpine editor build: ${message}`) }
const resolveArg = (value, fallback) => resolve(value || fallback)

export function validatePlayer(bytes) {
  let player
  try { player = JSON.parse(gunzipSync(bytes).toString('utf8')) } catch { die('inputPlayer is not a valid gzip JSON player package') }
  const keys = Object.keys(player).sort()
  const expected = ['asset_map', 'game_code', 'game_config', 'game_metadata', 'persistent_storage_config', 'task_plan']
  if (JSON.stringify(keys) !== JSON.stringify(expected)) die('player package must contain exactly the six player fields')
  if (player.game_metadata?.game_id !== 'alpine-line') die('player package game_id must be alpine-line')
  if (typeof player.game_metadata?.version !== 'string' || !player.game_metadata.version) die('player package version is missing')
  if (typeof player.game_code !== 'string' || !player.game_code.includes('window.run')) die('player package lacks a runnable game_code')
  if (!player.game_config || typeof player.game_config !== 'object') die('player package lacks game_config')
  return player
}

export function build(inputPlayer, outputFile) {
  const playerPath = resolveArg(inputPlayer, resolve(here, '../../integration/alpine/versions/alpine-line/tour22-create/play.json.gz'))
  const output = resolveArg(outputFile, resolve(here, 'dist/燃雪山脊-看高光做我的比赛.html'))
  if (!existsSync(playerPath)) die(`missing inputPlayer ${relative(process.cwd(), playerPath)}`)
  const player = readFileSync(playerPath)
  validatePlayer(player)
  const assets = JSON.parse(readFileSync(resolve(here, 'assets.json'), 'utf8'))
  let html = readFileSync(resolve(here, 'editor.template.html'), 'utf8')
  if (!assets || !Array.isArray(assets.assets) || assets.assets.length !== 10) die('assets manifest is malformed')
  const replaceOnce = (needle, value) => {
    const first = html.indexOf(needle)
    if (first < 0 || html.indexOf(needle, first + needle.length) >= 0) die(`template placeholder mismatch ${needle}`)
    html = html.replace(needle, value)
  }
  replaceOnce('__PLAYER_GZIP_BASE64__', player.toString('base64'))
  for (const item of assets.assets) {
    if (!Number.isInteger(item.index) || typeof item.file !== 'string' || typeof item.mime !== 'string') die('invalid asset descriptor')
    const asset = readFileSync(resolve(here, item.file))
    if (asset.length !== item.bytes || sha256(asset) !== item.sha256) die(`asset digest mismatch ${item.file}`)
    replaceOnce(`__ASSET_${item.index}__`, asset.toString('base64'))
  }
  if (/__PLAYER_GZIP_BASE64__|__ASSET_\d+__/.test(html)) die('unfilled template placeholder')
  mkdirSync(dirname(output), {recursive: true})
  const bytes = Buffer.from(html, 'utf8')
  if (existsSync(output) && !readFileSync(output).equals(bytes)) die(`refusing to overwrite different output ${output}`)
  if (!existsSync(output)) writeFileSync(output, bytes, {flag: 'wx'})
  return {output, bytes: bytes.length, sha256: sha256(bytes), player: {version: validatePlayer(player).game_metadata.version, sha256: sha256(player)}}
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.slice(2).length > 2) die(usage)
  console.log(JSON.stringify(build(process.argv[2], process.argv[3]), null, 2))
}
