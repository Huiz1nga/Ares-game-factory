import {readFileSync,writeFileSync} from 'node:fs'
import {cases} from '../research/fixtures.mjs'
import {games} from '../library/catalog.mjs'
const load=name=>JSON.parse(readFileSync(new URL(name+'.json',import.meta.url),'utf8').replace(/^\ufeff/,''))
const A=load('made-t'),B=load('made-v')
const ids=new Set()
const pairs=load('selection').map(([id,followup,excluded,refs])=>{
 if(ids.has(id))throw Error('duplicate')
 ids.add(id)
 const raw=cases.find(c=>c.id===id).text
 const select=(a,maker)=>{const {engine,params}=a.find(p=>p.id===id);return {maker,plan:{engine,params}}}
 const picks=refs.map(s=>{
  const [gameId,t]=s.split(':')
  const momentId=games.find(g=>g.id===gameId).moments.find(m=>m.tag===t)?.id
  if(!momentId)throw Error('missing '+s)
  return {gameId,momentId,priority:'prefer'}
 })
 return {id,raw,followup,excluded,text:raw+' '+followup,picks,oral:select(A,'T'),reference:select(B,'V')}
})
writeFileSync(new URL('../lab/pairs.mjs',import.meta.url),'// Synthetic, one independent author per arm. No real participant records.\nexport const pairs = '+JSON.stringify(pairs,null,2)+'\n')
