import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {root,issue,sha,must} from '../bridge/plan.mjs'
import {contracts} from '../actions/contracts.mjs'
import {graph} from './isolate.mjs'
const base=fileURLToPath(root)
export function incomplete(rows){
  const work=[]
  for(const r of rows){
    const c=r.E?.layered?.config??r.D?.config
    const s=r.screen??r.D?.preview?.screen??r.E?.sidecar?.screen
    if(!s||r.E?.status==='observed'||!c||!Object.hasOwn(contracts,c.engine)||['story','pulse'].includes(c.engine))continue
    if(s.actual.some(([m,n])=>!Number.isInteger(m)||m<0||m>31||!Number.isInteger(n)||n<1)||
      s.actual.reduce((n,a)=>n+a[1],0)>21600)continue
    work.push({r,s,c})
  }
  if(!work.length)return []
  const entry='checks/phase5c/audit/commons/partial.mjs'
  const list=[entry,'studio/forge/finish.mjs','checks/phase5c/audit/actions/events.mjs',
    'checks/phase5c/audit/actions/contracts.mjs','checks/phase5c/audit/bridge/clock.mjs',
    'checks/phase5c/audit/bridge/plan.mjs',...new Set(work.map(({c})=>'production/forge/'+c.engine+'/index.mjs'))]
  const child=spawnSync(process.execPath,['--permission','--disallow-code-generation-from-strings',
    ...list.map(p=>'--allow-fs-read='+resolve(base,p)),resolve(base,entry)],
    {cwd:base,env:{},windowsHide:true,encoding:'utf8',timeout:30000,maxBuffer:2000000,
      input:JSON.stringify(work.map(({c,s})=>({config:c,actual:s.actual})))})
  let output
  try{output=JSON.parse(child.stdout)}catch{output=[]}
  return work.map(({r,s},i)=>{
    const record=output[i]
    const matched=record?.final===s.final&&record.status===s.status&&record.score===s.score
    if(!matched)r.E.issues.push(issue('partial',record?.error??'incomplete_trace_unverified'))
    r.E.partial=matched?{matched,events:record.events}:{matched:false}
    return {n:r.n,engine:r.D.config.engine,status:s.status,score:s.score,...r.E.partial}
  })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const source=readFileSync(new URL('rehearsal-e.json',import.meta.url))
  const data=JSON.parse(source),now=graph()
  must(data.fixtureOnly&&Object.keys(data.files).every(k=>data.files[k]===now[k]),'historical source drift')
  const partial=incomplete(data.rows)
  console.log(JSON.stringify(partial))
  if(process.argv[2]==='--record')writeFileSync(new URL('partial-e.json',import.meta.url),
    JSON.stringify({synthetic:true,at:new Date().toISOString(),source:sha(source),partial})+'\n',{flag:'wx'})
}
