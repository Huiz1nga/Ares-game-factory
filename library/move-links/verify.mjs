import assert from 'node:assert/strict'
import {rows,read,hash,load,sha,count,write} from './pool.mjs'
import {operations} from './operations.mjs'
import {links} from './locations.mjs'
import {find} from './extract.mjs'
import {movesFor as locate} from './index.mjs'
import {explicitLink} from './policy.mjs'
const b=load('batch.json')
const {pool,frame}=rows()
assert.equal(b.store,frame.store)
for(const [file,sum] of Object.entries(b.version))assert.equal(sha(read(file)),sum)
assert.equal(sha(read('locations.mjs')),b.output)
const retained=[],used=[],marked=[]
for(const x of pool){
 const v=locate(x.r)[0]
 if(!links.has(x.id)){assert.ok(!v);continue}
 assert.ok(v)
 const h=find(x.data).hit
 const d=x.data[v.store.locale]
 const [a,c]=v.store.evidence
 assert.equal(d.digest,v.store.digest)
 assert.equal(d.identity,v.store.identity)
 assert.equal(v.key,operations[h.code][0])
 assert.deepEqual([a.at,a.size,c.at,c.size],[h.at,h.size,h.to,h.len])
 assert.ok(a.at>=0&&a.size>0&&c.at>=a.at+a.size&&c.at+c.size<=d.text.length)
 assert.equal(v.source,'https://store.steampowered.com/app/'+x.id+'/?l='+d.locale)
 assert.equal(v.decision,'confirm')
 assert.ok(!v.proof&&v.requiresConfirmation&&v.confidence==='partial')
 assert.deepEqual(locate({...x.r,title:x.r.title+'??'}),[])
 assert.deepEqual(locate({...x.r,en:x.r.en+'//'}),[])
 assert.deepEqual(locate({...x.r,aliases:['changed',...x.r.aliases||[]]}),[])
 const old=b.classification.find(row=>row.tag===x.tag.slice(0,24))
 assert.ok(old&&old.key===v.key)
 const e=explicitLink(d.text,a,c)
 if(e){
  retained.push([d.digest,[e.code,e.at,e.size]])
  marked.push(old)
 }
 used.push(x)
}
assert.equal(used.length,links.size)
assert.equal(new Set(retained.map(x=>x[0])).size,retained.length)
const src='// Digest -> explicit connector category and location. No ratings.\nexport const bridges=new Map([\n'+retained.sort().map(v=>JSON.stringify(v)).join(',\n')+'\n])'
if(process.argv[2]==='--create-links')write('bridges.mjs',src)
assert.equal(read('bridges.mjs'),src)
const {movesFor}=await import('./public.mjs')
for(const x of used){
 const v=movesFor(x.r)
 const expected=marked.some(item=>item.tag===x.tag.slice(0,24))
 assert.equal(v.length,Number(expected))
 if(v.length){
  const [a,m,c]=v[0].store.evidence
  assert.ok(a.at+a.size<=m.at&&m.at+m.size<=c.at)
  assert.equal(v[0].decision,'confirm')
  const original=v[0].store.evidence[0].size
  v[0].store.evidence[0].size=0
  assert.equal(movesFor(x.r)[0].store.evidence[0].size,original)
 }
}
const usable=new Set(marked.map(x=>x.tag))
const extra={locations:used.length,public:marked.length,types:count(marked,x=>x.kind),byBranch:count(marked,x=>x.key),
 byConnector:count(retained,x=>x[1][0]),tags:[...usable].sort(),hash:sha(src)}
if(process.argv[2]==='--create-links')write('projection.json',JSON.stringify(extra,null,2))
assert.deepEqual(load('projection.json'),extra)
const {tags,...summary}=extra
console.log(summary)
