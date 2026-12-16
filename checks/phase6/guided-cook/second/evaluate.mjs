// Read-only projection. No candidate is made or applied here.
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {cases,caseSHA} from '../cases.mjs'
import {handwork,handworkLimits} from '../../../../studio/forge/handwork/index.mjs'
const label=process.argv[2]||'baseline'
if(!/^[a-z][a-z0-9-]{0,27}$/.test(label))throw Error('请指定已采集的本目录批次名')
const readJSON=name=>JSON.parse(read(new URL(name,import.meta.url)))
const page=readJSON(label+'/observations.json')
const old=readJSON('../cli-current.json')
const moduleSHA=createHash('sha256').update(read(new URL('../../../../studio/forge/handwork/index.mjs',import.meta.url))).digest('hex')
assert.equal(page.caseSHA,caseSHA)
assert.equal(old.caseSHA,caseSHA)
assert.deepEqual(page.rows.map(r=>r.id),cases.map(c=>c.id))
assert.deepEqual(old.results.map(r=>r.id),cases.map(c=>c.id))
const count=rows=>Object.fromEntries([...new Set(rows)].map(v=>[v,rows.filter(w=>w===v).length]))
const proposed=r=>[r.action,...r.options.map(x=>x[1])].filter(Boolean)
const ships=r=>proposed(r).some(s=>s.includes('飞艇'))
const remap=(m,x)=>handworkLimits(m,x.limits.map(([id,detail])=>({id,detail}))).map(v=>v.id)
const subject={'手作':'manual','经营':'shop','待问':'unclear','调度':'dispatch'}
const party={'未提':'none','同机轮流':'turns','同机同时':'simultaneous','在线同局':'online','待问':'unknown','各玩':'file'}
const rows=page.rows.map((r,i)=>{
 if(r.error)return {id:r.id,error:r.error}
 const c=cases[i],marker=handwork(r.positive,false)
 const matches=marker?.activity===subject[c.intent]&&marker?.play===party[c.party]
 return {id:r.id,actual:{status:r.host.status,suggestions:proposed(r.host),laterStatus:r.after?.host.status},
  expectedAxesMatch:matches,marker,
  projectedLimitIds:remap(marker,r.host),
  afterChoiceProjectedLimitIds:r.after?remap(marker,r.after.host):undefined}
})
const successful=page.rows.filter(r=>!r.error)
const first=successful.map(r=>r.check),follow=successful.filter(r=>r.after).map(r=>r.after.check)
const observed=checks=>({observations:checks.length,fields:checks.reduce((n,c)=>n+c.fields,0),missing:checks.flatMap(c=>c.missing)})
const summary={
  batch:label,stable:page.stable,caseSHA,moduleSHA,actualFirst:observed(first),actualAfter:observed(follow),
  actualStatus:count(successful.map(r=>r.host.status)),
  shipSuggestionsAF:old.results.filter(ships).map(x=>x.id),shipSuggestionsNow:successful.filter(r=>ships(r.host)).map(r=>r.id),
  projectionOnly:{matches:rows.filter(r=>r.expectedAxesMatch).length,total:rows.length,mode:count(rows.map(r=>r.marker?.mode||'unmarked'))}
}
console.log(JSON.stringify({summary,rows},null,2))
if(!page.stable||!rows.every(r=>r.expectedAxesMatch)||summary.actualFirst.missing.length||summary.actualAfter.missing.length)process.exitCode=1

