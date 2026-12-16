// Scope is for offline measurement only. Never pass a scope, candidate, identity,
// title, source, ordering or product metadata to the retrieval function.
import {profiles} from '../../studio/forge/all.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {randomBytes,createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
export const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim()
export const write=(f,t)=>writeFileSync(new URL(f,import.meta.url),t+'\n',{flag:'wx'})
export const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export const load=f=>JSON.parse(read(f))
export const count=(a,fn)=>a.reduce((o,x)=>{const k=fn(x);o[k]=(o[k]||0)+1;return o},{})
const solid=x=>x==='core'||x==='part'
const rows=profiles.map(row=>{
 const raw={genre:row.genre,tags:[...row.tags]}
 const levels=row.available[0].map(v=>decisionScope(row,v).kind)
 const scope=levels.length===0?'absent':solid(levels[0])?'head':levels.some(solid)?'alternative':'weak'
 const group=hash([...new Set([raw.genre,...raw.tags].map(s=>s.normalize('NFKC').replace(/\s/g,'').toLowerCase()))].sort())
 return {raw,scope,group}
})
const stamp=hash(rows.map(r=>[r.scope,r.raw]))
const sorted=(a,b)=>a.sort<b.sort?-1:a.sort>b.sort?1:0
const build=seed=>{
 const data=rows.map(r=>({...r,side:hash([seed,r.group]).charAt(0)<'5'?'hold':'dev',sort:hash(['case',seed,r.group])}))
 const panel=['absent','weak'].flatMap(scope=>{
  const unique=new Map(data.filter(r=>r.scope===scope&&r.side==='hold').map(r=>[r.group,r]))
  return [...unique.values()].sort(sorted).slice(0,scope==='absent'?54:60)
 }).sort((a,b)=>hash(['read',a.sort]).localeCompare(hash(['read',b.sort])))
 return {data,panel,frame:{seed,stamp,method:hash(read('frame.mjs')),n:data.length,counts:count(data,r=>r.scope),split:count(data,r=>r.side+'.'+r.scope),
  selection:panel.map(r=>hash([r.raw,r.scope])),criteria:'Pre-read without predicted choices. Judge whether at least one action is warranted and whether each alternative is useful in light of its limit. No second draw.'}}
}
if(process.argv[2]==='--register'){
 const {frame}=build(randomBytes(16).toString('hex'))
 assert.equal(new Set(frame.selection).size,frame.selection.length)
 write('sample.json',JSON.stringify({...frame,created:new Date().toISOString()},null,2))
}
const {created,...frozen}=load('sample.json')
export const {data,panel,frame}=build(frozen.seed)
assert.deepEqual(frame,frozen,'公开库或门槛变化，保留原样本')
if(process.argv[2]==='--register')console.log(frame.counts,frame.split,panel.length)
if(process.argv[2]==='--read'){
 assert.equal(load('freeze.json').model,hash(read('index.mjs')))
 panel.forEach(({raw},i)=>console.log(i+1,[...new Set([raw.genre,...raw.tags])].join('/')))
}
