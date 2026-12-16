// Validate the two non-private reports against their own frames; do not query the current catalogue.
import {readFileSync} from 'node:fs'
import {manifest,methods} from './freeze.mjs'
import {digest,must} from './plan.mjs'
import {fakeIds} from './synthetic.mjs'

const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const open=read('open-cases.json')
const bench=read('bench-1000.json')
const present=manifest()
for(const r of [open,bench]){
  must(r.rows.every((x,i)=>x.n===i+1&&Array.isArray(x.issues)),'records incomplete')
  must(digest(r.before)===r.stats.before,'candidate manifest mismatch')
}
must(bench.rows.length===1000&&bench.stats.totalUniqueInputs===1000,'incomplete bench')
must(bench.rows.every(r=>fakeIds(r.n)[0].split('/')[1]===r.engine),'benchmark mapping')
const list=rows=>Array.from(new Set(rows.flatMap(r=>r.engine??r.plan?.config?.engine??[])))
const changed=(src,now)=>Array.from(new Set([...Object.keys(src),...Object.keys(now)])).filter(p=>src[p]!==now[p])
function scope(report){
  const engines=list(report.rows).map(k=>'production/forge/'+k+'/index.mjs')
  const relevant=p=>!p.startsWith('production/forge/')||engines.includes(p)
  const drift=report.stats.drift??report.stats.changed
  return {firstRunDrift:drift,firstRunRelevantDrift:drift.filter(relevant),
    nowChanged:changed(report.before,present).filter(relevant)}
}
for(const row of open.rows){
  if(!row.screen)continue
  const expand=a=>a.flatMap(([k,n])=>Array(n).fill(k))
  const s=row.screen
  must(!s.drift.length&&s.repeat&&s.frames===expand(s.wall).length&&s.steps===expand(s.actual).length&&
    expand(s.stepsPerFrame).reduce((a,b)=>a+b,0)===s.steps,'bad shell trace')
  must(row.runtime===open.before['production/forge/'+row.plan.config.engine+'/index.mjs'],'source mismatch')
  if(row.action)must(row.action.frameCount===s.steps,'wrong action tape')
  if(row.motion)must(row.motion.frameCount===s.steps,'wrong movement tape')
}
const result={bench:scope(bench),open:scope(open),benchDigest:digest(bench),openDigest:digest(open),
  adapterDigest:digest(methods()),candidateDigest:digest(present)}
console.log(JSON.stringify(result,null,2))

