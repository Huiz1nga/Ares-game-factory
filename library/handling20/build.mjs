import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {inventory,sha,select} from './corpus.mjs'
import {contract} from './contract.mjs'
import {games} from '../../fusion/weave/components.mjs'
const path=new URL('./spans.mjs',import.meta.url)
export function locate({source,hit}){
  const {at,size,words}=hit
  assert.ok(Number.isInteger(at)&&at>=0&&Number.isInteger(size)&&size>0&&at+size<=source.text.length)
  const raw=source.text.slice(at,at+size)
  assert.ok(!raw.includes('\n')&&words.length>=3&&new Set(words).size===words.length)
  let next=0
  for(const word of words){
    const position=raw.indexOf(word,next)
    assert.ok(typeof word==='string'&&word.length>0&&word.length<=24&&position>=next,'短词必须按原顺序、大小写存在')
    next=position+word.length
  }
  return sha(raw)
}
export function collect(){
  const stats={catalog:records.length,apps:0,rawEn:0,rawZh:0,verifiedEn:0,verifiedZh:0,pairedName:0,covered:0,
    rawRelations:0,blocked:0,conflicts:0,bilingual:0,direct:0,ask:0,types:{},used:{},selected:0}
  const marks=new Set(),apps=new Set(),rules=new Set(),rows=[],samples=[]
  const inc=(obj,k)=>obj[k]=(obj[k]||0)+1
  for(const {record:r,raw,sources} of inventory()){
    assert.ok(!apps.has(r.steamId));apps.add(r.steamId)
    stats.apps++;stats.rawEn+=+raw[0];stats.rawZh+=+raw[1]
    if(!sources.length)continue
    stats.covered++
    for(const s of sources){
      if(s.locale==='english')stats.verifiedEn++
      else stats.verifiedZh++
      if(s.nameCheck==='paired')stats.pairedName++
    }
    const {all,selected,blocked,conflict}=select(sources)
    stats.rawRelations+=all.length;stats.blocked+=blocked;stats.conflicts+=+conflict
    for(const p of all)locate(p)
    if(!selected)continue
    const {hit,source}=selected,{type,at,size,words}=hit
    const c=contract(type)
    const [engine,pattern]=c.scene.split('.')
    assert.ok(games[engine]?.variants[pattern])
    const also=all.filter(x=>x.source.locale!==source.locale&&x.hit.type===type)
    if(also.length)stats.bilingual++
    const rule=(source.locale==='english'?'en':'zh')+'.control20.'+type+'.'+source.hash.slice(0,12)
    const mark=stamp(r)
    assert.ok(!rules.has(rule)&&!marks.has(mark))
    const app=r.steamId
    const other=r.url==='https://store.steampowered.com/app/'+app+'/'?[]:[r.url]
    // 不向浏览器分发本地说明、标题或附件。
    marks.add(mark);rules.add(rule)
    rows.push([mark,[app,source.locale,source.hash,type,at,size,words,...other]])
    if(c.direct)stats.direct++
    else stats.ask++
    inc(stats.types,type);inc(stats.used,source.locale)
    samples.push({r,rule,source,hit,fragment:locate(selected),also:also.map(p=>({
      locale:p.source.locale,hash:p.source.hash,fragment:locate(p),...p.hit}))})
  }
  stats.selected=samples.length
  rows.sort((a,b)=>a[1][0]-b[1][0])
  const code='// Generated offline. Only original, position-checked control terms.\nexport const spans=new Map([\n'+
    rows.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n])\n'
  return {code,stats:{...stats,indexHash:sha(code)},samples}
}
export function verify(build){
  assert.ok(readFileSync(path,'utf8').replaceAll('\r\n','\n')===build.code,'来源、索引或目录标记变化，先核对再重建。')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const build=collect()
  if(process.argv.includes('--write')){
    assert.ok(build.stats.covered>=2900&&build.stats.selected>0,'缺少本地说明，不生成空表')
    writeFileSync(path,build.code,'utf8')
  }
  verify(build)
  console.log(build.stats)
}
