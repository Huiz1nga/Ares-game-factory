// Reconstruct eligibility and both complete source indexes. Real descriptions never enter output.
// Usage: node checks/phase5d/zh-challenge/n/natural.mjs [--stage] [--save]
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {records} from '../../../../library/live-catalog.mjs'
import {matches} from '../../../../library/semantics/extract.mjs'
const root=name=>new URL('../../../../'+name,import.meta.url)
const staging=process.argv.includes('--stage')
const sha=x=>createHash('sha256').update(x).digest('hex')
const data=u=>JSON.parse(readFileSync(u,'utf8'))
const old='.local/zh-challenge/copies/6b96ce25edda37a3/'
const current=staging?'.local/zh-challenge/n/':'library/store-zh/'
function hashes(dir){
  return Object.fromEntries(['index.mjs','extract.mjs','qualify.mjs','rules.mjs','scope.mjs','facts.mjs','coverage.json']
    .filter(n=>existsSync(root(dir+n))).map(n=>[n,sha(readFileSync(root(dir+n)))]))
}
async function open(dir){
  const files=hashes(dir)
  const mod=async n=>import(root(dir+n+'.mjs'))
  const {sourceMarks}=await mod('extract')
  const {localized,localizedWitness}=await mod('index')
  const rules=await mod('rules')
  const {facts}=await mod('facts')
  return {dir,files,sourceMarks,localized,localizedWitness,rules,facts,coverage:data(root(dir+'coverage.json')),
    indexed:0,stats:{marks:0,firstStrong:0,strong:0,weak:0,words:0,empty:0}}
}
const [a,b]=await Promise.all([open(old),open(current)])
assert.equal(a.files['facts.mjs'],'a7e928f531614fb0cd06c994f32ad6c94bed55d67498b7b87552efd2edba965e')
assert.deepEqual(b.rules.lexicon.slice(0,a.rules.lexicon.length),a.rules.lexicon,'Old word identifiers changed')
assert.deepEqual(b.rules.moves,a.rules.moves)
assert.deepEqual(b.rules.rhythm,a.rules.rhythm)

function read(id,lang){
  const u=root('.local/semantics/'+lang+'-'+id+'.json')
  if(!existsSync(u))return null
  const s=data(u)
  if(s.id!==id||s.lang!==lang||typeof s.name!=='string'||!s.name.trim()||
     typeof s.summary!=='string'||typeof s.description!=='string'||
     s.digest!==sha([s.name,s.summary,s.description].join('\n')))return false
  return s
}
function verify(db,r,z,text){
  const raw=db.sourceMarks(text)
  const markMap=new Map(raw.map(m=>[m.name,m]))
  assert.equal(raw.length,markMap.size)
  const pub=db.localized(r)
  assert.equal(pub.play.length+pub.touch.length,raw.length)
  const index=db.facts.get(z.id)
  if(!raw.length){assert.equal(index,undefined);return markMap}
  db.indexed++
  const packed=[]
  for(const m of raw){
    assert.ok(m.at>=0&&m.size>0&&m.at+m.size<=text.length)
    const fragment=text.slice(m.at,m.at+m.size)
    const words=db.rules.anchors(fragment)
    packed.push([m.name,m.at,m.size,m.priority,m.strength,words])
    const items=pub[m.role===0?'play':'touch']
    const item=items.find(i=>i.rule==='zh.'+m.name)
    assert.equal(item.confidence,m.strength===2?'strong':'partial')
    const returned=db.localizedWitness(r,m.role,item)
    assert.deepEqual(returned,words.map(i=>db.rules.lexicon[i]))
    assert.deepEqual(item.store.evidence,[{code:item.rule,at:m.at,size:m.size}])
    assert.equal(item.store.digest,z.digest)
    assert.ok(returned.every(w=>w&&fragment.includes(w)))
    db.stats.marks++
    if(m.strength===2){db.stats.strong++;if(item===items[0])db.stats.firstStrong++}
    else db.stats.weak++
    db.stats.words+=returned.length
    if(!returned.length)db.stats.empty++
  }
  assert.deepEqual(index,[db.rules.bind(r),z.digest,packed])
  return markMap
}
const groups={total:0,unavailable:0,invalid:0,shortOrFallback:0,eligible:0,directName:0,linkedByOriginalTitle:0}
const traces=[],changes={gain:0,loss:0,grade:0,relocate:0,priority:0},firstChanges=[],reviewed=[],digests=[]
const coord=m=>m?[m.name,m.at,m.size,m.strength,m.priority]:null
for(const r of records.filter(r=>r.steamId)){
  groups.total++
  const z=read(r.steamId,'schinese')
  if(z===null){groups.unavailable++;continue}
  if(!z){groups.invalid++;continue}
  const direct=matches(r,z)
  if(!direct){
    const e=read(r.steamId,'english')
    if(!e||!matches(r,e)){groups.invalid++;continue}
  }
  const text=z.summary+'\n'+z.description
  if((text.match(/[\u4e00-\u9fff]/g)||[]).length<40){groups.shortOrFallback++;continue}
  groups.eligible++
  groups[direct?'directName':'linkedByOriginalTitle']++
  digests.push(z.digest)
  const before=verify(a,r,z,text),after=verify(b,r,z,text)
  for(const name of new Set([...before.keys(),...after.keys()])){
    const x=before.get(name),y=after.get(name)
    const change=!x?'gain':!y?'loss':x.strength!==y.strength?'grade':x.at!==y.at||x.size!==y.size?'relocate':x.priority!==y.priority?'priority':''
    if(!change)continue
    changes[change]=(changes[change]||0)+1
    const row={digest:z.digest,role:(x||y).role,change,before:coord(x),after:coord(y)}
    traces.push(row)
    reviewed.push([z.id,change,name])
  }
  for(const role of [0,2]){
    const from=coord([...before.values()].find(m=>m.role===role)),to=coord([...after.values()].find(m=>m.role===role))
    if(JSON.stringify(from)!==JSON.stringify(to))firstChanges.push({digest:z.digest,role,from,to})
  }
}
assert.equal(groups.eligible,2656,'Eligibility changed since the M snapshot')
for(const db of [a,b]){
  for(const [key,n] of Object.entries(groups))assert.equal(db.coverage[key],n,key)
  assert.equal(db.indexed,db.coverage.indexed)
  assert.equal(db.indexed,db.facts.size)
  assert.deepEqual(hashes(db.dir),db.files)
}
const summary={time:new Date().toISOString(),mode:staging?'stage':'live',groups,
  inputDigest:sha(digests.sort().join('\n')),before:{...a.stats,indexed:a.indexed},after:{...b.stats,indexed:b.indexed},
  changes,firstChanges:firstChanges.length}
const result={summary,prior:a.files,files:b.files,columns:['rule','at','size','strength','priority'],traces,firstChanges}
if(process.argv.includes('--save')){
  const dir=root('.local/zh-challenge/n/runs/')
  mkdirSync(dir,{recursive:true})
  const name=summary.mode+'-'+summary.time.replaceAll(/[:.]/g,'-')+'.json'
  writeFileSync(new URL(name,dir),JSON.stringify({...result,reviewed},null,2)+'\n',{flag:'wx'})
  console.log(name)
}
console.log(JSON.stringify(process.argv.includes('--detail')?result:summary,null,2))
