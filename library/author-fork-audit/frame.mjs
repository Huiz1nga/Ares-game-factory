// Public catalogue and production capability list only. Internal review;
// never import the judgements into a selection or game-building module.
import {records} from '../live-catalog.mjs'
import {profiles} from '../../fusion/weave/catalog.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

export const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim()
export const save=(path,value)=>writeFileSync(new URL(path,import.meta.url),value+'\n',{flag:'wx'})
export const load=path=>JSON.parse(read(path))
const label=r=>sha([r.id,r.genre,r.play,r.summary,r.group,r.origin,r.url]).slice(0,20)
const bySource=new Map(records.map(r=>[label(r),r]))
assert.equal(bySource.size,records.length)
const seed='R-public-8x18-v1'
const order=(p,h)=>sha([seed,p,h])
const cmp=(a,b)=>a<b?-1:a>b?1:0
const ordered=(xs,p,fn=x=>x)=>xs.slice().sort((a,b)=>cmp(order(p,fn(a)),order(p,fn(b))))
const rollup=x=>[x.code,x.group,x.stratum,x.n,x.N,x.offers]
export function choose(){
 const byId=new Map(profiles.map(p=>[p.id,p]))
 assert.equal(byId.size,records.length)
 const groups=[...new Set(records.map(r=>r.group))].sort(cmp)
 assert.equal(groups.length,8)
 const population=records.map(r=>{
  const offers=byId.get(r.id).available[0].map(v=>[v.key,v.proof?.decision,v.mode])
  assert.ok(offers.every(([key])=>games[key.split('.')[0]]?.variants[key.split('.')[1]]))
  return {code:label(r),group:r.group,stratum:Math.min(offers.length,3),offers}
 })
 const counts=[],chosen=[]
 for(const group of groups){
  const bins=[0,1,2,3].map(s=>population.filter(x=>x.group===group&&x.stratum===s))
  const many=Math.min(10,bins[3].length)
  const quota=[1,3,14-many,many]
  for(const [stratum,bin] of bins.entries()){
   const n=quota[stratum],N=bin.length
   assert.ok(n&&n<=N)
   counts.push({group,stratum,N,n})
   const selected=ordered(bin,'sample',x=>x.code).slice(0,n)
   for(const x of selected)chosen.push({...x,n,N})
  }
 }
 const sample=ordered(chosen,'reading',x=>x.code).map((x,i)=>({no:i+1,...x}))
 const source=sha(population),digest=sha([seed,counts,sample.map(rollup)])
 return {seed,source,digest,groups,counts,size:population.length,sample,games}
}
export function locked(){
 const pack=load('plan.json')
 assert.equal(pack.digest,sha([pack.seed,pack.counts,pack.sample.map(rollup)]))
 assert.equal(pack.seed,seed)
 assert.equal(new Set(pack.sample.map(r=>r.code)).size,144)
 return pack
}
export function getSource(code){
 const r=bySource.get(code)
 assert.ok(r,'Public record drifted: '+code)
 return r
}
export function blind(x){
 return ordered(x.offers.map(v=>v[0]),'options-'+x.code)
}
export const alphabet='ABCDEFGHIJKLMN'
