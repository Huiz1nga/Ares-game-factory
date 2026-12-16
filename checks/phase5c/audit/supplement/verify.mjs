// Only read the D engineering outputs named here. No assessment questions, catalogue, candidates or frame readers.
import {readFileSync} from 'node:fs'
import {sha,must,root,same,loadOne} from '../bridge/plan.mjs'
import {dryRun} from './sequence.mjs'
import {shell} from './run.mjs'
import {mounted,clockTrace} from '../bridge/clock.mjs'
const reports={}
for(const name of ['synthetic','factorial','spacing','choice']){
  const file=readFileSync(new URL(name+'-d.json',import.meta.url))
  const report=reports[name]=JSON.parse(file)
  const drift=report.sources.filter(x=>sha(readFileSync(new URL(x.rel,root)))!==x.hash).map(x=>x.rel)
  console.log(name,{hash:sha(file),count:report.rows.length,drift})
}
const main=reports.synthetic.rows.filter(x=>x.evidence.status==='observed')
must(main.length===18&&reports.synthetic.transaction===9,'synthetic record incomplete')
const api=await shell()
const expand=xs=>xs.flatMap(([k,n])=>Array(n).fill(k))
let equal=0,skipped=0
for(const {c,evidence:r} of main){
  const m=await loadOne('production/forge/'+c.engine+'/index.mjs')
  if([m,...api.files].some(x=>!x.hash||reports.synthetic.sources.find(s=>s.rel===x.rel)?.hash!==x.hash)){
    skipped++;continue
  }
  const actual=mounted(api,m.api.createScene,c,expand(r.screen.wall),{cap:r.screen.frames})
  must(same(clockTrace(actual),r.screen),'recorded playback mismatch')
  equal++
}
const rows=reports.factorial.rows
must(rows.length===324&&new Set(rows.map(r=>[r.engine,r.pattern,r.feel,r.tempo].join('/'))).size===324,'incomplete factorial')
must(reports.spacing.rows.length===72&&reports.choice.rows.length===54,'missing controls')
const count=f=>rows.filter(f).length
console.log({equal,skipped,reached:count(r=>r.status==='observed'&&r.repeat&&r.reset&&r.score===5),
  overCap:count(r=>r.withinOriginalCap===false),flagged:count(r=>r.issues.length),
  noKeyScored:count(r=>r.controls?.empty?.[0]>0),
  missingRequiredScored:count(r=>r.controls?.[r.engine==='pulse'&&r.pattern==='switch'?'noDirection':'noAction']?.[0]>0),
  tempoChanged:count(r=>r.controls?.noTempo?.[2]>0),patternChanged:count(r=>r.controls?.pattern?.[1]>0),
  screenGeometry:reports.synthetic.geometry,lookGeometry:reports.synthetic.look,spacing:reports.spacing.stat,choice:reports.choice.stat})
console.log('empty-ledger',await dryRun())
