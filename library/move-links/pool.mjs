// The only private-to-this-build inputs used here are the two whitelisted
// public Steam cache filenames. No directory enumeration, requests or downloads.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import {matches} from '../semantics/extract.mjs'
import {attachment,bind} from '../store-zh/rules.mjs'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
export const sha=s=>createHash('sha256').update(s).digest('hex')
export const hash=x=>sha(JSON.stringify(x))
export const read=file=>readFileSync(new URL(file,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim()
export const load=file=>JSON.parse(read(file))
export const write=(file,s)=>writeFileSync(new URL(file,import.meta.url),s+'\n',{flag:'wx'})
export const save=(file,x)=>write(file,JSON.stringify(x,null,2))
export const count=(list,key)=>list.reduce((d,r)=>{const k=key(r);d[k]=(d[k]||0)+1;return d},{})
const types=['english','schinese']
export function valid(m,id,lang){
 return !!m&&m.id===id&&types.includes(lang)&&m.lang===lang&&
 typeof m.name==='string'&&!!m.name.trim()&&typeof m.summary==='string'&&typeof m.description==='string'&&
 sha([m.name,m.summary,m.description].join('\n'))===m.digest
}
function cached(id,lang){
 assert.ok(Number.isSafeInteger(id)&&id>0&&types.includes(lang))
 try{return JSON.parse(readFileSync(new URL('../../.local/semantics/'+lang+'-'+id+'.json',import.meta.url),'utf8'))}
 catch(e){if(e.code==='ENOENT'||e instanceof SyntaxError)return null;throw e}
}
// Equivalent to the checks in store-zh/build.mjs, without invoking a builder.
export function confirm(r,e,z){
 const id=r.steamId, english=valid(e,id,'english')&&matches(r,e)
 const cn=valid(z,id,'schinese'),direct=cn&&matches(r,z)
 const data={}
 const view=(m,identity)=>({locale:m.lang,digest:m.digest,identity,text:m.summary+'\n'+m.description,cut:m.summary.length})
 if(english)data.english=view(e,'direct')
 const state=!cn?'invalid':!(english||direct)?'mismatch':
   ((z.summary+'\n'+z.description).match(/[\u4e00-\u9fff]/g)||[]).length<40?'fallback':direct?'direct':'linked'
 if(state==='direct'||state==='linked')data.schinese=view(z,state)
 return {data,state}
}
const good=x=>x==='part'||x==='core'
function publicRow(r){
 const p=byId.get(r.id),list=p.available[0],kinds=list.map(v=>decisionScope(p,v).kind)
 const status=good(kinds[0])?'head':kinds.some(good)?'alt':list.length?'weak':'empty'
 return {r,status,keys:list.map(v=>v.key)}
}
export function prepare(seed){
 const all=records.map(publicRow),pool=[]
 for(const x of all){
  const r=x.r,id=r.steamId
  if(!Number.isSafeInteger(id)||id<1)continue
  const {data,state}=confirm(r,cached(id,'english'),cached(id,'schinese'))
  const tag=hash([sha(attachment(r)),data.english?.digest,data.schinese?.digest])
  pool.push({...x,id,data,state,tag,bind:bind(r)})
 }
 assert.equal(pool.length,new Set(pool.map(x=>x.id)).size,'ambiguous key')
 // Do not split two copies of a description or a long identical source sentence.
 const parent=new Map(pool.map(x=>[x.tag,x.tag]))
 function root(t){while(parent.get(t)!==t)t=parent.get(t);return t}
 const seen=new Map()
 for(const x of pool)for(const d of Object.values(x.data)){
  for(const s of d.text.split(/[.!?。！？\n]/u)){
   const text=s.toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'')
   if(text.length<(d.locale==='english'?74:34))continue
   const token=sha(text)
   if(!seen.has(token))seen.set(token,x.tag)
   else {
    const a=root(x.tag),b=root(seen.get(token))
    if(a!==b)parent.set(a<b?b:a,a<b?a:b)
   }
  }
 }
 const groups=new Map()
 for(const x of pool){
  x.unit=root(x.tag)
  groups.set(x.unit,(groups.get(x.unit)||0)+1)
  x.side=hash([seed,x.unit])[0]<'8'?'dev':'check'
  x.gap=['weak','empty'].includes(x.status)
 }
 const avail=pool.filter(x=>Object.keys(x.data).length)
 const frame={seed,method:sha(read('pool.mjs')),store:hash(pool.map(x=>[x.tag,x.side])),
  previous:hash(all.map(x=>[x.status,x.keys])),total:all.length,scope:count(all,x=>x.status),
  steam:pool.length,english:pool.filter(x=>x.data.english).length,zh:count(pool,x=>x.state),
  eligible:avail.length,covered:count(avail,x=>x.status),groups:groups.size,largest:Math.max(...groups.values()),
  gap:count(avail.filter(x=>x.gap),x=>x.side),
  sample:'One proposal per identity. Up to 120 disjoint products in check, prefer a census. Mask action and proposed code before judging. No feedback to rules.'}
 return {frame,pool:avail}
}
if(process.argv[2]==='--register'){
 const {frame}=prepare(randomBytes(16).toString('hex'))
 save('frame.json',{...frame,created:new Date().toISOString()})
 console.log(frame)
}
export function rows(){
 const {created,...initial}=load('frame.json')
 const {pool,frame}=prepare(initial.seed)
 assert.equal(initial.method,frame.method)
 assert.equal(initial.store,frame.store,'source or split changed')
 if(frame.previous!==initial.previous)console.warn('公开候选变化，原快照保留，仅重新比较证据')
 return {pool,frame,initial}
}
