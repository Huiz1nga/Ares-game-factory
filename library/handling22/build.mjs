import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {records} from '../live-catalog.mjs'
import {signature} from './binding.mjs'
import {pages,digest,bind} from './source.mjs'

const file=new URL('./spans.mjs',import.meta.url)
const pin='5d4ccb32bbb2c55d923edbfe12cf79e8b97ab6dc3abacac0f9dcb55608b04fb9'
export function locations(){
  return JSON.parse(readFileSync(new URL('./locations.json',import.meta.url),'utf8'))
}
export function build(docs=locations()){
  assert.equal(digest(JSON.stringify(docs)),pin,'来源与首次逐段核验记录不同，隔离')
  assert.deepEqual(docs.map(x=>x.url),pages)
  const ready=[],omitted=[]
  for(const doc of docs){
    const r=bind(doc,records)
    if(!r||!doc.topic||!['burst','intercept'].includes(doc.kind)){
      omitted.push(doc.kind)
      continue
    }
    const id=signature(r)
    assert.ok(id&&records.filter(x=>signature(x)===id).length===1)
    const {at,size,length,paragraph,url,date,platform,digest:hash,fragment,kind,terms}=doc
    assert.ok(paragraph>0&&at>=0&&size>0&&at+size<=length)
    assert.ok(terms.length>=4&&[hash,fragment].every(x=>/^[0-9a-f]{64}$/.test(x)))
    let last=at
    for(const [pos,term] of terms){
      assert.ok(pos>=last&&pos+term.length<=at+size&&term.length>0&&term.length<=24)
      last=pos+term.length
    }
    ready.push([id,[r.steamId,kind,url,date,platform,paragraph,hash,fragment,at,size,terms]])
  }
  assert.equal(new Set(ready.map(x=>x[0])).size,ready.length)
  const source='// 公开段落索引，仅保留已核原词和出处。\nconst spans=new Map([\n'+ready.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n])\nexport function locationFor(key){\n  const row=spans.get(key)\n  return row?JSON.parse(JSON.stringify(row)):null\n}\n'
  return {source,stats:{catalog:records.length,pages:docs.length,candidates:ready.length,omitted}}
}
export function verify(result){
  assert.equal(readFileSync(file,'utf8').replaceAll('\r\n','\n'),result.source)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const result=build()
  if(process.argv.includes('--write')){
    assert.equal(result.stats.candidates,2,'产品或版本绑定变化')
    writeFileSync(file,result.source)
  }
  verify(result)
  console.log(result.stats)
}
