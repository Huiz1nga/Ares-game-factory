// Rebuild only from the recorded internal sample. No re-draw or title substitution.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {records} from '../../library/live-catalog.mjs'
const file=s=>new URL(s,import.meta.url)
const at=s=>readFileSync(file(s),'utf8')
const data=s=>JSON.parse(at(s))
const byId=new Map(records.map(x=>[x.id,x]))
const manifest=data('./groups.json')
const history='../../.local/weave/priority/20261215040112989/'
const {drawHash,humanEvidence}=data(history+'summary.json')
assert.equal(drawHash,data('../../docs/pm/evidence/round14/lock-a.json').drawHash)
assert.equal(humanEvidence,false)
const rows=at(history+'runs.jsonl').trim().split(/\r?\n/g).map(row=>JSON.parse(row))
const selected=rows.filter(row=>['analogy','none'].includes(row.scope))
const groupFor=new Map(manifest.flatMap(g=>g.ids.map(n=>[n,g.id])))
assert.equal(rows.length,100)
assert.equal(selected.length,75)
assert.equal(groupFor.size,75)
assert.equal(manifest.reduce((s,g)=>s+g.ids.length,0),75)
const open=data('../opensource/verified-search/catalog.json').entries
const links=manifest.flatMap(g=>g.related).map(id=>{
  const a=open.find(o=>o.id===id)
  assert(a?.status==='fixed'&&a.source.startsWith('https://github.com/')&&a.source.includes('/blob/'+a.commit+'/'))
  return Object.fromEntries(['id','repo','commit','title','parameter','check','risk','observation','principle','source','license','scope'].map(k=>[k,a[k]]))
})
const groupNames=new Set(manifest.map(x=>x.id))
const refs=selected.map(row=>{
  assert(groupNames.has(groupFor.get(row.n))&&row.order[0]===0)
  const game=byId.get(row.ids[0])
  const ordered=row.ids.map(id=>({id,title:byId.get(id).title}))
  return {n:row.n,family:groupFor.get(row.n),ordered,order:row.order,gameplay:row.ids[0],title:game.title,en:game.en??'',aliases:game.aliases?.slice(0,8)||[],genre:game.genre,tags:game.play?.slice(0,3)||[],url:game.url,previous:row.roles[0]?.key??null,evidence:row.scope,priorPrimary:!!row.primary}
})
assert.equal(refs.filter(o=>o.evidence==='none').length,8)
assert.equal(refs.filter(o=>o.priorPrimary).length,37)
const out={drawHash,humanEvidence:false,refs,links}
const content=JSON.stringify(out,null,2)+'\n'
if(process.argv.includes('--verify'))assert.equal(at('snapshot.json'),content)
else writeFileSync(file('snapshot.json'),content)
console.log({refs:refs.length,groups:manifest.length,links:links.length,unmatched:8})
