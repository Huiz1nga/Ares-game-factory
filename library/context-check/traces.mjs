import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {references} from './sources.mjs'
const path=x=>new URL(x,import.meta.url)
const read=x=>readFileSync(path(x),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const load=x=>JSON.parse(read(x))
const hash=s=>createHash('sha256').update(s).digest('hex')
const distribution=load('distribution.json')
const sample=load('../../.local/context-check/sample.json')
assert.equal(distribution.sample,hash(JSON.stringify(sample)))
const notes=read('review.txt').trim().split('\n')
assert.equal(notes.length,sample.length)
const traces=sample.map(({ticket,id,slot,option,prior,decision,code,first,cell},idx)=>{
  const [number,rating,...words]=notes[idx].split(' ')
  assert.equal(ticket,number)
  assert.match(rating,/^[KQRU]$/)
  const r=records.find(v=>v.id===id)
  const src='../../.local/semantics/english-'+Number(r.steamId)+'.json'
  const s=r.steamId&&existsSync(path(src))?load(src):null
  const verified=s&&matches(r,s)&&s.digest===hash([s.name,s.summary,s.description].join('\n'))
  const source=verified?{url:'https://store.steampowered.com/app/'+s.id+'/',digest:s.digest,
    concepts:references.get(s.id)?.[3]||[]}:null
  return {ticket,slot,option,first,prior,decision,code,cell,rating,note:words.join(' '),
    record:hash(JSON.stringify([r.genre,r.play,r.art,r.summary])),source}
})
const counts=rows=>Object.fromEntries([['n',rows.length],...['K','Q','R','U'].map(c=>[c,rows.filter(t=>t.rating===c).length])])
const group={
  removed:t=>t.decision==='reject',
  extra:t=>t.prior==='pass'&&t.decision==='ask',
  reaffirmed:t=>t.prior==='confirm'&&t.decision==='ask',
  control:t=>t.decision==='keep'
}
const result=Object.fromEntries(Object.entries(group).map(([k,filter])=>[k,counts(traces.filter(filter))]))
const perCell=Object.fromEntries(Object.keys(distribution.cells).map(cell=>[cell,counts(traces.filter(x=>x.cell===cell))]))
const output={result,perCell,review:hash(read('review.txt')),public:traces.filter(x=>x.source).length,traces}
if(process.argv.includes('--save'))writeFileSync(path('traces.json'),JSON.stringify(output,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(output,load('traces.json'))
console.log({result,perCell,public:output.public})
console.log('Possible excess',traces.filter(x=>x.prior==='pass'&&x.decision==='ask'&&x.rating==='K').map(x=>x.ticket))
