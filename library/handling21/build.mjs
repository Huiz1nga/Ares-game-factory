import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {inventory,sha} from '../handling20/corpus.mjs'
import {select} from './extract.mjs'
import {spec} from './contract.mjs'

const url=new URL('spans.mjs',import.meta.url)
export function locate(source,hit){
  const {text}=source,{at,size,parts,words}=hit
  assert.ok(Number.isSafeInteger(at)&&at>=0&&Number.isSafeInteger(size)&&size>0&&at+size<=text.length)
  assert.equal(at,parts[0].at)
  assert.equal(at+size,parts.at(-1).at+parts.at(-1).size)
  assert.ok(!/[\r\n\u2028\u2029]/u.test(text.slice(at,at+size)))
  assert.deepEqual(parts.flatMap(p=>p.words),words)
  assert.ok(words.length>=3)
  let stop=at
  const hashed=parts.map(p=>{
    assert.ok(p.at>=stop&&p.size>0&&Number.isInteger(p.at)&&Number.isInteger(p.size))
    const str=text.slice(p.at,p.at+p.size)
    let next=0
    for(const w of p.words){
      const idx=str.indexOf(w,next)
      assert.ok(typeof w==='string'&&w.length&&w.length<=24&&idx>=next)
      next=idx+w.length
    }
    stop=p.at+p.size
    return {...p,hash:sha(str)}
  })
  return {at,size,parts:hashed,fragment:sha(text.slice(at,at+size))}
}
export function build(){
  const stats={records:records.length,apps:0,readEn:0,readZh:0,matchedEn:0,matchedZh:0,pairedOnly:0,eligible:0,
    raw:0,blocked:0,conflicts:0,excluded:0,distinct:0,bilingual:0,proposed:0,direct:0,partial:0,byType:{}}
  const apps=new Set(),keys=new Set(),rows=[],samples=[]
  for(const {record:r,raw,sources} of inventory()){
    assert.ok(!apps.has(r.steamId));apps.add(r.steamId)
    stats.apps++;stats.readEn+=+raw[0];stats.readZh+=+raw[1]
    if(!sources.some(x=>x.nameCheck==='same'))continue
    stats.eligible++
    for(const s of sources)stats[s.nameCheck==='paired'?'pairedOnly':s.locale==='english'?'matchedEn':'matchedZh']++
    const {items,chosen,blocked,conflict}=select(sources)
    stats.raw+=items.length;stats.blocked+=blocked;stats.conflicts+=+conflict
    for(const x of items)locate(x.source,x.hit)
    if(!chosen)continue
    const {hit,source}=chosen
    const {at,size,type,parts}=hit
    const other=items.filter(x=>x.source.locale!==source.locale&&x.hit.type===type)
    stats.bilingual+=+(other.length>0)
    assert.equal(source.nameCheck,'same')
    const id=stamp(r)
    assert.ok(!keys.has(id));keys.add(id)
    const app=r.steamId,link='https://store.steampowered.com/app/'+app+'/'
    const retain=type!=='rising'
    const summary={locale:source.locale,url:link+'?l='+source.locale,digest:source.hash,...locate(source,hit)}
    samples.push({r,type,retain,summary,also:other.map(x=>({locale:x.source.locale,digest:x.source.hash,...locate(x.source,x.hit)}))})
    stats.distinct++
    if(!retain){stats.excluded++;continue}
    stats.proposed++
    stats[spec(type).confidence==='strong'?'direct':'partial']++
    stats.byType[type]=(stats.byType[type]||0)+1
    const alt=r.url!==link?[r.url]:[]
    rows.push([id,[app,source.locale,source.hash,type,at,size,parts.map(p=>[p.at,p.size,p.words]),...alt]])
  }
  rows.sort((a,b)=>a[1][0]-b[1][0])
  const code='// 离线构建，仅保留来源绑定、定位和核过的原词。\nexport const spans=new Map([\n'+
    rows.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n])\n'
  return {stats:{...stats,digest:sha(code)},samples,code}
}
export function verify(result){
  assert.equal(readFileSync(url,'utf8').replaceAll('\r\n','\n'),result.code,'说明或索引有变化，请先复核')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const result=build()
  if(process.argv.includes('--write')){
    assert.ok(result.stats.eligible>2900&&result.stats.proposed>0)
    writeFileSync(url,result.code,'utf8')
  }
  verify(result)
  console.log(result.stats)
}
