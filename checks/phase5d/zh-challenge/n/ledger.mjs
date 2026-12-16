// Compare M → N at the exact, already reviewed H locations. Keep historic drift visible.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const root=new URL('../../../../',import.meta.url)
function run(version){
  const flags=version?['--snapshot='+version]:[]
  const result=execFileSync(process.execPath,['checks/phase5d/zh-challenge/audit.mjs',...flags,'--save'],
    {cwd:fileURLToPath(root),encoding:'utf8'})
  const path=result.trim().split(/\r?\n/).at(-1).replace('Local evidence ','')
  assert.match(path,/^\.local\/zh-challenge\/runs\/[a-z0-9.TZ-]+\.json$/)
  const db=JSON.parse(readFileSync(new URL(path,root),'utf8'))
  assert.equal(db.stats.current.noIndex.length,0)
  assert.equal(db.stats.current.changedMeaningPossible,false)
  return db
}
const old=run('6b96ce25edda37a3')
const live=run()
function report({version,stats,audit}){
  const stale=audit.filter(a=>a.logCode&&!a.logMatched)
  const missing=audit.filter(a=>a.old[0].check==='D'&&!a.marks.length)
  const controls=stats.realPositive
  const strong=audit.filter(a=>a.marks[0]?.strength===2)
  return {version:version.token,time:version.time,entries:audit.length,
    first:stats.current.firstByGrade,all:stats.current.byStrength,
    witness:{strong:strong.length,words:strong.reduce((n,a)=>n+a.marks[0].witnessCount,0),
      empty:strong.filter(a=>!a.marks[0].witnessCount).map(a=>a.n)},
    priorLogMismatch:stale.map(a=>a.n),oldSupportedNowEmpty:missing.map(a=>[a.n,a.role,a.old[0].name]),
    controls:{slots:controls.n,rule:controls.sameRule,exact:controls.exact,strong:controls.strong}}
}
function top(row){
  const [m]=row.marks
  return m?[m.name,m.at,m.size,m.strength,m.check]:null
}
const changed=[]
for(const group of ['audit','controls']){
  assert.equal(live[group].length,old[group].length)
  for(const [i,row] of live[group].entries()){
    const prev=old[group][i]
    assert.deepEqual([row.digest,row.n,row.role],[prev.digest,prev.n,prev.role])
    if(JSON.stringify(top(row))!==JSON.stringify(top(prev)))changed.push([group, row.n, row.role,top(prev),top(row)])
  }
}
const before=report(old),after=report(live)
console.log(JSON.stringify({before,after,columns:['group','slot','role','before','after'],
  point:['rule','at','size','strength','judgment'],changed},null,2))
if(live.audit.some(a=>a.marks.some(m=>['U','R','X'].includes(m.check)||(m.strength===2&&m.check!=='D')))||
   live.extra.length||after.controls.rule!==after.controls.slots||after.witness.empty.length||
   after.oldSupportedNowEmpty.some(([n])=>!before.oldSupportedNowEmpty.some(([prev])=>n===prev)))process.exitCode=1
