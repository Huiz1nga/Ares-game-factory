// Optional offline source pass. For each verified article, store only detected concepts,
// offsets and hashes. A product number joins sources and never decides an outcome.
import {readFileSync,existsSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {signals} from './signals.mjs'
import {binding} from './binding.mjs'
const sha=s=>createHash('sha256').update(s).digest('hex')
const urls=name=>new URL(name,import.meta.url)
const rows=[], hits={}, sources={verified:0,unavailable:0,notMatched:0,missingStore:0}
for(const r of records){
  const app=r.steamId
  if(!Number.isSafeInteger(app)||app<=0){sources.missingStore++;continue}
  const f=urls('../../.local/semantics/english-'+app+'.json')
  if(!existsSync(f)){sources.unavailable++;continue}
  const item=JSON.parse(readFileSync(f,'utf8'))
  if(!matches(r,item)||item.lang!=='english'||item.digest!==sha([item.name,item.summary,item.description].join('\n'))){
    sources.notMatched++
    continue
  }
  sources.verified++
  const summary=signals(item.summary), refs=[]
  for(const [k,[at,size]] of Object.entries(summary))refs.push([k,at,size])
  // Long prose may describe optional features. It may prompt a question but
  // cannot trigger a rejection. Restrict body hits to specific referents.
  const body=signals(item.description)
  for (const k of ['account','profile','narrative','training','manual','pilot','walk','jumping','choices','urban','optional']) {
    if(!body[k]||summary[k])continue
    const [at,size]=body[k]
    refs.push([k,item.summary.length+1+at,size])
  }
  // Bind an ambiguous level cue to its profile or scoreboard context.
  // Do not carry the account reading over to character growth elsewhere.
  for(const m of item.description.matchAll(/\b(?:profile|player stats|player statistics|account stats|user stats|leaderboard|account progression|player progression)\b/gi)){
    const window=item.description.slice(m.index,m.index+180)
    if(/\b(?:levels?|xp|experience|progress)\b/i.test(window)&&/\b(?:achievements?|rank(?:ing)?|games played|statistics|stats|badges?|season pass)\b/i.test(window)){
      refs.push(['progressPanel',item.summary.length+1+m.index,window.length])
      break
    }
  }
  if(!refs.some(([k])=>!['narrative','training','manual','pilot','walk','jumping','choices','urban','optional','conditional','schedule','population'].includes(k))) continue
  for(const [code,at,n] of refs) {
    assert.ok(at>=0&&n>0&&at+n<=item.summary.length+1+item.description.length)
    hits[code]=(hits[code]||0)+1
  }
  rows.push([app,[binding(r),item.digest,item.summary.length,refs]])
}
rows.sort((a,b)=>a[0]-b[0])
const out='// Auto-generated from verified public summaries. Only source linkage, concepts and numeric spans.\nexport const references = new Map([\n'+rows.map(v=>JSON.stringify(v)).join(',\n')+'\n])\n'
const audit={...sources,matched:rows.length,hits,digest:sha(out)}
if(process.argv.includes('--save')){
  assert.ok(sources.verified&&rows.length)
  writeFileSync(urls('sources.mjs'),out,{flag:'w'})
  writeFileSync(urls('sources.json'),JSON.stringify(audit,null,2)+'\n',{flag:'w'})
}else{
  assert.equal(readFileSync(urls('sources.mjs'),'utf8').replaceAll('\r\n','\n'),out)
  assert.deepEqual(JSON.parse(readFileSync(urls('sources.json'))),audit)
}
console.log(audit)
