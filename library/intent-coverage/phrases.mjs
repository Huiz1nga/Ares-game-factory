import {source,read,json,digest} from './input.mjs'
import {cases} from './blind.mjs'
// Recheck decisive phrases locally. Never cache passages.
const rows=new Map(json('matrix.json').map(x=>[x.id,x]))
const chosen=new Set(read('review.tsv').split('\n').map(x=>x.split('\t')).filter(x=>x[9]==='是').map(x=>x[0]))
const lookup=new Map()
for await (const {inputs,id} of source()){
 if(digest(inputs)!==rows.get(id).info)throw Error('Changed inputs')
 lookup.set(id,inputs)
}
for(const {id,ticket,direction:d} of cases){
 if(!chosen.has(ticket)||!(process.argv[2]||'GFDKN').includes(ticket[0]))continue
 const q=lookup.get(id)
 const chain=rows.get(id).families[d].chain
 const clips=chain.map(([key,pos,n])=>{
   const a=q[key],b=a.slice(Math.max(0,pos-13),pos+n+14).replace(/\s+/g,' ')
   return b.slice(0,80)
 })
 console.log(ticket,[...new Set(clips)].join(' | '))
}
