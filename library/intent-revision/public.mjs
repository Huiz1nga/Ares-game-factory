// Development exercise. Read only public UI modules and two permitted oral practice files.
// No checks imported. The answer columns are consulted only after the UI returns.
import {writeFileSync} from 'node:fs'
import {read,sha,file} from './score.mjs'
import {reviseIntent} from './index.mjs'
import {readWish} from '../../studio/forge/request.mjs'
import {plan} from '../../studio/forge/all.mjs'

const base='../../checks/phase6/author-lab/'
const request='../../studio/forge/request.mjs'
const sources=['index.mjs',request,'../../studio/forge/all.mjs','../intent-scope/index.mjs','../verb-index/index.mjs',base+'corpus.txt',base+'RESULT.md']
const versions=()=>Object.fromEntries(sources.map(p=>[p,sha(read(p))]))
const initial=versions()
const integrating=/intent-revision|reviseIntent/.test(read(request))
const sentences=read(base+'corpus.txt').trim().split(/\r?\n/).filter(Boolean)
const simple=s=>/^[a-z]+(?:\.[a-z]+)?$/.test(s)
const matches=(code,goal)=>Boolean(code&&goal&&(code===goal||code.startsWith(goal+'.')))
function outcome(answer){
  const m=answer.match
  if(!m)return null
  const result=plan(m.ids,{picks:m.picks,difficulty:m.difficulty||'normal'})
  const c=result.config
  return c&&result.status==='ready'?c.engine+'.'+c.pattern:null
}
function examine(text){
  if(text===null)return {mode:'hold',direct:null,proposed:null,options:[],shelf:[],avoid:[]}
  const answer=readWish(text)
  const direct=outcome(answer)
  const options=answer.options.map(o=>o.code)
  const proposed=direct||(options.length?outcome(readWish(text,{code:options[0]})):null)
  return {mode:direct?'direct':answer.focus?'focus':answer.problem?'problem':'other',direct,proposed,
    options,shelf:(answer.shelf||[]).map(o=>o.code),avoid:answer.avoid}
}
const rows=sentences.map(line=>{
  const [raw,goal,,restriction='']=line.split('|')
  const revision=reviseIntent(raw)
  const results={live:examine(raw)}
  if(!integrating){
    // Deliberate ablation: retains no external filters. Do not use as an adapter.
    results.textOnly=revision.unresolved.length||!revision.text.trim()?examine(null):
      revision.text===raw?{...results.live}:examine(revision.text)
  }
  const forbidden=restriction.startsWith('!')?restriction.slice(1).split(',').filter(simple):[]
  for(const [method,v] of Object.entries(results)){
    const excluded=code=>forbidden.some(key=>matches(code,key))
    const disallowed=v.shelf.filter(excluded)
    const reentry=disallowed.length?outcome(readWish(method==='live'?raw:revision.text,{design:disallowed[0]})):null
    results[method]={mode:v.mode,direct:v.direct,proposed:v.proposed,
      matched:simple(goal)?matches(v.direct,goal):null,afterChoice:simple(goal)?matches(v.proposed,goal):null,
      avoid:v.avoid,options:v.options,badDirect:excluded(v.direct),badOptions:v.options.filter(excluded),
      badShelf:disallowed,manual:excluded(reentry)?reentry:null}
  }
  return {raw,goal,restriction,forbidden,revision,results}
})
function stats(group){
  const count=f=>group.filter(f).length
  const sum={total:group.length,revised:count(r=>r.raw!==r.revision.text),hold:count(r=>r.revision.unresolved.length),
    avoid:count(r=>r.revision.avoid.length),discard:count(r=>r.revision.discarded.length),
    simpleGoal:count(r=>simple(r.goal)),codedBan:count(r=>r.forbidden.length)}
  for(const method of Object.keys(rows[0].results)){
    const n=f=>count(r=>f(r.results[method]))
    sum[method]={directHit:n(v=>v.matched),directOrFirstOptionHit:n(v=>v.afterChoice),
      forbiddenDirect:n(v=>v.badDirect),forbiddenOptions:n(v=>v.badOptions.length),
      forbiddenShelf:n(v=>v.badShelf.length),forbiddenManual:n(v=>v.manual)}
  }
  return sum
}
const summary={all:stats(rows),exclusions:stats(rows.filter(r=>r.restriction.startsWith('!'))),
  revised:stats(rows.filter(r=>r.revision.text!==r.raw)),held:stats(rows.filter(r=>r.revision.unresolved.length))}
const report={internalOnly:true,time:new Date().toISOString(),integrating,initial,changedDuringRun:JSON.stringify(initial)!==JSON.stringify(versions()),summary,rows}
console.log(JSON.stringify({integrating,version:initial[request].slice(0,12),changedDuringRun:report.changedDuringRun,summary},null,2))
for(const r of rows){
  const {live:a,textOnly:b}=r.results
  if(!b||(!a.badDirect&&!b.badDirect&&a.matched===b.matched&&a.afterChoice===b.afterChoice))continue
  console.log(r.raw,r.goal,a.direct||'-',a.proposed||'-','→',b.direct||'-',b.proposed||'-')
}
if(process.argv.includes('--save'))writeFileSync(file('public.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})

