// Freeze aggregate frame & hashes only. Never import tests, fixed prompts, reviews or evaluation splits.
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {records} from '../live-catalog.mjs'
import {profiles,describe,label} from '../../fusion/weave/catalog.mjs'
import {actionsFor} from '../actions/index.mjs'
import assert from 'node:assert/strict'
export const cache = f=>new URL('../../.local/grounding/'+f,import.meta.url)
export const local = f=>new URL(f,import.meta.url)
export const hash = x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
export const read = file=>JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,''))
export const once = (file,x)=>writeFileSync(file,JSON.stringify(x)+'\n',{flag:'wx'})
export const anon = id=>hash('zc-e-v1-record|'+id).slice(0,24)
export const byToken = new Map(records.map(r=>[anon(r.id),r]))
const roleSource = (x,i)=>{
  if(x.mode==='dossier') return 'dossier'
  if(i===0 && x.rule?.startsWith('actions.'))return x.store?'actionsStore':'actionsArchive'
  if(i===1) return x.measurement ? (x.look==='spectrum'?'screen':'mixed') : 'visualTags'
  if(i===2) return x.extractor==='handling'?(x.store?'inputStore':'inputArchive'):(x.store?'tempoStore':'tempoTags')
  if(x.store) return 'store'
  if(x.rule?.startsWith('genre.'))return 'genre'
  if(x.rule?.startsWith('signals.'))return 'signals'
  return 'tags'
}
function pack(x,i) {
  if(!x)return null
  return {key:x.key,source:roleSource(x,i),rule:x.rule??'',decision:x.proof?.decision||'unknown',
    issue:x.proof?.issue||'',confidence:x.confidence||'unknown',fingerprint:hash(x),
    target:hash([label(x,i),describe(x,i),x.grade||null]),store:x.store?
      {digest:x.store.digest,evidence:x.store.evidence}:null,
    archive:x.archive||null,measurement:x.measurement?{count:x.measurement.count,digest:x.measurement.digest,grade:x.grade}:null}
}
export function snapshot(){
  assert.equal(records.length,profiles.length)
  assert.equal(byToken.size,records.length)
  const output={}
  let matches=0,firsts=0
  for (const p of profiles){
    const k=anon(p.id), r=byToken.get(k)
    assert.ok(r&&!output[k])
    const actions=actionsFor(r)
    const hits=p.available[0].filter(v=>v.rule?.startsWith('actions.')&&actions.some(a=>a.rule===v.rule && a.engine===v.engine&&a.pattern===v.pattern))
    matches+=hits.length
    if(hits.includes(p.available[0][0]))firsts++
    output[k]=p.available.map((vs,i)=>({count:vs.length,first:pack(vs[0],i),all:hash(vs)}))
  }
  const roles=[0,1,2].map(i=>{
    const items=Object.values(output).map(row=>row[i])
    return {present:items.filter(v=>v.first).length,pass:items.filter(v=>v.first?.decision==='pass').length,candidates:items.reduce((n,v)=>n+v.count,0)}
  })
  const source=hash(records), digest=hash(output)
  return {summary:{population:records.length,source,digest,roles,matches,firsts},output}
}
export function freeze(name){
  assert.ok(['before','after'].includes(name))
  assert.ok(!existsSync(cache(name+'.json')),'Already frozen')
  const data=snapshot()
  if(name==='before')assert.equal(data.summary.matches,0,'Already connected, do not synthesize a pre-integration frame')
  else {
    assert.ok(data.summary.matches>0&&data.summary.firsts>0,'Wait for actions integration')
    assert.equal(data.summary.source,read(cache('before.json')).summary.source,'Underlying catalog changed')
  }
  once(cache(name+'.json'),data)
  console.log(JSON.stringify(data.summary))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv[2]==='--baseline')freeze('before')
  else console.log(snapshot().summary)
}
