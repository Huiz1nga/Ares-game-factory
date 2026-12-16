// The hint and contrast patch follows the independent recipient retest.
// Verify which bytes changed since the full discovery rehearsal.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
const sha=b=>createHash('sha256').update(b).digest('hex')
const checked=[]
for(const edition of ['18b','18d']){
  const base='.local/weave/archives/'+edition,dir=join(base,'造场-离线创作套件')
  const receipt=JSON.parse(read(join(base,'receipt.json'),'utf8'))
  const manifest=read(join(dir,'SHA256SUMS.txt'),'utf8').trim().split(/\r?\n/)
  assert.equal(manifest.length+1,receipt.files)
  assert(receipt.extractMatch)
  const map=new Map()
  for(const line of manifest){
    const [,hash,file]=line.match(/^([0-9a-f]{64})  (.+)$/)
    assert.ok(!file.includes('..')&&!file.includes(':')&&!file.startsWith('/')&&!map.has(file))
    assert.equal(hash,sha(read(join(dir,file))),file)
    map.set(file,hash)
  }
  checked.push({dir,map,receipt})
}
const [a,b]=checked
const changed=[...a.map].filter(([k,hash])=>b.map.get(k)!==hash).map(([k])=>k)
assert.equal(a.map.size,b.map.size)
assert.deepEqual(changed,['editor.html'])
const before="(pack.discarded?'接力点不匹配，已从头开始。':'')+'只按设置重建，原稿不变。离开前请下载改版。'"
const after="pack.hasPoint?'有接力进度，可在本页续玩。下载不转发收到的进度。':(pack.discarded?'接力点不匹配，已从头开始。':'')+'按设置重建，原稿不变。离开前请下载改版。'"
const old=read(join(a.dir,'editor.html'),'utf8'),current=read(join(b.dir,'editor.html'),'utf8')
assert.equal(old.split(before).length,2)
const patched=old.replace(before,after)
  .replace('background:var(--accent,#c2f491);color:#101925;border-color:transparent','background:var(--accent);color:var(--accentink);border-color:transparent')
  .replace('flex-shrink:0;accent-color:#91d459','flex-shrink:0;accent-color:var(--accent)')
assert.ok(patched===current)
const result={internal:true,humanEvidence:false,archives:[a.receipt,b.receipt],checksumsVerifiedEach:a.map.size,identicalFiles:b.map.size-changed.length,
  changedExcludingManifest:changed,before,after,onlyHintAndThemeColorsChanged:true}
write('.local/p18/kit-comparison.json',JSON.stringify(result,null,2)+'\n')
console.log('OK two archives,',result.identicalFiles,'unchanged content files, plus editor hint, two theme colors and checksum list')
