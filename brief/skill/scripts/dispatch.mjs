// Private, clean-room authoring jobs. Only the skill and one request cross into the task.
import path from 'node:path'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {skill} from './craft.mjs'
import {digest,read,write,hash} from './content.mjs'
import {validBrief} from './produce.mjs'

export function sentence(source){
 if(typeof source==='string')return source.trim()
 assert(validBrief(source),'expected a private zc-brief/1')
 const p=source.plan
 const clauses=[source.request,p.action,p.style,p.difficulty,...p.changes]
   .map(v=>v.trim().replace(/ +· +|[；。！？!?\n]+(?:[ \t]+·[ \t]+)?/g,'，').replace(/，+/g,'，').replace(/^[，,\s]+|[，,\s]+$/g,''))
   .filter(v=>v&&!['待确定','由制作人建议','美术待选','待制作','待开发'].includes(v))
 // Keep the original clauses first. The browser may have already embedded the same request
 // inside its action. Avoid repeating it or inserting unrelated defaults and operational markers.
 const fragments=[...new Set(clauses.flatMap(v=>v.split('，')).map(v=>v.trim()).filter(Boolean))]
 return fragments.filter((v,i)=>!fragments.slice(0,i).some(w=>w.includes(v))).join('，')+(fragments.length?'。':'')
}
export function dispatch(folder,source){
 const work=path.resolve(folder),author=path.join(work,'author')
 const request=sentence(source)
 assert(request&&request.length<=1800&&!/[\0-\x08\x0B-\x1F]/.test(request),'empty, control characters or long brief')
 assert(!fs.existsSync(work)&&fs.existsSync(path.dirname(work)),'fresh job path required')
 assert(!path.relative(skill,work).split(path.sep).every(part=>part!=='..'),'keep jobs outside skill')
 fs.mkdirSync(work,{mode:0o700})
 fs.mkdirSync(author,{mode:0o700})
 const dest=path.join(author,'skill')
 fs.cpSync(skill,dest,{recursive:true,filter:f=>!['node_modules','.git','.cache','__pycache__'].includes(path.basename(f))})
 const identity=digest(dest)
 const handoff={schema:'zc-job/1',request,requestHash:hash(request),protocol:3,skill:identity,version:read(path.join(dest,'package.json')).version}
 write(path.join(work,'intake.json'),handoff)
 return {author,skill:identity,request}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [folder,option,value]=process.argv.slice(2)
 assert(folder&&['--brief','--text'].includes(option)&&value,'dispatch.mjs FRESH_JOB --brief PRIVATE.json | --text "request"')
 console.log(JSON.stringify(dispatch(folder,option==='--text'?value:read(value)),null,2))
}
