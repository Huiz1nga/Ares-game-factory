// Read the locked observations only. No dependency on current production ordering.
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trim()
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
const load=f=>JSON.parse(read(f))
const panel=load('panel.json'), extra=load('extra.json')
const locks=[load('reading-lock.json'),load('supplement-lock.json')]
assert.equal(hash(read('panel.mjs')),panel.method)
assert.equal(hash(panel),locks[0].panel)
assert.equal(hash(read('reading.tsv')),locks[0].hash)
assert.equal(hash(read('index.mjs')),extra.rules)
assert.equal(hash(read('challenge.mjs')),extra.method)
assert.equal(hash(extra),locks[1].extra)
assert.equal(hash(read('supplement.tsv')),locks[1].hash)
assert.ok(panel.created<locks[0].time&&locks[0].time<extra.created&&extra.created<locks[1].time)
assert.equal(new Set([...panel.rows,...extra.rows]).size,panel.rows.length+extra.rows.length)
const byTag=new Map(extra.items.map(m=>[m.tag,m]))
const {missed}=extra.total
const letters=s=>[...s].map(c=>c.charCodeAt(0)-65)
function votes(tags,file,prefix){
 const notes=read(file).split('\n')
 assert.equal(notes.length,tags.length)
 return notes.flatMap((line,i)=>{
  const [n,answer,scale,note]=line.split('\t')
  assert.equal(+n,i+1)
  assert.ok(note?.length>3&&['局','主','弃'].includes(scale))
  assert.equal(answer==='?',scale==='弃')
  const m=byTag.get(tags[i])
  if(!m){assert.ok(prefix==='P'&&missed.includes(+n));return []}
  const keys=answer==='?'?[]:letters(answer).map(j=>m.options[j])
  assert.ok(keys.every(Boolean)&&new Set(keys).size===keys.length)
  for(const x of [m.prev,m.next,m.loose])if(x){
   assert.notEqual(x,m.before)
   assert.ok(m.options.includes(x)&&m.valid.includes(x))
  }
  return [{...m,ref:prefix+n,keys,scale,note}]
 })
}
const fixed=votes(panel.rows,'reading.tsv','P')
const added=votes(extra.rows,'supplement.tsv','E')
const all=[...fixed,...added]
assert.equal(all.length,extra.items.length)
const count=(cases,key)=>cases.reduce((d,x)=>{const k=key(x);d[k]=(d[k]||0)+1;return d},{})
const policies=['next','prev','loose']
function compare(m,k){
 const {keys,before,scale}=m,b=m[k]
 if(!b)return 'unchanged'
 if(!keys.length)return 'unknown'
 const aOk=keys.includes(before),bOk=keys.includes(b)
 if(aOk&&bOk)return 'tie'
 if(aOk)return 'worse'
 if(!bOk)return 'other'
 if(keys.length>1)return 'ambiguous'
 return scale==='主'?'main':'part'
}
const total=extra.total
const fractions=(n,d)=>!d?null:+(100*n/d).toFixed(3)
function model(cases,k){
 const selected=cases.filter(m=>m[k])
 const outcomes=count(selected,m=>compare(m,k))
 const wins=(outcomes.main||0)+(outcomes.part||0)
 return {changed:selected.length,wins,outcomes,reasons:count(selected,m=>m.code),
  rate:{perSuggestion:fractions(wins,selected.length),perActive:fractions(wins,total.active),perMulti:fractions(wins,total.multi),perAll:fractions(wins,total.records)}}
}
function acceptance(cases,k){
 return count(cases,m=>{
  const chosen=m[k]||m.before
  if(!m.keys.length)return 'unknown'
  if(m.keys.length===1&&m.keys.includes(chosen))return m.scale==='主'?'main':'part'
  if(m.keys.includes(chosen))return 'tie'
  if(!m.keys.some(t=>m.valid.includes(t)))return 'noPass'
  return 'other'
 })
}
const policiesStats=Object.fromEntries(policies.map(k=>[k,model(all,k)]))
for(const k of policies)assert.equal(policiesStats[k].changed,total.changes[k])
const active=fixed.filter(m=>m.ranking.length)
const rowStats=cases=>({n:cases.length,baseline:acceptance(cases,'before'),
 next:acceptance(cases,'next'),prev:acceptance(cases,'prev'),loose:acceptance(cases,'loose')})
const summary={
 primary:{n:fixed.length,missing:missed,groups:count(fixed,m=>m.group),strata:count(fixed,m=>m.bin),
          all:rowStats(fixed),active:rowStats(active),
          alternative:count(active.filter(m=>m.keys.length===1&&!m.keys.includes(m.before)&&m.valid.includes(m.keys[0])),m=>m.code)},
 extra:added.length,corpus:extra.corpus,original:panel.corpus,total,policies:policiesStats,
 prevAndNext:all.filter(m=>m.prev&&m.next).length,
 nextOrigins:count(all.filter(m=>m.next),m=>m.evidence.source),
 nextLevel:count(all.filter(m=>m.next),m=>m.evidence.level)
}
const cases=[['样本','分层','生产首项','判读可借项','层级','新建议','原建议','放宽','新比较','原比较','放宽比较','新判断','独立判读'],
  ...all.map(m=>[m.ref,m.bin,m.before,m.keys.join('|')||'?',m.scale,...policies.map(k=>m[k]||'-'),
  ...policies.map(k=>compare(m,k)),m.code,m.note])].map(a=>a.join('\t')).join('\n')
const write=process.argv[2]==='--save'
for(const [file,str] of [['summary.json',JSON.stringify(summary,null,2)],['cases.tsv',cases]]){
 if(write)writeFileSync(new URL(file,import.meta.url),str+'\n',{flag:'wx'})
 assert.equal(str,read(file))
}
console.log(JSON.stringify(summary,null,2))
