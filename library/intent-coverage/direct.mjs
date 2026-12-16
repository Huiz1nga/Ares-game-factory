// Independent stricter reading of action-object relationships after screening.
// Keep the initial judgments unchanged. Neither this nor the pilot is input to a model.
import {read,json,digest,publish,protocol} from './input.mjs'
import {cases} from './blind.mjs'
import assert from 'node:assert/strict'
const evidence=new Map(read('review.tsv').split('\n').map(l=>l.split('\t')).filter(x=>x[9]==='是').map(x=>[x[0],x]))
const records=json('matrix.json')
assert.equal(digest(records),json('stamp.json').sha256)
const direction=new Map(cases.map(c=>[c.ticket,c.direction]))
const index=new Map(records.map(r=>[r.id,r]))
const used=new Set()
const results=read('direct.txt').trim().split('\n').map(l=>{
 const [ticket,state,why]=l.split(' ')
 assert.ok(!used.has(ticket)&&why&&['P','Q'].includes(state)&&evidence.has(ticket))
 used.add(ticket)
 const [,id,,,,,variant,,risk]=evidence.get(ticket)
 return {ticket,id,direction:direction.get(ticket),state,why,variant,risk}
})
assert.equal(used.size,evidence.size)
const strong=new Set(read('review.tsv').split('\n').map(l=>l.split('\t')).filter(x=>x[4]==='S').map(x=>x[1]))
const summary=xs=>{
 const positives=xs.filter(r=>r.state==='P')
 const entries=[...new Set(positives.map(r=>r.id))].map(id=>index.get(id))
 const count=f=>entries.filter(f).length
 return {checked:xs.length,tickets:positives.length,distinct:entries.length,pass:count(x=>x.first?.decision==='pass'),confirm:count(x=>x.first?.decision==='confirm'),
 none:count(x=>!x.first),noWarning:count(x=>!Object.keys(x.warn).length),strongSecondary:count(x=>strong.has(x.id))}
}
const groups=Object.fromEntries(protocol.directions.map(k=>[k,summary(results.filter(r=>r.direction===k))]))
const stats={labels:digest(read('direct.txt')),groups,all:summary(results)}
const save=process.argv[2]==='--lock'
publish('direct.tsv',['票号\t记录\t方向\t复读\t说明\t原首项\t边界',...results.map(r=>Object.values(r).join('\t'))].join('\n'),save)
publish('direct.json',stats,save)
console.table({...groups,all:stats.all})
const custom=process.argv.slice(2).filter(x=>!x.startsWith('--'))
if(custom.length){
 assert.ok(custom.every(d=>protocol.directions.includes(d)))
 console.log('自选组合',summary(results.filter(r=>custom.includes(r.direction))))
}
