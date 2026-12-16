import {load,read,save,sha} from './panel.mjs'
import {teamworkFor} from './index.mjs'
import assert from 'node:assert/strict'
export const names={switch:'S',split:'D',assist:'C',pass:'T',pool:'P'}
export const sort=s=>[...new Set(s)].sort().join('')
export const code=r=>sort(teamworkFor(r).signals.map(s=>names[s.kind]))
export const versions=files=>Object.fromEntries(files.map(p=>[p,sha(read(p))]))
export function checkLocks(locks){
 for(const p of locks){
   const v=JSON.parse(read(p))
   assert.deepEqual(versions(Object.keys(v)),v,'Changed after freeze: '+p)
 }
}
export function challenges(){
 const {positive,negative}=JSON.parse(read('adversarial.json'))
 const failures=[]
 for(const [summary,target] of [...positive,...negative.map(t=>[t,''])]){
   const found=code({summary})
   if(found!==sort(target))failures.push({summary,target,found})
 }
 return {positive:positive.length,negative:negative.length,failures}
}
export function labels(part){
 const table=new Map()
 for(const line of read(part+'.txt').split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('#'))){
   const [n,k]=line.split(/\s+/)
   assert.ok(/^[SDCTP]+$|^U$/.test(k)&&!table.has(+n))
   assert.ok(+n>0&&+n<=load(part).length)
   table.set(+n,k)
 }
 return table
}
const blank=()=>({tp:0,fp:0,fn:0,tn:0})
const stats=()=>({any:blank(),exact:blank(),...Object.fromEntries(Object.values(names).map(c=>[c,blank()]))})
function rate(g){
 const ratio=(n,d)=>d?Number((n/d).toFixed(3)):null
 for(const {tp,fp,fn} of Object.values(g))assert.ok([tp,fp,fn].every(Number.isInteger))
 for(const t of Object.values(g)){
   t.precision=ratio(t.tp,t.tp+t.fp)
   t.recall=ratio(t.tp,t.tp+t.fn)
 }
 return g
}
export function measure(part){
 const annotations=labels(part),strata={},all=stats(),issues=[],results=[]
 for(const r of load(part)){
   const mark=annotations.get(r.n)||'', target=mark==='U'?'':sort(mark), found=code(r)
   const subset=strata[r.group]??=stats()
   const count=(field,a,b)=>{const k=a?(b?'tp':'fn'):(b?'fp':'tn');subset[field][k]++;all[field][k]++}
   count('any',target,found)
   for(const c of Object.values(names)){
     count('exact',target.includes(c),found.includes(c))
     count(c,target.includes(c),found.includes(c))
   }
   results.push({key:r.key,n:r.n,mark,found})
   if(target!==found)issues.push({n:r.n,summary:r.summary,target,found})
 }
 return {source:sha(read('index.mjs')),part,all:rate(all),strata:Object.fromEntries(Object.entries(strata).map(([k,v])=>[k,rate(v)])),issues,results}
}
if(import.meta.main){
 const stage=process.argv[2]||'dev'
 assert.ok(['dev','check'].includes(stage))
 const locks=['dev.lock.json',...(stage==='check'?['source.lock.json','check.lock.json']:[])]
 checkLocks(locks)
 const out=measure(stage)
 console.table(out.all)
 console.log(out.issues)
 const adv=challenges()
 console.log(adv)
 if(process.argv.includes('--first'))save('first.json',{out,adv})
 if(process.argv.includes('--save'))save(stage+'.results.json',{out,adv})
}
