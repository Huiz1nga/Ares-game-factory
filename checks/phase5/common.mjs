import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'

export const base='6c57f04', sampleCount=100, rounds=1000
export const order=['play','art','feel']
export const opts={difficulty:'normal',seed:42,target:5}
export function canonical(x){
  return JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)
    ?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
}
export const digest=x=>createHash('sha256').update(Buffer.isBuffer(x)?x:canonical(x)).digest('hex')
export const readJSON=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
export function save(name,value){
  assert.match(name,/^[a-z][a-z0-9-]+\.json$/)
  writeFileSync(new URL(name,import.meta.url),JSON.stringify(value)+'\n',{flag:'wx'})
}
export function rng(n=42){
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32)
}
// Freeze the entire ordered sampling frame, independent of all new profile and engine files.
export function drawBlind(ids){
  const pool=ids.slice().sort()
  assert.equal(new Set(pool).size,pool.length)
  assert(pool.length>=3)
  const salt='zaochang/'+base+'/phase5/blind-100/v1'
  const rows=Array.from({length:sampleCount},(_,i)=>{
    const remaining=pool.slice()
    const picks=order.map((_,slot)=>{
      const h=createHash('sha256').update(salt+'/'+i+'/'+slot).digest()
      const ix=Math.floor(h.readUInt32BE()/2**32*remaining.length)
      return remaining.splice(ix,1)[0]
    })
    return {n:i+1,ids:picks}
  })
  return {synthetic:true,humanEvidence:false,base,salt,order,opts,catalog:pool,
    poolHash:digest(pool),first:rows[0],rows,drawHash:digest(rows)}
}
export function blind(){
  const b=readJSON('first-draw.json')
  assert.equal(b.catalog.length,3341)
  assert.equal(b.drawHash,'991b0037c5d199cc2e02bcd70b08f8f7eac6eac9ab69b294aa712f36b81228f0')
  assert.equal(b.poolHash,'58d14eb422db324854aa27ee67d0ebb2ec1d8a26839ea5b7dd5cd03feafb9151')
  assert.deepEqual(drawBlind(b.catalog),b,'固定抽样或题号发生变化，本轮中止，禁止补抽')
  return b
}
export const permutations=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]
export function qualifies(masks,perm=permutations[0]){
  return perm.every((index,slot)=>(masks[index]&(1<<slot))!==0)
}
export function measure(ids,sets){
  assert.equal(sets.length,3)
  const universe=new Set(ids)
  assert.equal(universe.size,ids.length)
  for(const set of sets)for(const id of set)assert(universe.has(id),'池外作品 '+id)
  const maskOf=id=>sets.reduce((m,s,i)=>m|(s.has(id)?1<<i:0),0)
  const counts=Array(8).fill(0)
  for(const id of ids)counts[maskOf(id)]++
  // Count ordered draws without replacement; each ordered draw contributes just once.
  const n=ids.length, total=n*(n-1)*(n-2)
  assert(Number.isSafeInteger(total)&&total>0)
  const ways=Array(7).fill(0)
  let fixed=0
  for(let a=0;a<8;a++)for(let b=0;b<8;b++)for(let c=0;c<8;c++){
    const weight=counts[a]*(counts[b]-Number(b===a))*(counts[c]-Number(c===a)-Number(c===b))
    if(!weight)continue
    const m=[a,b,c]
    if(qualifies(m))fixed+=weight
    ways[permutations.filter(p=>qualifies(m,p)).length]+=weight
  }
  assert.equal(ways.reduce((a,b)=>a+b),total)
  assert.equal(ways.reduce((a,b,i)=>a+b*i,0),6*fixed)
  const flexible=total-ways[0]
  return {n,roles:sets.map(s=>s.size),anyRole:n-counts[0],counts,total,fixed,
    fixedPercent:100*fixed/total,flexible,flexiblePercent:100*flexible/total,
    unorderedTotal:total/6,unorderedFlexible:flexible/6,ways}
}
export function masksFor(ids,sets){
  const masks=ids.map(id=>sets.reduce((m,s,i)=>m|(s.has(id)?1<<i:0),0))
  return {masks,fixed:qualifies(masks),flexible:permutations.some(p=>qualifies(masks,p))}
}
export function distribution(keys){
  const bins=new Map()
  for(const k of keys)bins.set(k,(bins.get(k)||0)+1)
  const n=keys.length,counts=Array.from(bins).sort(([a,x],[b,y])=>y-x||(a<b?-1:a>b?1:0))
  const repeats=n-counts.length, collisionPairs=counts.reduce((sum,[,v])=>sum+v*(v-1)/2,0)
  return {n,unique:counts.length,repeats,repeatPercent:n?100*repeats/n:null,
    collisionPairs,pairPercent:n>1?200*collisionPairs/(n*(n-1)):null,top:counts.slice(0,20)}
}
export function archive(){
  const frame=readJSON('profile-frame.json')
  assert.equal(frame.drawHash,'c70d29d96d80d1f5f8f296e90f3189c49c81c69d3e446d4bc572da3cc29b7a63')
  assert.deepEqual(frame,drawBlind(frame.catalog))
  return frame
}
