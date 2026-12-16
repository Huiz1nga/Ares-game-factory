import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {reviseIntent} from '../index.mjs'
import {scopeIntent} from '../../intent-scope/index.mjs'
const at=f=>new URL(f,import.meta.url)
const digest=f=>createHash('sha256').update(readFileSync(at(f))).digest('hex')
const source='../../../checks/phase6/author-transfer/requests.psv'
const fixed=JSON.parse(readFileSync(at('../../../checks/phase6/author-transfer/fixed.json'),'utf8'))
assert.equal(digest(source),fixed.digests['requests.psv'])
const rows=readFileSync(at(source),'utf8').trim().split(/\r?\n/).slice(1)
function scope(text){
 const {keep,avoid,kind,parts}=scopeIntent(text)
 for(const part of parts)assert.equal(text.slice(part.start,part.end),part.text)
 return {keep,avoid,kind,context:parts.filter(p=>p.stance==='context').map(x=>x.text)}
}
const data=rows.map(line=>{
 const [id,...fields]=line.split('|'),raw=fields.at(-1)
 const {text,roles,avoid,discarded,unresolved}=reviseIntent(raw)
 for(const f of roles)assert.equal(raw.slice(f.start,f.end),f.text)
 if(unresolved.length)assert.equal(raw,text)
 return {id,revision:{text,avoid,discarded,unresolved,roles:roles.map(f=>[f.kind,f.slot,f.text])},
   direct:scope(raw),composed:unresolved.length?null:scope(text)}
})
const record={requests:digest(source),revision:digest('../index.mjs'),scope:digest('../../intent-scope/index.mjs'),data}
const read=f=>JSON.parse(readFileSync(at(f),'utf8'))
if(process.argv.includes('--before'))writeFileSync(at('before.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'})
else{
 const before=read('before.json')
 const changed={}
 for(const k of ['revision','direct','composed']){
   changed[k]=data.filter((d,i)=>JSON.stringify(before.data[i][k])!==JSON.stringify(d[k])).map(d=>d.id)
 }
 console.log({n:data.length,changed})
 if(process.argv.includes('--after'))writeFileSync(at('after.json'),JSON.stringify({...record,changed},null,2)+'\n',{flag:'wx'})
 else assert.deepEqual({...record,changed},read('after.json'))
}
