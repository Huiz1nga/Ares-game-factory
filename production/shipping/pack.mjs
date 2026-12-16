// Node 24. No install, network calls, native tar utility, shell or build cache.
import { readFileSync, writeFileSync, mkdirSync, lstatSync, realpathSync } from 'node:fs'
import { resolve, join, sep } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

export const filenames = ['play.json.gz', 'full.json.gz', 'workspace.tar.gz']
export const playKeys = ['asset_map', 'game_code', 'game_config', 'persistent_storage_config', 'game_metadata', 'task_plan']
const inputs = ['README.md', 'config.json', 'game.js', 'index.html', 'project.json', 'render.js', 'src/rules.mjs', 'tests/rules.test.mjs', 'tools/pack.mjs']
const here = fileURLToPath(import.meta.url)
const text = bytes => new TextDecoder('utf-8', {fatal:true}).decode(bytes).replaceAll('\r\n','\n')
const stable = value => JSON.stringify(value, null, 2) + '\n'
const zip = data => gzipSync(data, {level:9})
const unpack = bytes => JSON.parse(text(gunzipSync(bytes, {maxOutputLength:16*1024*1024})))
const has = (obj,key) => Object.hasOwn(obj,key)
function validPart(value) {
  assert.equal(typeof value,'string')
  assert.match(value, /^[a-z0-9][a-z0-9_-]{0,53}$/)
  assert(!/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(value), '保留文件名')
  return value
}
export function readWorkspace(dir) {
  const base = realpathSync(dir)
  return Object.fromEntries(inputs.map(name => {
    const src = join(base,name)
    let data
    try {
      const stat = lstatSync(src)
      assert(stat.isFile() && realpathSync(src).startsWith(base + sep), '仅允许本目录的普通文件')
      assert(stat.size < 1024*1024, '单文件过大')
      data = readFileSync(src)
    } catch (e) {
      if(name !== 'tools/pack.mjs' || e.code !== 'ENOENT')throw e
      data = readFileSync(here)
    }
    return [name,text(data)]
  }))
}
function checkFiles(files) {
  assert.deepEqual(Object.keys(files).sort(), inputs, '源码清单不匹配')
  for(const [name,body] of Object.entries(files)) {
    assert(typeof body === 'string' && body.length > 0 && Buffer.byteLength(body) < 1024*1024, name)
    // These are hygiene checks for reviewed local templates, not a sandbox for untrusted code.
    assert(!/\0|[a-z]:[\\/](?:users|windows|program files|projects|home|temp)[\\/]|\/(?:home|Users)\/[\w.-]+\/|\\{2}[\w.-]+\\[^\\]|(?:localhost|127\.0\.0\.1):\d+|-----BEGIN (?:\w+ )?PRIVATE KEY-----|(?:api[_-]?key|secret|token|password)\s*[:=]\s*["'][^"']{6,}|\b(?:sk-|ghp_)[a-zA-Z0-9_-]{20,}/i.test(body), name+' 含机器路径或疑似凭据')
  }
  assert(!/\b(?:document|window|OffscreenCanvas|HTMLElement|navigator|requestAnimationFrame)\b/.test(files['src/rules.mjs']), '规则不得依赖浏览器')
}
function inline(files) {
  const marker = '<!-- GAME_BUNDLE -->'
  const html = files['index.html'].trim()
  assert(/^<!doctype html><html><head>[\s\S]*<\/head><body>[\s\S]*<\/body><\/html>$/.test(html), '需要完整 HTML 文档')
  assert.equal(html.split(marker).length,2,'需要唯一的内联占位符')
  const rules = files['src/rules.mjs'].replace(/^export (?=(?:function|class|const|let) )/gm, '')
  const code = [rules,files['render.js'],files['game.js']].join('\n;\n')
  assert(!/<\/script|\bimport\s*\(|^\s*(?:export|import)\b/im.test(code), '只支持无依赖内联脚本')
  assert.equal((code.match(/\bwindow\.run\s*=/g)||[]).length,1,'应有唯一 window.run')
  assert(code.includes('window.gameConfig'), '入口需要读取参数')
  const document = html.replace(marker, () => '<script>\n"use strict";\n(()=>{\n'+code+'\n})();\n</script>')
  assert(!/(?:https?|file|wss?):\/\/|<(?:link|iframe|object|embed|base)\b|\b(?:href|src|srcset|action)\s*=\s*["']|@import\b|url\s*\(|\b(?:fetch|WebSocket|XMLHttpRequest|EventSource|sendBeacon|importScripts)\s*\(/i.test(document), '拒绝外部引用或联网依赖')
  return document
}
// Fixed metadata, sorted names, UTF-8 content, no user names or directory entries.
function tar(files) {
  const blocks = []
  for (const name of inputs) {
    const body = Buffer.from(files[name]), head = Buffer.alloc(512)
    const octal = (n,width) => n.toString(8).padStart(width-1,'0')+'\0'
    head.write(name,0)
    head.write(octal(0o644,8),100)
    head.write(octal(0,8),108)
    head.write(octal(0,8),116)
    head.write(octal(body.length,12),124)
    head.write(octal(0,12),136)
    head.fill(32,148,156)
    head.write('0',156)
    head.write('ustar\0',257)
    head.write('00',263)
    head.write(octal(head.reduce((n,b)=>n+b,0),7)+' ',148)
    blocks.push(head,body,Buffer.alloc((512-body.length%512)%512))
  }
  return Buffer.concat([...blocks,Buffer.alloc(1024)])
}
export function compile(files) {
  checkFiles(files)
  const project = JSON.parse(files['project.json']), config = JSON.parse(files['config.json'])
  const {game_metadata:meta,persistent_storage_config:storage,task_plan:plan,editable} = project
  const id = validPart(meta.game_id), version = validPart(meta.version)
  assert(meta.title && meta.orientation && meta.aspect_ratio && meta.multiplayer_mode && Array.isArray(meta.tags))
  assert(storage.namespace && Number.isSafeInteger(storage.maxBytes) && storage.maxBytes >= 0 && Array.isArray(storage.fields))
  assert(plan.mode && /^zaochang#/.test(plan.sourceRef))
  for (const [key,values] of Object.entries(editable)) {
    assert(has(config,key) && Array.isArray(values) && values.includes(config[key]), '可编辑参数无效 '+key)
  }
  const play = {
    asset_map:{}, game_code:inline(files), game_config:config,
    persistent_storage_config:storage, game_metadata:meta, task_plan:plan
  }
  const full = {...play, workspace:{files}, workspace_url:'./workspace.tar.gz', session_version_id:id+'@'+version}
  return {id, version, play, full, bytes:{
    'play.json.gz':zip(JSON.stringify(play)),
    'full.json.gz':zip(JSON.stringify(full)),
    'workspace.tar.gz':zip(tar(files))
  }}
}
export function fork(fullBytes,version,key,value) {
  const full = unpack(fullBytes), files = {...full.workspace.files}
  assert.deepEqual(compile(files).full,full,'full 与源码不匹配')
  const project = JSON.parse(files['project.json']), config = JSON.parse(files['config.json'])
  assert(has(project.editable,key) && project.editable[key].includes(value), '该参数或值未开放')
  assert.notEqual(config[key],value,'参数没有变化')
  assert.notEqual(version,project.game_metadata.version,'必须使用新版本号')
  project.task_plan = {mode:'original_remix',sourceRef:'zaochang#'+full.session_version_id}
  project.game_metadata.version = validPart(version)
  config[key] = value
  files['config.json'] = stable(config)
  files['project.json'] = stable(project)
  return compile(files)
}
export function publishLocal(bundle,output) {
  const base = resolve(output), id = validPart(bundle.id), version = validPart(bundle.version)
  mkdirSync(base,{recursive:true})
  const parent = join(base,id)
  try { mkdirSync(parent) } catch(e) { if(e.code!=='EEXIST')throw e }
  assert(lstatSync(parent).isDirectory() && realpathSync(parent) === join(realpathSync(base),id), '无效的作品目录')
  const dest = join(parent,version)
  // mkdir without recursive reserves a new version even if another writer races this call.
  mkdirSync(dest)
  for (const name of filenames) writeFileSync(join(dest,name),bundle.bytes[name],{flag:'wx'})
  return dest
}
if (process.argv[1] && resolve(process.argv[1]) === here) {
  const [op,src,...args] = process.argv.slice(2)
  if (op === 'build' && args.length === 1) {
    console.log(publishLocal(compile(readWorkspace(src)),args[0]))
  } else if (op === 'fork' && args.length === 4) {
    const [version,key,json,out] = args
    console.log(publishLocal(fork(readFileSync(src),version,key,JSON.parse(json)),out))
  } else {
    console.error('node pack.mjs build <workspace> <output>\nnode pack.mjs fork <full.json.gz> <version> <key> <JSON value> <output>')
    process.exitCode = 2
  }
}
