import {readFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {groups,items,engineNames} from './catalog.mjs'
import {context,rank,find,landing} from './lookup.js'
const root=import.meta.url
const file=path=>new URL(path,root)
const read=path=>readFileSync(file(path),'utf8')
const manifest=JSON.parse(read('manifest.json'))
const standard=manifest.normal,mini=manifest.compact
assert.equal(groups.length,5)
assert.equal(new Set(items.map(c=>c.id)).size,28)
assert.equal(items.length,28)
assert.equal(manifest.files.length,11)
assert.equal(standard.length,12)
assert.equal(mini.length,6)
for(const {file:path,sha256,bytes} of manifest.files){
  const url=file(path)
  assert.ok(url.href.startsWith(file('../').href))
  assert.ok(/^\.\.\/(prototypes|constraints|modulators|loops|horizons)\/(lab|play\/[a-z]+)\.html$/.test(path))
  assert.equal(statSync(url).size,bytes)
  assert.equal(createHash('sha256').update(readFileSync(url)).digest('hex'),sha256)
  assert.ok(!/\b(?:src|href)=|url\((?!#)|@import|\b(fetch|WebSocket|XMLHttpRequest|import)\b/i.test(read(path)))
}
let valid=0
for(const compact of [false,true]){
  const names=compact?mini:standard
  const html=read(names[0])
  assert.match(html,/这是另一个实验，没有自动改动你的游戏/)
  assert.match(html,/default-src 'none'/)
  assert.doesNotMatch(html,/\b(?:src|action)\s*=\s*["']https?:|\b(fetch|WebSocket|XMLHttpRequest|postMessage|localStorage|sessionStorage|eval)\b|window\.opener|document\.cookie|https?:\/\//i)
  const paths=new Set()
  for(const c of items){
    assert.deepEqual(c.choices.length,2)
    assert.equal(c.results.length,2)
    assert.notEqual(c.results[0],c.results[1])
    assert.ok(c.why&&c.step&&c.prompt)
    for(const key of c.keys){
      const [engine,p,...rest]=key.split('/')
      assert.ok(engineNames[engine]&&(!p||['sweep','switch','pulse'].includes(p))&&!rest.length,key)
    }
    const l=landing(c,compact),m=manifest.entries.find(i=>i.id===c.id)
    assert.equal(m.tab,c.tab)
    assert.ok(l.hint.includes(c.tab))
    assert.equal(l.file,compact?m.bookFile:m.singleFile)
    for(const path of new Set([l.file,m.bookFile])){
      assert.ok(names.includes(path))
      paths.add(path)
      const resolved=new URL(path,file(names[0]+'?engine=construct&pattern=pulse'))
      assert.equal(resolved.protocol,'file:')
      assert.equal(resolved.search,'')
      assert.equal(resolved.hash,'')
      assert.equal(resolved.href,file(path).href)
      assert.ok(statSync(resolved).isFile())
      valid++
    }
    assert.ok(find({text:c.tab,action:c.action,decision:c.decision,effect:c.effect},{}).some(x=>x.id===c.id))
  }
  assert.deepEqual(paths,new Set(names.slice(1)))
}
const expectations={
 'construct/pulse':'pool','construct/sweep':'span','expedition/sweep':'dive','jump/pulse':'leap',
 'dispatch/switch':'box','dispatch/pulse':'harbor','deduce/switch':'ledger','deck/pulse':'queue',
 'pulse/sweep':'sustain','pulse/pulse':'beat','sport/switch':'spin','logic/pulse':'snow',
 'idle/switch':'press','story/switch':'courier','drive/switch':'drift','workshop/switch':'pay'
}
for(const [pair,id] of Object.entries(expectations)){
  const [engine,pattern]=pair.split('/')
  const query=context('?engine='+engine+'&pattern='+pattern)
  assert.equal(find({},query)[0].id,id,pair)
}
const normalize=q=>context('?'+q)
assert.deepEqual(normalize('engine=jump&engine=construct&pattern=sweep'),{engine:'',pattern:'sweep'})
assert.deepEqual(normalize('engine=__proto__&pattern=oops'),{engine:'',pattern:''})
assert.deepEqual(normalize('engine=%20JUMP%20&pattern=sWiTcH'),{engine:'jump',pattern:'switch'})
assert.deepEqual(find({},normalize('pattern=switch')),items)
assert.deepEqual(find({},normalize('engine=fly&pattern=sweep')),items)
assert.deepEqual(find({text:'<script> javascript:alert(1)'},{}),[])
assert.equal(find({text:'离台 跳跃'},{}).length,1)
assert.equal(find({text:'离台 跳跃'},{}).at(0).id,'leap')
let cases=0,matched=0
for(const engine of Object.keys(engineNames))for(const pattern of ['sweep','switch','pulse','']){
  const ctx={engine,pattern},list=find({},ctx)
  const ranks=list.map(c=>rank(c,ctx))
  assert.deepEqual(ranks,[...ranks].sort((a,b)=>b-a))
  assert.deepEqual(new Set(list),new Set(items))
  if(ranks[0])matched++
  cases++
}
console.log(JSON.stringify({slices:items.length,originalBooklets:groups.length,singlePages:manifest.files.length-groups.length,checkedRelativeLinks:valid,standardFiles:standard.length,compactFiles:mini.length,engineQueries:cases,withPriority:matched,withoutPriority:cases-matched,explicitTopCases:Object.keys(expectations).length,independentHtml:manifest.files.length},null,2))
