import {writeFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {get,read,sha} from './source.mjs'
import {evidence} from './proofs.mjs'
import {roles} from './roles.mjs'
import {check} from './strict.mjs'
import {storeText} from './language.mjs'
// Pure evidence transformation across every claim, before reading any offers.
const data=[]
for(const r of records){
 const key=stamp(r),proven=evidence.get(key)
 if(!proven)continue
 const flags=[]
 for(const [i,field,at,size,start] of proven[1]){
   const t=field==='summary'?r.summary:storeText(get(r,field))
   const code=check(roles[i],t.slice(at,at+size),start-at,field,r)
   if(code)flags.push([i,code])
 }
 if(flags.length)data.push([key,flags])
}
const body='// Derived evidence qualifications. No title, document or review ticket.\nexport const flags=new Map([\n'+data.map(r=>JSON.stringify(r)).join(',\n')+'\n])\n'
if(process.argv.includes('--write'))writeFileSync(new URL('flags.mjs',import.meta.url),body)
else if(read('flags.mjs')!==body)throw Error('different qualifications')
console.log('qualified rows',data.length,sha(body))
