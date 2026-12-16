// No production imports. Build the offline page exclusively from the sealed prompts and measured responses.
import {read,seal,cards,sha,loc} from './common.mjs'
import {writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const captured=JSON.parse(read('observations.json'))
assert.equal(captured.seal,seal)
assert.deepEqual(captured.items.map(x=>x.id),cards.map(c=>c.id))
assert.deepEqual(captured.versions,captured.endVersions)
const samples=captured.items.map(v=>{
  assert.deepEqual(v.errors,[])
  assert.deepEqual(v.blocked,[])
  assert.deepEqual(v.sources,captured.versions)
  if(v.actual){
    assert.deepEqual(v.actual.titles,v.plan.titles)
    assert.deepEqual(v.actual.keys,v.plan.keys)
    assert.ok(v.actual.paused)
  }
  return {id:v.id,reply:v.suggestion,offered:v.offered,action:v.action||'',scope:v.landed?.scope||''}
})
const matches={seal,capture:sha(JSON.stringify(captured)),samples}
const script='globalThis.intentMatches = '+JSON.stringify(matches).replaceAll('<','\\u003c')+'\n'
writeFileSync(loc('matches.js'),script)
const plain=f=>read(f).replaceAll('\r\n','\n').trim()
const js=['cards.js','matches.js','desk.js'].map(plain).join('\n;\n')
const style=plain('style.css')
const hash=s=>"'sha256-"+createHash('sha256').update(s).digest('base64')+"'"
assert.ok(!/<\/script/i.test(js))
const bundle=plain('index.html')
  .replace(/<link rel="stylesheet" href="style.css">/,()=>'<style>'+style+'</style>')
  .replace(/<script src=".*?\.js" defer><\/script>/g,'')
  .replace("script-src 'self'; style-src 'self'",'script-src '+hash(js)+'; style-src '+hash(style))
  .replace('</body>',()=>'<script>'+js+'</script></body>')
writeFileSync(loc('offline.html'),bundle)
console.log(samples.length,Buffer.byteLength(bundle),'bytes',matches.capture)
