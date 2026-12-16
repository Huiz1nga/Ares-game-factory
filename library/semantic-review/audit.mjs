import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { deepStrictEqual, equal, ok } from 'node:assert/strict'
import { checked,hits,freq,codeNames } from './corpus.mjs'
import { draws,seed,confirmation,confirmationSeed } from './blind.mjs'
import { marks,confirmMarks } from './marks.mjs'
import { keepEvidence } from './index.mjs'

const tally = () => ({Y:0,N:0,U:0})
const byCode = Object.fromEntries(codeNames.map(k=>[k,{hits:freq[k],kept:0,blind:tally(),retained:tally(),confirm:tally(),keptConfirm:tally()}]))
const count = new Map()
const retained = new Set()
let kept=0
for (const row of hits) {
  const {code,item,span}=row
  const pass=keepEvidence(code,item,span)
  equal(typeof pass,'boolean')
  // Pure context-only decision. Identity fields can be missing.
  equal(keepEvidence(code,{summary:item.summary,description:item.description},span),pass)
  if (!pass) continue
  retained.add(row)
  kept++
  count.set(item,(count.get(item)||0)+1)
  byCode[code].kept++
}
const rate=(n,d)=>d?Number((n*100/d).toFixed(2)):null
const stats=({Y,N,U})=>({Y,N,U,total:Y+N+U,errorPctExcludingUnknown:rate(N,Y+N),
  unsupportedOrUnclearPct:rate(N+U,Y+N+U)})
equal(new Set([...draws,...confirmation].map(d=>d.item.id)).size,draws.length+confirmation.length)
equal(new Set([...draws,...confirmation].map(d=>d.item.name)).size,draws.length+confirmation.length)
const detail=[]
function score(group,answers,perClass,seed,oldKey,newKey) {
  const before=tally(),after=tally()
  equal(group.length,codeNames.length*perClass)
  const sampleDigest=createHash('sha256')
  for (const [i,row] of group.entries()) {
    const {code,item,span}=row
    const label=answers[code][i%perClass]
    ok(/^[YNU]$/.test(label))
    const cls=byCode[code]
    cls[oldKey][label]++
    before[label]++
    if (retained.has(row)) {cls[newKey][label]++;after[label]++}
    sampleDigest.update(JSON.stringify([item.digest,code,span]))
    detail.push({group:oldKey,n:i+1,code,label,pass:retained.has(row)})
  }
  for (const entry of Object.values(byCode)) {
    const values=entry[oldKey]
    equal(values.Y+values.N+values.U,perClass)
  }
  return {seed,distinctProducts:group.length,perClass,digest:sampleDigest.digest('hex'),
    before:stats(before),after:stats(after),removed:stats({Y:before.Y-after.Y,N:before.N-after.N,U:before.U-after.U}),
    retainedSupportedPct:rate(after.Y,before.Y),removedUnsupportedPct:rate(before.N-after.N,before.N)}
}
const fileHash=name=>createHash('sha256').update(readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')).digest('hex')
const result={
  checked, filterSha256:fileHash('index.mjs'),judgmentSha256:fileHash('marks.mjs'),
  all:{kept,removed:hits.length-kept,retainedProducts:count.size,
    lostAllHits:checked.matched-count.size,twoOrMore:[...count.values()].filter(n=>n>=2).length},
  development:score(draws,marks,5,seed,'blind','retained'),
  confirmation:score(confirmation,confirmMarks,4,confirmationSeed,'confirm','keptConfirm'),
  byCode
}
// Never score an updated corpus against stale readings.
equal(result.development.digest,'bedb8f6028ba9e778233bd64a18745bae06047c89b78e1ad77ab9d1763794120','Development sample changed. Review new contexts before scoring.')
equal(result.confirmation.digest,'1971b1eb203f9c647270c0a869bede1ae00db9b4cacba217d8666a1296e70a22','Confirmation sample changed. Review new contexts before scoring.')
const mode=process.argv[2] || ''
ok(['','--write','--verify','--diff'].includes(mode))
const destination=new URL('./distribution.json',import.meta.url)
if (mode==='--write') writeFileSync(destination,JSON.stringify(result,null,2)+'\n','utf8')
if (mode==='--verify') deepStrictEqual(result,JSON.parse(readFileSync(destination,'utf8')))
console.log({checked,all:result.all,development:result.development,confirmation:result.confirmation})
if (mode==='--diff') {
  for (const [code,v] of Object.entries(byCode)) console.log(code,v.kept+'/'+v.hits,confirmMarks[code],detail.filter(x=>x.group==='confirm'&&x.code===code).map(x=>x.pass?x.label:'-').join(''))
  for (const k of ['N','U','Y']) console.log(k,detail.filter(x=>x.group==='confirm'&&x.label===k&&x.pass===(k!=='Y')).map(x=>x.n).join(' '))
}
