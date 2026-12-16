// Run after npm run build. No dependencies from the platform checkout.
import {readFile, readdir, lstat, mkdir, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {defaults, validate} from '../src/config.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const at = name => join(root, name)
const read = name => readFile(at(name))
const data = name => readFile(at(name), 'utf8')
const version = process.argv[2] || JSON.parse(await data('package.json')).version
assert(/^[\w][a-zA-Z0-9_.-]{0,63}$/.test(version) && !version.includes('..'), 'Invalid version')
const html = await data('work/embedded.html')
assert(/^<!doctype html>/i.test(html.trimStart()) && /<\/body>\s*<\/html>\s*$/i.test(html), 'Expected a complete HTML document')
assert(!/<script[^>]*\ssrc\s*=|<link[^>]+rel=["']stylesheet/i.test(html), 'Expected an inline game')
assert.deepEqual(validate(defaults), defaults)

// Whitelist only editable sources and their support files. Never recurse into project root.
const paths = ['package.json','package-lock.json','tools/pack.mjs','tools/host.html','tests/pack.mjs','handoff/PACK.md']
const optional = ['index.html','style.css','README.md','LICENSE','LICENSE.md','ASSETS.md','CREDITS.md','LICENSES.txt','THIRD_PARTY.md']
const top = await readdir(root)
paths.push(...optional.filter(name => top.includes(name)))
async function include(dir) {
  for (const file of await readdir(at(dir), {withFileTypes:true})) {
    const name = dir + '/' + file.name
    assert(!file.isSymbolicLink() && !file.name.startsWith('.'), 'Unexpected entry: '+name)
    if(file.isDirectory()) {
      assert(dir.startsWith('src') && /^[a-zA-Z0-9_-]+$/.test(file.name), 'Unexpected folder: '+name)
      await include(name)
    } else {
      assert(file.isFile() && /^[a-zA-Z0-9_.-]+\.(?:m?js|html|css|json|glsl|txt|svg)$/i.test(file.name), 'Review source: '+name)
      if(!paths.includes(name)) paths.push(name)
    }
  }
}
for(const dir of ['src','tests','tools']) await include(dir)
const files = {}
const blocks = []
// Deterministic POSIX ustar records, sorted relative paths and no local usernames or timestamps.
function append(name,bytes) {
  const octal = (n, width) => n.toString(8).padStart(width-1,'0')+'\0'
  assert(Buffer.byteLength(name)<100)
  const h = Buffer.alloc(512)
  h.write(name)
  for(const [at,n,width] of [[100,420,8],[108,0,8],[116,0,8],[124,bytes.length,12],[136,0,12]]) h.write(octal(n,width),at)
  h.fill(32,148,156)
  h.write('0',156)
  h.write('ustar\0',257)
  h.write('00',263)
  h.write(octal(h.reduce((sum,v)=>sum+v,0),7)+' ',148)
  blocks.push(h,bytes,Buffer.alloc((-bytes.length)&511))
}
for(const name of paths.sort()){
  assert((await lstat(at(name))).isFile(), name+' must be a regular file')
  const bytes=await read(name)
  const value=bytes.toString('utf8')
  assert(bytes.equals(Buffer.from(value)) && !value.includes('\0'), 'Expected UTF-8: '+name)
  assert(!/[A-Za-z]:[\\/]Users[\\/]|-----BEGIN (?:\w+ )?PRIVATE KEY-----|\b(?:sk-|ghp_)[A-Za-z0-9_-]{24,}/i.test(value), 'Check machine-specific content: '+name)
  files[name]=value
  append(name,bytes)
}
blocks.push(Buffer.alloc(1024))

const game_id='echo-crash'
const play={
  asset_map:{},
  game_code:html.trimEnd(),
  game_config:defaults,
  persistent_storage_config:{namespace:'zaochang.echo-crash',maxBytes:0,fields:[]},
  game_metadata:{game_id,version,title:'回声车场',aspect_ratio:'16:9',orientation:'landscape',
    responsive:true,supported_orientations:['landscape','portrait'],multiplayer_mode:'single_player',
    tags:['驾驶','碰撞','回放']},
  task_plan:{mode:'original_local',sourceRef:'zaochang#echo-crash'}
}
const full={...play,workspace:{files},workspace_url:'./workspace.tar.gz',session_version_id:game_id+'@'+version}
const packed={
  'packs/workspace.tar.gz':gzipSync(Buffer.concat(blocks),{level:9}),
  'packs/full.json.gz':gzipSync(JSON.stringify(full),{level:9}),
  'dist/play.json.gz':gzipSync(JSON.stringify(play),{level:9})
}
await Promise.all(['packs','dist'].map(name=>mkdir(at(name),{recursive:true})))
const hashes={}
for(const [name,bytes] of Object.entries(packed)) {
  await writeFile(at(name),bytes)
  hashes[name]={bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
}
console.log(JSON.stringify({version,sourceCount:paths.length,hashes},null,2))
