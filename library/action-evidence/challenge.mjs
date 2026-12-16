import {pool,old,corpus,hash,load,read,write,show,shuffled} from './panel.mjs'
import {recommend} from './index.mjs'
import {strict as assert} from 'node:assert'

export const panel=load('panel.json')
const lock=load('reading-lock.json')
assert.equal(hash(read('panel.mjs')),panel.method)
assert.equal(hash(panel),lock.panel)
assert.equal(hash(read('reading.tsv')),lock.hash)
// Compare only exact matches to the original material and ordered candidates.
export const measures=pool.map(x=>{
 const advice=recommend(x.r,x.profile)
 const {ranking,suggested,before}=advice
 const alts=ranking.filter(t=>t.eligible&&t.level>=2&&t.key!==before)
 // Removal of the incumbent and context guards, for comparison only.
 const head=ranking.find(t=>t.key===before)
 const loose=alts.length&&alts[0].level>head.level&&alts[0].level>(alts[1]?.level||0)?alts[0].key:null
 return {x,advice,alts,loose,prev:old(x),next:suggested}
})
const sig=hash(measures.map(({x,advice,loose,prev})=>[x.tag,advice,loose,prev]))
const target=measures.filter(m=>m.prev||m.next||m.alts.length)
const rows=target.map(m=>m.x.tag).filter(t=>!panel.rows.includes(t))
const order=t=>hash(['U-extra-1',t])
rows.sort((a,b)=>order(a)<order(b)?-1:1)
const count=(list,get)=>list.reduce((a,x)=>{const k=get(x);a[k]=(a[k]||0)+1;return a},{})
const several=measures.filter(m=>m.x.bin==='several')
const missed=panel.rows.flatMap((t,i)=>pool.some(x=>x.tag===t)?[]:[i+1])
const total={
 records:pool.length,multi:pool.filter(x=>x.xs.length>1).length,
 bins:count(pool,x=>x.bin),codes:count(measures,m=>m.advice.code),
 several:count(several,m=>m.advice.code),group:count(several,m=>m.x.group),
 active:measures.filter(m=>m.advice.ranking.length).length,
 graded:count(measures.flatMap(m=>m.advice.ranking),x=>[x.eligible?'pass':'skip',x.source||'-',x.level].join('/')),
 anyAlternative:target.filter(m=>m.alts.length).length,
 changes:Object.fromEntries(['prev','next','loose'].map(k=>[k,measures.filter(m=>m[k]).length])),
 combined:target.length,missed
}
const items=measures.filter(m=>panel.rows.includes(m.x.tag)||rows.includes(m.x.tag)).map(({x,advice,loose,prev,next})=>{
 const {tag,group,bin,before}=x
 return {tag,group,bin,before,options:shuffled(x).map(v=>v.key),valid:x.xs.filter(v=>v.proof.decision==='pass').map(v=>v.key),
 code:advice.code,ranking:advice.ranking.map(t=>[t.key,t.level,t.source||'-']),prev,next,loose,
 ...(next?{evidence:advice.ranking[0],why:advice.why}:{})}
})
const extra={corpus,sig,rules:hash(read('index.mjs')),method:hash(read('challenge.mjs')),rows,total,items}
if(process.argv[2]==='--extra-lock'){
 write('extra.json',JSON.stringify({...extra,created:new Date().toISOString()}))
}
const {created,...recorded}=load('extra.json')
if(process.argv[2]==='--extra-read')show(recorded.rows,1,recorded.rows.length)
if(process.argv[2]==='--compare'){
 const changed=recorded.items.filter(i=>!items.some(j=>j.tag===i.tag&&hash(j)===hash(i))).length
 console.log({same:hash(recorded)===hash(extra),current:corpus,frozen:recorded.corpus,changed,items:recorded.items.length,total})
 if(hash(recorded)!==hash(extra))process.exitCode=1
}
