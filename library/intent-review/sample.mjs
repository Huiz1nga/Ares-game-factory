// Only the full catalogue and local storefront evidence are inputs.
import { createHash } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { deepStrictEqual, equal, ok } from 'node:assert/strict'
import { records } from '../live-catalog.mjs'
import { facts } from '../semantics/facts.mjs'
import { extract, matches } from '../semantics/extract.mjs'
import { keepEvidence } from '../semantic-review/index.mjs'
import { profiles } from '../../fusion/weave/catalog.mjs'
import { games,tempos } from '../../fusion/weave/components.mjs'
import { finishes } from '../../fusion/weave/appearance.mjs'

const sha = data => createHash('sha256').update(data).digest('hex')
const read = name => readFileSync(new URL(name, import.meta.url),'utf8')
const validation=JSON.parse(read('../semantics/validation.json'))
const entries=Object.fromEntries(Object.keys(validation.freq).map(k=>[k,0]))
const recs=new Map(records.map(r=>[r.id,r]))
const bySteam=new Map(records.filter(r=>r.steamId).map(r=>[r.steamId,r]))
const projections=[]
const sourceFile=id=>new URL('../../.local/semantics/english-'+id+'.json',import.meta.url)
const readMeta=id=>JSON.parse(readFileSync(sourceFile(id),'utf8'))
const provenance={}
for (const path of ['../semantics/index-build.mjs','../semantics/facts.mjs','../semantics/validation.json',
  '../semantic-review/index.mjs','../signals/index.mjs','../../fusion/weave/catalog.mjs',
  '../../fusion/weave/appearance.mjs','../../fusion/weave/verbs.mjs','../../fusion/weave/components.mjs']) {
  provenance[path]=sha(read(path))
}
ok(/import\s*\{\s*keepEvidence\s*\}/.test(read('../semantics/index-build.mjs')))
ok(validation.filtered>0)
equal(facts.size,validation.matched)
equal(profiles.length,records.length)
equal(new Set(profiles.map(p=>p.id)).size,records.length)
const sourceCheck={products:facts.size,filtered:validation.filtered,hits:0,checkedOffers:0}
for (const [id,fact] of facts) {
  const meta=readMeta(id)
  const r=bySteam.get(id)
  ok(r && matches(r,meta) && meta.lang==='english')
  equal(sha([meta.name,meta.summary,meta.description].join('\n')),meta.digest)
  equal(fact.hash,meta.digest)
  const kept=Object.entries(extract(meta)).filter(([tag,span])=>keepEvidence(tag,meta,span))
  deepStrictEqual(Object.fromEntries(kept),fact.hits)
  for (const [code] of kept) {entries[code]++;sourceCheck.hits++}
}
deepStrictEqual(entries,validation.freq)
export const bucket=(x,i)=>i===0?x.engine:i===1?x.look||x.world:x.tempo||x.feel
const buckets=[Object.keys(games),[...Object.keys(finishes),'alpine','dusk','ink','neon'],[...Object.keys(tempos),'flow','snap','weight']]
const roles=['play','visual','touch']
const slots=buckets.map((xs,i)=>xs.map(name=>({
  i, name, n:i===0?7:i===1?(name in finishes?4:3):(name in tempos?8:3), pool:[],previousPool:[]
})))
const summary=roles.map(slot=>({slot,eligible:0,empty:0,alternatives:0,origins:{},levels:{}}))
for (const p of profiles) {
  const r=recs.get(p.id)
  ok(r)
  projections.push([p.id,r.genre,r.play,r.art,r.summary,p.available.map(list=>list.map(x=>[x.key,x.cues,x.rule,x.confidence,x.origin,x.store?.digest]))])
  for(let i=0;i<3;i++) {
    const alternatives=p.available[i]
    const first=alternatives[0]
    const stat=summary[i]
    if(!first) { stat.empty++;continue }
    const target=slots[i].find(x=>x.name===bucket(first,i))
    ok(target,'unregistered component')
    const entry={r,p,i,first,alternatives}
    target.pool.push(entry)
    // The pulse component arrived between inspection and reporting. Rebuild
    // eligibility for the first wave without it, then draw from the new class.
    const prior=i===0?alternatives.find(x=>x.engine!=='pulse'):first
    if(prior) slots[i].find(x=>x.name===bucket(prior,i)).previousPool.push(entry)
    stat.eligible++
    if(alternatives.length>1) stat.alternatives++
    stat.levels[first.confidence]=(stat.levels[first.confidence]||0)+1
    stat.origins[first.origin]=(stat.origins[first.origin]||0)+1
    for(const x of alternatives) {
      if(!x.store)continue
      const fact=facts.get(r.steamId)
      equal(x.store.appid,r.steamId)
      equal(x.store.digest,fact.hash)
      for (const h of x.store.evidence) deepStrictEqual([h.at,h.size],fact.hits[h.code])
      sourceCheck.checkedOffers++
    }
  }
}
const seed=17211543
let state=seed
const rng=()=> (state=state*48271%2147483647)/2147483647
const seen=new Set()
const product=new Set()
const strata=slots.flat()
function select(row,pool,amount,accept) {
  const candidates=pool.slice()
  while(candidates.length && amount>0) {
    const [entry]=candidates.splice(Math.floor(rng()*candidates.length),1)
    if(seen.has(entry.r.id) || (entry.r.steamId && product.has(entry.r.steamId))) continue
    seen.add(entry.r.id)
    if(entry.r.steamId) product.add(entry.r.steamId)
    accept(entry)
    amount--
  }
  equal(amount,0,'insufficient distinct products for '+row.name)
}
const early=strata.filter(x=>x.name!=='pulse')
for(const row of [...early].sort((x,y)=>x.previousPool.length-y.previousPool.length)) {
  row.samples=[]
  select(row,row.previousPool,row.n,e=>row.samples.push(e))
}
let replacements=0
for (const row of early) for(const [i,e] of row.samples.entries()) {
  if(bucket(e.first,row.i)===row.name) continue
  replacements++
  select(row,row.pool,1,v=>row.samples[i]=v)
}
for(const row of strata.filter(x=>x.name==='pulse')) {
  row.samples=[]
  select(row,row.pool,row.n,e=>row.samples.push(e))
}
export const sample=strata.flatMap(row=>row.samples)
const unique=new Set(sample.map(e=>e.r.id))
equal(unique.size,sample.length)
for (const row of strata) for(const e of row.samples) equal(bucket(e.first,e.i),row.name)
const digestDraw=sha(JSON.stringify(sample.map(({r,i,alternatives})=>[r.id,i,alternatives.map(x=>[x.key,x.cues,x.rule])])))
export const snapshot={seed,records:records.length,productsSampled:unique.size,replacements,summary,sourceCheck,
  catalogueDigest:sha(JSON.stringify(projections)),digestDraw,provenance,
  stageNames:[Object.keys(games).length,Object.keys(finishes).length,Object.keys(tempos).length],
  strata:strata.map(row=>({slot:roles[row.i],name:row.name,size:row.pool.length,drawn:row.samples.length}))}

// Short transient reading window. No text, record ID or draw list in the saved snapshot.
function render({r,i,first,alternatives},pos) {
  const item=bySteam.has(r.steamId)&&existsSync(sourceFile(r.steamId))?readMeta(r.steamId):null
  const valid=item&&matches(r,item)&&item.digest===sha([item.name,item.summary,item.description].join('\n'))
  const masked=s=>s.replaceAll(item.name,'…').replace(/\s+/g,' ')
  const line=valid?item.summary+'\n'+item.description:''
  const words=valid?masked(item.summary).split(' ').slice(0,16).join(' ').slice(0,120):''
  const signals=first.store?first.store.evidence.map(h=>{
    const head=masked(line.slice(Math.max(0,h.at-80),h.at)).trim().split(' ').slice(-4).join(' ')
    const tail=masked(line.slice(h.at+h.size,h.at+h.size+80)).trim().split(' ').slice(0,5).join(' ')
    return head+' ['+line.slice(h.at,h.at+h.size)+'] '+tail
  }):[]
  const reduced=[...new Set([r.genre,...r.play])].join('/')
  const view=(r.art||[]).join('/')
  const en=i===1?'':signals.length?signals.join('; '):r.summary?'':words
  const cn=r.summary?r.summary.slice(0,i===1?32:48):''
  const selected=first.key+' '+first.origin.slice(0,2)+' '+first.cues.join('+')
  const others=alternatives.slice(1).map(x=>x.key+'('+x.cues.join('+')+')').join(',')
  return [pos,selected,reduced,view,cn||en,cn&&en?en:'',others?'alt '+others:''].filter(Boolean).join(' | ')
}
if (process.argv.includes('--show')) {
  const at=process.argv.indexOf('--show')
  const from=Number(process.argv[at+1])||1
  const to=Number(process.argv[at+2])||from
  for(const [i,s] of sample.entries()) if(i+1>=from&&i+1<=to) console.log(render(s,i+1))
}
if (process.argv.includes('--summary')) console.log(JSON.stringify(snapshot))

export const profilesForAudit=profiles.map(profile=>({profile,r:recs.get(profile.id)}))
