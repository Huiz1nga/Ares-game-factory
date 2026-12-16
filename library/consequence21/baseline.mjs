// Snapshot public A options at round 21 start. This file does not evaluate any proposed option.
import {writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
const counts={},items=[]
for(const r of records){
  const row=byId.get(r.id)
  if(!row)throw Error('Missing public record')
  const a=row.available[0]
  const kind=a.length?decisionScope(row,a[0]).kind:'empty'
  counts[kind]=(counts[kind]||0)+1
  const meaningful=a.some(v=>['part','core'].includes(decisionScope(row,v).kind))
  items.push([stamp(r),kind,meaningful?1:0,[...new Set(a.map(v=>v.engine+'.'+v.pattern))]])
}
const file=new URL('baseline.json',import.meta.url)
const body=JSON.stringify({counts,items})+'\n'
const sum=data=>createHash('sha256').update(data).digest('hex')
if(process.argv[2]==='--capture'){
  writeFileSync(file,body,{flag:'wx'})
  console.log('Initial public A inventory:',counts,items.length,sum(body))
}else{
  const prior=readFileSync(file,'utf8').replaceAll('\r\n','\n')
  console.log('Observed',counts,'same as captured:',sum(prior)===sum(body),'No file changed')
}
