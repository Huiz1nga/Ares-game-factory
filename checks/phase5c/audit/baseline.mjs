// No candidate imports and no access to the new holdout. Only aggregate output.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {base,snapshot,git,digest,record} from './pinned.mjs'
const mode=process.argv[2]??'verify'
assert(['init','verify'].includes(mode)&&process.argv.length<=3)
const {library,old,current,discover,proof}=await snapshot()
const history=JSON.parse(git('checks/phase5/first-draw.json'))
const sorted=library.games.map(g=>g.id).sort()
const idHash=digest(sorted)
const index=new Map(library.games.map(g=>[g.id,g]))
assert.equal(sorted.length,3341)
assert.equal(index.size,sorted.length)
assert.equal(idHash,'58d14eb422db324854aa27ee67d0ebb2ec1d8a26839ea5b7dd5cd03feafb9151')
assert.equal(history.poolHash,idHash)
assert.deepEqual(history.catalog,sorted)
const identityHash=digest(sorted.map(id=>{
  const {title,en,year}=index.get(id)
  return [id,title,en??null,year??null]
}))
const pool={base,count:sorted.length,idHash,identityHash,ids:sorted}
const seed='zaochang/6c57f04/phase5/blind-100/v1'
const rows=Array.from({length:100},(_,i)=>{
  const source=sorted.slice()
  return {n:i+1,ids:[0,1,2].map(k=>{
    const h=createHash('sha256').update(seed+'/'+i+'/'+k).digest().readUInt32BE()
    return source.splice(Math.floor((h/4294967296)*source.length),1)[0]
  })}
})
// Historical digest sorts object keys alphabetically.
const drawHash=digest(rows.map(({ids,n})=>({ids,n})))
assert.equal(drawHash,'991b0037c5d199cc2e02bcd70b08f8f7eac6eac9ab69b294aa712f36b81228f0')
assert.equal(history.drawHash,drawHash)
assert.equal(history.salt,seed)
assert.deepEqual(history.rows,rows)
assert.deepEqual(history.first,rows[0])
assert.deepEqual(history.order,['play','art','feel'])
assert.deepEqual(history.opts,{difficulty:'normal',seed:42,target:5})
const refs=new Map(['dna','next-dna'].flatMap(p=>JSON.parse(git('library/'+p+'/review.json')).records.map(x=>[x.id,x])))
const countBy=xs=>Object.fromEntries(Object.entries(Object.groupBy(xs,v=>v)).map(([k,a])=>[k,a.length]))
const eligible=[p=>Boolean(p?.engine)&&['sweep','switch','pulse'].includes(p.pattern),
  p=>['neon','dusk','ink','alpine'].includes(p?.world),p=>['flow','snap','weight'].includes(p?.feel)]
function historical(api){
  const {profiles,byId,plan,compact,readRecipe}=api
  assert.equal(byId.size,profiles.length)
  for(const p of profiles){
    assert(index.has(p.id)&&refs.has(p.id))
    assert.equal(refs.get(p.id).source,p.source)
    assert(eligible[1](p)&&eligible[2](p))
    if(p.engine)assert(eligible[0](p)&&['drive','jump','fly','traverse','survive'].includes(p.engine))
  }
  const roles=eligible.map(ok=>profiles.filter(ok).length)
  const [a,b,c]=roles,n=sorted.length
  // Every profiled ID in these two releases belongs to sets B and C.
  assert(b===c&&b===profiles.length)
  const total=n*(n-1)*(n-2),fixed=a*(b-1)*(c-2)
  const hits=rows.flatMap(r=>r.ids.filter(id=>byId.has(id)))
  const H={profileSlots:hits.length,levels:countBy(hits.map(id=>refs.get(id).level)),
    bySlot:eligible.map((_,i)=>rows.filter(r=>byId.has(r.ids[i])).length),
    eligibleBySlot:eligible.map((ok,i)=>rows.filter(r=>ok(byId.get(r.ids[i]))).length),
    profiledPerRow:countBy(rows.map(r=>r.ids.filter(id=>byId.has(id)).length)),
    allProfiled:0,historicalPredicate:0,unprofiledThrows:0,blocked:0,ready:0,roundTrip:0,wonAndReplayed:0}
  const live=[]
  for(const {ids} of rows){
    const have=ids.every(id=>byId.has(id))
    const [x,y,z]=ids.map(id=>byId.get(id))
    if(have)H.allProfiled++
    const before=Boolean(have&&x.engine)
    if(before)H.historicalPredicate++
    if(!have){
      assert.throws(()=>plan(ids,history.opts),/档案|已整理/)
      H.unprofiledThrows++
      continue
    }
    const p=plan(ids,history.opts)
    assert.equal(p.status,before?'ready':'blocked')
    if(!before){assert.equal(p.config,null);H.blocked++;continue}
    H.ready++
    assert.deepEqual(p.ids,ids)
    assert.deepEqual(p.config,{engine:x.engine,pattern:x.pattern,world:y.world,feel:z.feel,...history.opts})
    const again=readRecipe(JSON.parse(JSON.stringify(compact(p))))
    assert.deepEqual(again.config,p.config)
    assert.deepEqual(again.ids,ids)
    H.roundTrip++
    const result=proof.prove(p.config)
    assert.equal(result.ok,true)
    assert.deepEqual(result.live,result.replay)
    assert(result.runs.some(([input])=>input!==0))
    H.wonAndReplayed++
    live.push({frames:result.live.frame,score:result.live.score,status:result.live.status,
      segments:result.runs.length,inputHash:result.inputHash,finalHash:result.live.finalHash})
  }
  assert.equal(H.unprofiledThrows+H.blocked+H.ready,100)
  return {profiles:profiles.length,roles,engines:countBy(profiles.map(p=>p.engine??'unavailable')),
    orchardOnly:profiles.filter(p=>p.orchard).length,
    sourceLevels:countBy(profiles.map(p=>refs.get(p.id).level)),
    theoretical:{total,fixed,percent:fixed/total*100,expectedPer100:fixed/total*100,
      probabilityAtLeastOneIn100:1-(1-fixed/total)**100},
    historical100:H,live}
}
function supportedOnly(){
  let seed=35
  const draw=discover.makeDraw(current.profiles),keys=[]
  for(let i=0;i<3000;i++){
    const ids=draw(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296))
    assert.equal(new Set(ids).size,3)
    const p=current.plan(ids)
    assert.equal(p.status,'ready')
    const {engine,pattern,world,feel}=p.config
    keys.push([engine,pattern,world,feel].join('/'))
  }
  return {draws:keys.length,ready:keys.length,engines:new Set(keys.map(k=>k.split('/')[0])).size,
    distinctConfig:new Set(keys).size,maxConfigCount:Math.max(...Object.values(countBy(keys)))}
}
const output={base,synthetic:true,humanEvidence:false,pool:idHash,identityHash,drawHash,rows:100,
  options:history.opts,roleOrder:history.order,original:historical(old),extended:historical(current),supportedOnly:supportedOnly()}
assert.equal(output.original.historical100.profileSlots,19)
assert.equal(output.extended.historical100.profileSlots,28)
assert.equal(output.original.historical100.historicalPredicate,1)
assert.equal(output.extended.historical100.historicalPredicate,1)
assert.equal(output.supportedOnly.distinctConfig,180)
record('pool.json',pool,mode==='init')
record('historical.json',output,mode==='init')
console.log(JSON.stringify(output,null,2))
