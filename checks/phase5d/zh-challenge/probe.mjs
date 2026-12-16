// Compare graded filtering in isolation, holding candidate generation fixed.
// The live build may also change the candidate regex, chunking, rank, or suffix checks.
import { existsSync,readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { count } from './challenge.mjs'
const sha = data=>createHash('sha256').update(data).digest('hex')
export async function probe(rawByDigest,audit,controls,examples,url){
  if(!existsSync(url))return null
  const fingerprint=sha(readFileSync(url))
  const {qualify}=await import(url)
  const grade=(text,name,at,size)=>{
    const s=[...text.matchAll(/[^。！!？?；;\n]+/gu)].find(m=>m.index<=at&&at<m.index+m[0].length)
    assert.ok(s)
    const answer=qualify(name,s[0],at-s.index,size,text.slice(Math.max(0,at-60),at+size+73))
    assert.ok([0,1,2].includes(answer))
    return answer
  }
  const real=audit.flatMap(a=>a.marks.map((m,i)=>({n:a.n,first:i===0,label:m.check,name:m.name,
    level:grade(rawByDigest.get(a.digest),m.name,m.at,m.size)})))
  const realControls=controls.map(a=>{
    const {name,at,size}=a.old[0]
    return {n:a.n,name,level:grade(rawByDigest.get(a.digest),name,at,size)}
  })
  const cases=examples.filter(c=>c.type!=='scope').map(c=>{
    const hits=c.hits.filter(h=>c.type==='neg'||(c.focus===h[0]&&c.result==='retained'))
    return {line:c.line,lang:c.lang,type:c.type,issue:c.issue,level:Math.max(0,...hits.map(([n,i,l])=>grade(c.text,n,i,l)))}
  })
  assert.equal(sha(readFileSync(url)),fingerprint)
  const levels=xs=>count(xs,x=>x.level)
  const byLabel=xs=>Object.fromEntries(Object.entries(Object.groupBy(xs,r=>r.label)).map(([k,v])=>[k,levels(v)]))
  return {sha256:fingerprint,summary:{
    first:byLabel(real.filter(r=>r.first)),all:byLabel(real),
    removedGood:real.filter(r=>r.level===0&&r.label==='D').map(r=>[r.n,r.name]),
    strongX:real.filter(r=>r.level===2&&r.label==='X').map(r=>[r.n,r.name]),
    controls:levels(realControls),negatives:levels(cases.filter(r=>r.type==='neg')),
    positives:levels(cases.filter(r=>r.type==='pos')),
    boundary:levels(cases.filter(r=>r.issue==='边界'))},real,realControls,cases}
}
