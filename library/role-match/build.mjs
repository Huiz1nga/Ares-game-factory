import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {get,read,sha} from './source.mjs'
import {extract} from './extract.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const stats={records:records.length,verified:{english:0,schinese:0},invalid:{english:0,schinese:0},uniqueProducts:0,
  archiveOnly:0,claims:0,hits:0,byField:{},dispatchByField:{},routes:{}}
const seen=new Set(),data=[],log=[]
function inc(table,k){table[k]=(table[k]||0)+1}
for(const r of records){
 const key=stamp(r)
 assert(!seen.has(key))
 seen.add(key)
 const sources=['english','schinese'].map(k=>{
   const v=get(r,k)
   if(v)inc(stats.verified,k)
   if(v===null)inc(stats.invalid,k)
   return v
 })
 if(sources.some(Boolean))stats.uniqueProducts++
 else stats.archiveOnly++
 const [mask,claims,orders]=extract(r,sources)
 const referenced=new Set()
 for(const [role,field,at,size,start,n,full,short,hasPlayer,side,consequence] of [...claims,...orders]){
   const a=field==='summary'?r.summary:sources.find(p=>p?.lang===field)
   const t=field==='summary'?a:a.summary+'\n'+a.description
   assert.ok(size>0&&at>=0&&at+size<=t.length&&start>=at&&n>0&&start+n<=at+size)
   if(typeof role==='number'){
     stats.claims++
     inc(stats.byField,field)
     if(full)assert.ok(hasPlayer&&!side&&consequence>=at&&consequence<at+size)
   }else{
     stats.hits++
     inc(stats.dispatchByField,field)
     inc(stats.routes,role+(full?'.strong':'.partial'))
   }
   referenced.add(field)
 }
 const hashes=sources.map(p=>p&&referenced.has(p.lang)?p.digest:null)
 if(mask||claims.length||orders.length)data.push([key,[mask,claims,orders,...hashes]])
 log.push([key,sources.map(p=>p?.digest||null)])
}
const code='// Generated from verified local sources. No product text. One witness per role, no language votes.\nexport const evidence=new Map([\n'+data.map(x=>JSON.stringify(x)).join(',\n')+'\n])\n'
stats.sourceHash=sha(log)
stats.evidenceHash=sha(code)
stats.rulesHash=sha(['extract','dispatch','language','roles','source','build'].map(n=>read(n+'.mjs')))
const emit=(name,value)=>{
 if(process.argv.includes('--write'))writeFileSync(new URL(name,import.meta.url),value)
 else if(read(name)!==value)throw Error('Local sources or rules changed for '+name)
}
assert.equal(stats.records,3341)
assert.ok(stats.uniqueProducts>2800)
emit('proofs.mjs',code)
emit('build.json',JSON.stringify(stats,null,2)+'\n')
console.log(stats)
