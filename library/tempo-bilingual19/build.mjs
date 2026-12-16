import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {corpus,digest,count} from './corpus.mjs'
import {resolve} from './select.mjs'
import {describe} from './contract.mjs'
import {stamp} from '../actions/binding.mjs'
import {games,tempos,response} from '../../fusion/weave/components.mjs'

const here=name=>new URL('./'+name,import.meta.url)
const hashFiles=()=>digest(['extract','contract','select','corpus']
  .map(v=>digest(readFileSync(here(v+'.mjs'),'utf8').replaceAll('\r\n','\n'))).join('\n'))
const inc=(table,k,n=1)=>table[k]=(table[k]||0)+n
export function position(source,hit){
  const {at,size,words}=hit
  assert.ok(Number.isSafeInteger(at)&&at>=0&&Number.isSafeInteger(size)&&size>0&&at+size<=source.text.length)
  const p=source.text.slice(at,at+size)
  assert.ok(!p.includes('\n')&&words.length>=2&&new Set(words).size===words.length)
  let from=0
  for(const word of words){
    assert.ok(typeof word==='string'&&word.length>0&&word.length<=26)
    const pos=p.indexOf(word,from)
    assert.ok(pos>=from,'必须是原文按顺序出现的短词')
    from=pos+word.length
  }
  return digest(p)
}
export function collect(){
  const rows=[],seen=new Set(),bindings=new Set(),rules=new Set(),cases=[],near=[]
  const stats={catalog:count,appRecords:0,withSources:0,raw:{},verified:{},names:{},fold:{},
    languageHits:0,duplicateLocales:0,contradictions:0,products:0,selected:{},levels:{},byType:{},keys:{},
    grammarHash:hashFiles()}
  for(const {record:r,sources,raw,fold} of corpus()){
    const id=r.steamId
    assert.ok(!seen.has(id),'应用号重复')
    seen.add(id)
    const binding=stamp(r)
    assert.ok(!bindings.has(binding),'目录标识冲突')
    bindings.add(binding)
    stats.appRecords++
    for(const [key,value] of Object.entries(raw))if(value)inc(stats.raw,key)
    if(!sources.length)continue
    stats.withSources++
    const group=stats.fold[fold]??={products:0,selected:0}
    group.products++
    for(const s of sources){inc(stats.verified,s.locale);inc(stats.names,s.locale+'.'+s.nameCheck)}
    const {selected,all,suppressed}=resolve(sources)
    stats.languageHits+=all.length
    stats.contradictions+=suppressed.size
    if(all.length>1&&new Set(all.map(x=>x.source.locale)).size>1)stats.duplicateLocales++
    for(const {source,hit} of all)position(source,hit)
    if(!selected){
      // 只供一次人工复读的近似说法，绝不反馈给选择器。
      if(fold==='review'&&near.length<18)for(const s of sources){
        const m=s.text.match(/格挡|闪避|蓄力|连按|惯性|按住|鼓点|节拍|战术暂停|时机|快速反应|\b(?:dodge|tap|hold to|parry|quick reflexes|pause|timing|inertia|momentum|to the beat)\b/iu)
        if(m){
          near.push({app:id,locale:s.locale,at:m.index,size:m[0].length,word:m[0],digest:s.digest})
          break
        }
      }
      continue
    }
    const {source,hit}=selected,{locale,digest:hash}=source
    const {type,at,size,words}=hit
    const alt=r.url==='https://store.steampowered.com/app/'+id+'/'?null:r.url
    const spec=describe(type),[engine,pattern]=spec.scene.split('.')
    assert.ok(games[engine]?.variants[pattern]&&tempos[spec.tempo]&&response[spec.feel])
    const rule=(locale==='schinese'?'zh':'en')+'.beat19.'+type+'.'+hash.slice(0,12)
    assert.ok(!rules.has(rule));rules.add(rule)
    rows.push([binding,[id,locale,hash,type,at,size,words,...(alt?[alt]:[])]])
    inc(stats.selected,locale);inc(stats.levels,spec.confidence);inc(stats.byType,type)
    inc(stats.keys,spec.feel+'.'+spec.tempo)
    group.selected++
    cases.push({record:r,fold,hit,rule,source,fragment:position(source,hit),
      parallel:all.filter(x=>x.source.locale!==locale&&x.hit.type===type)
        .map(x=>({locale:x.source.locale,digest:x.source.digest,at:x.hit.at,size:x.hit.size,
          words:x.hit.words,fragment:position(x.source,x.hit)}))})
  }
  stats.products=rows.length
  rows.sort((a,b)=>a[1][0]-b[1][0])
  const code='// Offline verified offsets and literal cues. One entry per product.\nexport const spans=new Map([\n'+rows.map(r=>'  '+JSON.stringify(r)).join(',\n')+'\n])\n'
  return {code,stats:{...stats,spansHash:digest(code)},cases,near}
}
export function verify(build){
  assert.ok(readFileSync(here('spans.mjs'),'utf8').replaceAll('\r\n','\n')===build.code,
    '语言、身份、指纹、偏移或选项不一致。请复查，默认不重写。')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const build=collect()
  if(process.argv.includes('--write')){
    assert.ok(build.stats.verified.english>=2900&&build.stats.verified.schinese>=2900&&build.stats.products>0,
      '本机资料明显不全，拒绝覆盖')
    writeFileSync(here('spans.mjs'),build.code,'utf8')
  }
  verify(build)
  console.log(JSON.stringify(build.stats,null,2))
}
