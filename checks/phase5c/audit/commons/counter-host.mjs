import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {root,must,digest,sha} from '../bridge/plan.mjs'
import {graph} from './isolate.mjs'
import {draw} from './rehearse.mjs'
const here=fileURLToPath(root)
export function counters(visual=true){
  const rel='checks/phase5c/audit/commons/counter.mjs'
  const files=()=>({...graph(),[rel]:sha(readFileSync(resolve(here,rel)))})
  const allow=files()
  const r=spawnSync(process.execPath,['--permission','--disallow-code-generation-from-strings',
    ...Object.keys(allow).map(p=>'--allow-fs-read='+resolve(here,p)),resolve(here,rel)],
    {cwd:here,env:{},windowsHide:true,encoding:'utf8',timeout:30000,maxBuffer:3000000})
  if(r.status!==0)throw Error('counter subprocess rejected '+r.stderr.slice(0,400))
  const data=JSON.parse(r.stdout)
  if(visual)draw([data.layer.positive])
  must(digest(allow)===digest(files()),'counter drift')
  return {at:new Date().toISOString(),synthetic:true,files:allow,...data}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const x=counters()
  for(const r of x.rows)console.log(r.config.engine,r.config.pattern,r.events.at(-1),r.score)
  console.log('grade',x.layer.positive.E.art?.rgb,x.layer.negative)
  if(process.argv[2]==='--record')writeFileSync(new URL('counters-e.json',import.meta.url),JSON.stringify(x)+'\n',{flag:'wx'})
}
