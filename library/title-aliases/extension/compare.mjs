// Only for local checks. Load the three public consumers twice without writing to them.
// All other imports fall through, including the shared game data and user-independent features.
import { registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { records } from '../../live-catalog.mjs'
import { extension } from './index.mjs'

const target = new URL('../index.mjs', import.meta.url)
const consumers = ['../../explore.mjs','../../../studio/forge/picker.mjs','../../../studio/forge/language.mjs']
  .map(file => new URL(file,import.meta.url).href)
async function loadPaths(suffix) {
  const [names,book,picker,speech] = await Promise.all([target.href,...consumers].map(url => import(url+suffix)))
  return {names,book,picker,speech}
}
const before = await loadPaths('')
const suffix = '?inMemory=ad'
const anchor = 'const known = new Map(['
const original = readFileSync(target,'utf8')
assert.equal(original.split(anchor).length,2,'请先复核共享入口的 known 结构')
const injection = original.replace(anchor,
  "import { extension } from './extension/index.mjs'\n"+anchor+"\n  ...extension,")
// Also exercise an optional guard at the two points where a title is about to be accepted.
const guardedEntry = consumers[2]+'?inMemory=guard'
const speechText=readFileSync(new URL(consumers[2]),'utf8')
const beforePlain='hits.push({start:at,end:at+item.key.length'
const beforeQuoted='hits.push({start,end,id:ids[0],name})'
for(const marker of [beforePlain,beforeQuoted,'const byName=new Map()'])
  assert.equal(speechText.split(marker).length,2,'请先复核口述入口')
const guardedText=speechText
  .replace('const byName=new Map()',`import {makeTailGuard} from '../../library/title-aliases/extension/tail.mjs'
const unclear=makeTailGuard(titleAliases,normalize)
const byName=new Map()`)
  .replace(beforePlain,`if(unclear(item.id,item.key,s.slice(at+item.key.length))){
      unknown.push(chunk);at+=item.key.length-1;continue
    }
    `+beforePlain)
  .replace(beforeQuoted,`if(unclear(ids[0],name,normalize(chunk.slice(cursor)))){
          unknown.push(chunk);continue
        }
        `+beforeQuoted)
const hooked = new Set()
const hook = registerHooks({
  resolve(specifier,context,next) {
    const result = next(specifier,context)
    if(result.url===target.href && context.parentURL===guardedEntry)return {...result,url:target.href+suffix}
    if (result.url===target.href && consumers.some(url=>url+suffix===context.parentURL)) {
      hooked.add(context.parentURL)
      return {...result,url:target.href+suffix}
    }
    return result
  },
  load(url,context,next) {
    if(url===guardedEntry)return {format:'module',shortCircuit:true,source:guardedText}
    if (url===target.href+suffix) return {format:'module',shortCircuit:true,source:injection}
    return next(url,context)
  }
})
let after,guarded
try {
  after = await loadPaths(suffix)
  guarded = await import(guardedEntry)
} finally { hook.deregister() }
assert.equal(hooked.size,consumers.length,'入口发生变化，需要重新确认接线')

const rows = new Map(records.map(r=>[r.id,r]))
const added = extension.flatMap(([id,[, ...names]])=>names.map(name=>({id,name})))
const hasHan = terms => terms.some(v=>/\p{Script=Han}/u.test(v))
function metrics() {
  const unique = new Set()
  let oldGaps=0, newGaps=0, changed=0, generated=0
  for (const row of records) {
    const base=before.names.titleTerms(row), extended=after.names.titleTerms(row)
    if(!hasHan(base))oldGaps++
    if(!hasHan(extended))newGaps++
    if(extended.some(k=>!base.includes(k)))changed++
    for(const k of extended) if(!base.includes(k))unique.add(k)
    const priorNames=new Set(before.names.titleAliases(row))
    generated+=after.names.titleAliases(row).filter(name=>!priorNames.has(name)).length
  }
  return {works:records.length,changed,oldGaps,newGaps,explicit:added.length,generatedIncludingExplicit:generated,newKeys:unique.size}
}
function probe({book,picker,speech},name) {
  function mention(text) {
    const {mentions,unknown}=speech.identify(text)
    return mentions.length===1 && !unknown.length && mentions[0].slot===0 ? mentions[0].id : null
  }
  return {
    book: book.search(name)[0]?.id,
    free: picker.unassigned(name)[0]?.id,
    role: picker.filterChoices(0,'',name).matches[0]?.row.id,
    quoted: mention('玩法参考《'+name+'》'),
    spoken: mention('玩法参考'+name)
  }
}
function measure(){
  const summary=metrics(), routes={}, misses=[]
  for (const {name,id} of added) {
    const a=probe(before,name), b=probe(after,name)
    for(const route of Object.keys(b)){
      const n=routes[route]??={already:0,gained:0,lost:0,after:0}
      if(a[route]===id)n.already++
      if(b[route]===id)n.after++
      if(a[route]!==id&&b[route]===id)n.gained++
      if(a[route]===id&&b[route]!==id)n.lost++
      if(b[route]!==id)misses.push({name,id,route,old:a[route],actual:b[route]})
    }
  }
  return {summary,routes,misses}
}
export {before,after,guarded,rows,added,metrics,probe,measure}
if(import.meta.main)console.log(JSON.stringify(measure(),null,2))
