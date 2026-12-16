// Independent internal author checks. No production writes or generation.
import {fileURLToPath} from 'node:url'
import {readFileSync as read, writeFileSync, unlinkSync, mkdtempSync, rmdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {isDeepStrictEqual as same} from 'node:util'
import {readWish} from '../../../studio/forge/request.mjs'

const here=fileURLToPath(new URL('.',import.meta.url))
const root=fileURLToPath(new URL('../../../',import.meta.url))
const hash=file=>createHash('sha256').update(read(file)).digest('hex')
import {cases,caseSHA as expected} from './cases.mjs'
const cli='production/authoring/cli.mjs'
const identity=()=>Object.fromEntries([cli,'production/authoring/plan.mjs','studio/forge/request.mjs'].map(file=>[file,hash(join(root,file))]))
const stamp=()=>new Date().toISOString()
const started=stamp(), before=identity()
const results=[]
const own=mkdtempSync(join(here,'inspect-'))
const extract=r=>({
  question:r.problem||r.question||'', action:r.decision?.verb||r.mechanism?.verb||null,
  options:(r.options||[]).map(o=>[o.code,o.action||o.reason]),
  focus:(r.focus||[]).map(f=>f.text),
  limits:(r.limits||[]).map(l=>l.detail)
})
try{
  for(const {id,text} of cases){
    const file=join(own,'input.json')
    writeFileSync(file,JSON.stringify({version:1,idea:text}),{flag:'wx'})
    try{
      const p=spawnSync(process.execPath,[cli,'inspect',file],{encoding:'utf8',cwd:root,timeout:30000,windowsHide:true,env:{...process.env,TEMP:own,TMP:own}})
      if(p.status!==0)throw Error('CLI inspect exit '+p.status+' '+(p.error?.code||p.stderr.slice(0,180)))
      const parsed=JSON.parse(p.stdout)
      const view=extract(parsed), direct=extract(readWish(text))
      const equal=same(view,direct)
      results.push({id,status:parsed.status,confirmationAvailable:Boolean(parsed.review),...view,requestEqual:equal,...(!equal&&{direct})})
    }catch(error){results.push({id,error:error.message.slice(0,200)})}
    finally{unlinkSync(file)}
  }
}finally{rmdirSync(own)}
const after=identity()
console.log(JSON.stringify({started,ended:stamp(),node:process.version,caseSHA:expected,before,after,stable:same(before,after),results},null,2))
if(!same(before,after)||results.some(r=>r.error||!r.requestEqual))process.exitCode=1

